/**
 * Private Ledger bridge. Deploy a standalone Apps Script as a web app,
 * "Execute as me", access "Anyone". Only authenticated, signed requests
 * reach the fixed spreadsheet. Never put secrets in the source.
 */
const ORDER_HEADERS = ["Item","Sale price","Owner","Carrier","Tracking number","Track package","Delivery status","Delivery date","Est. release","Actual release","Buyer shipping","eBay fees","Ad fees","Label cost","Item cost","Net profit","Payout status","Notes","eBay order credit","Pending label refund","Received label refund","Net proceeds to date","Projected after refund","eBay scheduled release","eBay order ID"];
const TX_HEADERS = ["Date","Type","Amount","Related item","Details","Reference","Owner"];
function reply_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
function fail_(message, status) {
  const e = new Error(message);
  e.status = status;
  throw e;
}
function equal_(a,b) {
  if(typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for(let i=0;i<a.length;i++) diff |= a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
function verifyHeader_(rows,expected) {
  if(!expected.every((v,i)=>rows[0][i]===v)) fail_("Tracker columns have changed.",409);
}
function doGet(){return reply_({ok:false,error:"Signed POST required."});}
function doPost(e) {
  let lock;
  try {
    const props=PropertiesService.getScriptProperties(), secret=props.getProperty("BRIDGE_SECRET"), id=props.getProperty("SHEET_ID");
    if(!secret||secret.length<32||!id) fail_("The Sheets bridge is not configured.",503);
    const raw=e.postData.contents;
    if(typeof raw!=="string"||raw.length>20000) fail_("Invalid request.",400);
    const envelope=JSON.parse(raw);
    if(typeof envelope.body!=="string"||typeof envelope.signature!=="string") fail_("Unauthorized.",403);
    const sig=Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(envelope.body,secret,Utilities.Charset.UTF_8)).replace(/=+$/,"");
    if(!equal_(sig,envelope.signature)) fail_("Unauthorized.",403);
    const {op,payload,ts,nonce}=JSON.parse(envelope.body);
    if(!Number.isFinite(ts)||Math.abs(Date.now()-ts)>120000||typeof nonce!=="string"||!/^[a-f0-9]{36}$/.test(nonce)) fail_("Expired request.",403);
    lock=LockService.getScriptLock();
    if(!lock.tryLock(10000)) fail_("Tracker is busy. Try again.",409);
    const cache=CacheService.getScriptCache();
    if(cache.get(nonce)) fail_("Duplicate request.",409);
    cache.put(nonce,"1",180);
    const result=Sheets.Spreadsheets.Values.batchGet(id,{ranges:["'Orders & Tracking'!A1:Y","'Payouts & Expenses'!A1:G","Dashboard!A25:B29"],valueRenderOption:"UNFORMATTED_VALUE",dateTimeRenderOption:"SERIAL_NUMBER"});
    const [orders,transactions,snapshot]=result.valueRanges.map(r=>r.values||[]);
    verifyHeader_(orders,ORDER_HEADERS);verifyHeader_(transactions,TX_HEADERS);
    if(op==="read") return reply_({ok:true,data:[orders,transactions,snapshot]});
    if(op==="edit") {
      if(!payload||typeof payload.id!=="string"||!Array.isArray(payload.updates)||payload.updates.length>5) fail_("Invalid order update.",400);
      let matches=[];
      for(let i=1;i<orders.length;i++) if(String(orders[i][24])===payload.id&&orders[i][0]) matches.push(i);
      if(matches.length!==1) fail_("Order missing or duplicated.",409);
      const index=matches[0],allowed=[3,7,8,15,18],seen=new Set();
      for(const u of payload.updates) {
        if(!u||!allowed.includes(u.col)||seen.has(u.col)) fail_("Invalid editable field.",400);
        seen.add(u.col);
        let current=orders[index][u.col-1]??"";
        if(u.col===7&&!current) current="Unverified";
        if(current!==u.expected) fail_("This order changed. Refresh and try again.",409);
        const v=u.value;
        const valid=u.col===3?["","Me","Dad","Shared"].includes(v):u.col===7?["Unverified","Label created","Not shipped","In transit","Out for delivery","Delivered","Exception"].includes(v):u.col===8?(v===""||Number.isInteger(v)&&v>=0&&v<=100000):u.col===15?(v===""||typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1000000):typeof v==="string"&&v.length<=1500;
        if(!valid) fail_("Invalid field value.",400);
      }
      // The Advanced Google Sheets service is used for RAW writes, which do not execute formulas.
      if(payload.updates.length) Sheets.Spreadsheets.Values.batchUpdate({valueInputOption:"RAW",data:payload.updates.map(u=>({range:"'Orders & Tracking'!"+String.fromCharCode(64+u.col)+(index+1),values:[[u.value]]}))},id);
      return reply_({ok:true,data:null});
    }
    if(op==="transaction") {
      const row=payload&&payload.row;
      if(!Array.isArray(row)||row.length!==7||!Number.isInteger(row[0])||row[0]<0||row[0]>100000||!["Owner payout","Other expense"].includes(row[1])||typeof row[2]!=="number"||!Number.isFinite(row[2])||row[2]<=0||row[2]>1000000||typeof row[3]!=="string"||row[3].length>150||typeof row[4]!=="string"||row[4].length>500||typeof row[5]!=="string"||!/^APP-[a-f0-9-]{36}$/.test(row[5])||!["Me","Dad","Shared"].includes(row[6])) fail_("Invalid transaction.",400);
      if(!transactions.some(r=>r[5]===row[5])) Sheets.Spreadsheets.Values.append({values:[row]},id,"'Payouts & Expenses'!A:G",{valueInputOption:"RAW",insertDataOption:"INSERT_ROWS"});
      return reply_({ok:true,data:null});
    }
    fail_("Unknown operation.",400);
  } catch (error) {
    return reply_({ok:false,status:error.status||503,error:error.status?error.message:"The Sheets bridge could not complete the request. Check the script permissions and Sheets service."});
  } finally {
    if(lock&&lock.hasLock()) lock.releaseLock();
  }
}
