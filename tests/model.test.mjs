import {test} from "node:test";
import assert from "node:assert/strict";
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
