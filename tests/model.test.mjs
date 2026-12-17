import {test} from "node:test";
import assert from "node:assert/strict";
import {deflateSync} from "node:zlib";
import {summarize,money} from "../public/model.js";
import {demo} from "../public/demo.js";
import api,{testExports} from "../netlify/functions/api.mjs";
test("owner summaries preserve missing amounts",()=>{const all=summarize(demo.orders,demo.transactions);assert.equal(all.gross,834);assert.equal(all.missing,1);assert.equal(summarize(demo.orders,demo.transactions,"Dad").gross,400);assert.equal(summarize(demo.orders,demo.transactions,"Dad").paid,40);assert.equal(summarize(demo.orders,demo.transactions,"").proceeds,null);assert.equal(money(null),"—")});
test("encrypted sessions reject tampering",()=>{const secret="x".repeat(40),value={email:"example@example.test",deadline:100};const sealed=testExports.seal(value,secret);assert.deepEqual(testExports.open(sealed,secret),value);assert.equal(testExports.open(sealed,"y".repeat(40)),null);assert.equal(testExports.open("garbage",secret),null)});
test("dates and numbers validate",()=>{assert.equal(testExports.sheetDate(testExports.parseDate("2026-01-09")),"2026-01-09");assert.throws(()=>testExports.parseDate("2026-02-30"));assert.throws(()=>testExports.validateMoney(-1));assert.equal(testExports.validateMoney(null,true),"")});
test("unconfigured API fails closed",async()=>{const res=await api(new Request("https://example.test/api/data"));assert.equal(res.status,503)});

test("shared password sessions protect the live API and can be revoked",async()=>{
  const keys=["APP_ORIGIN","TRACKER_PASSWORD","SESSION_SECRET","SHEETS_BRIDGE_URL","SHEETS_BRIDGE_SECRET"];
  const previous=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
  Object.assign(process.env,{APP_ORIGIN:"https://ledger.example",TRACKER_PASSWORD:"test-only-long-password",SESSION_SECRET:"s".repeat(40),SHEETS_BRIDGE_URL:"",SHEETS_BRIDGE_SECRET:""});
  try{
    const request=(path,options={})=>new Request("https://ledger.example/api/"+path,options);
    const post=(password,origin="https://ledger.example")=>request("login",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify({password})});
    assert.equal((await api(request("data"))).status,401);
    assert.equal((await api(post("incorrect"))).status,401);
    assert.equal((await api(post(process.env.TRACKER_PASSWORD,"https://evil.example"))).status,403);
    const login=await api(post(process.env.TRACKER_PASSWORD));
    assert.equal(login.status,200);
    const raw=login.headers.get("set-cookie");
    assert.match(raw,/HttpOnly; Secure; SameSite=Strict/);
    const cookie=raw.split(";")[0];
    assert.equal((await api(request("session",{headers:{cookie}}))).status,200);
    assert.equal((await api(request("data",{headers:{cookie}}))).status,503);
    process.env.TRACKER_PASSWORD="new-long-test-password";
    assert.equal((await api(request("session",{headers:{cookie}}))).status,401);
  }finally{for(const k of keys){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k]}}
});

test("authenticated snapshot returns real-shaped imported records and never permits writes",async()=>{
  const keys=["APP_ORIGIN","TRACKER_PASSWORD","SESSION_SECRET","SHEETS_BRIDGE_URL","SHEETS_BRIDGE_SECRET","TRACKER_SNAPSHOT_PROD"];
  const previous=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
  const headers=["Item","Sale price","Owner","Carrier","Tracking number","Track package","Delivery status","Delivery date","Est. release","Actual release","Buyer shipping","eBay fees","Ad fees","Label cost","Item cost","Net profit","Payout status","Notes","eBay order credit","Pending label refund","Received label refund","Net proceeds to date","Projected after refund","eBay scheduled release","eBay order ID"];
  const example=["Fictional test item",10,"Me","USPS","TEST-TRACK","", "In transit",null,null,null,2,1,0,0,null,null,"On hold","Fictional",9,0,0,9,9,null,"TEST-ORDER"];
  const importedAt="2026-12-01T12:00:00.000Z";
  const seed={rows:[[headers,example],[["Date","Type","Amount","Related item","Details","Reference","Owner"]],[["Snapshot date",46357],["Reported total funds",9]]],importedAt};
  Object.assign(process.env,{APP_ORIGIN:"https://ledger.example",TRACKER_PASSWORD:"test-only-long-password",SESSION_SECRET:"s".repeat(40),SHEETS_BRIDGE_URL:"",SHEETS_BRIDGE_SECRET:"",TRACKER_SNAPSHOT_PROD:deflateSync(Buffer.from(JSON.stringify(seed))).toString("base64")});
  try {
    const request=(path,options={})=>new Request("https://ledger.example/api/"+path,options);
    const post=(path,payload,cookie="")=>request(path,{method:"POST",headers:{origin:"https://ledger.example","content-type":"application/json",cookie},body:JSON.stringify(payload)});
    assert.equal((await api(request("data"))).status,401);
    const login=await api(post("login",{password:process.env.TRACKER_PASSWORD}));assert.equal(login.status,200);
    const cookie=login.headers.get("set-cookie").split(";")[0];
    const response=await api(request("data",{headers:{cookie}}));assert.equal(response.status,200);
    assert.equal(response.headers.get("cache-control"),"no-store");
    const data=await response.json();assert.equal(data.mode,"snapshot");assert.equal(data.fetchedAt,importedAt);assert.equal(data.orders[0].sale,10);assert.equal(data.orders[0].id,"TEST-ORDER");assert.equal(data.orders[0].proceeds,9);
    assert.equal((await api(post("order",{id:"TEST-ORDER"},cookie))).status,409);
    assert.equal((await api(post("transaction",{},cookie))).status,409);
  }finally{for(const k of keys){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k]}}
});
