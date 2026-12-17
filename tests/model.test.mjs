import {test} from "node:test";
import assert from "node:assert/strict";
import {summarize,money} from "../public/model.js";
import {demo} from "../public/demo.js";
import api,{testExports} from "../netlify/functions/api.mjs";
test("owner summaries preserve missing amounts",()=>{const all=summarize(demo.orders,demo.transactions);assert.equal(all.gross,834);assert.equal(all.missing,1);assert.equal(summarize(demo.orders,demo.transactions,"Dad").gross,400);assert.equal(summarize(demo.orders,demo.transactions,"Dad").paid,40);assert.equal(summarize(demo.orders,demo.transactions,"").proceeds,null);assert.equal(money(null),"—")});
test("encrypted sessions reject tampering",()=>{const secret="x".repeat(40),value={email:"example@example.test",deadline:100};const sealed=testExports.seal(value,secret);assert.deepEqual(testExports.open(sealed,secret),value);assert.equal(testExports.open(sealed,"y".repeat(40)),null);assert.equal(testExports.open("garbage",secret),null)});
test("dates and numbers validate",()=>{assert.equal(testExports.sheetDate(testExports.parseDate("2026-01-09")),"2026-01-09");assert.throws(()=>testExports.parseDate("2026-02-30"));assert.throws(()=>testExports.validateMoney(-1));assert.equal(testExports.validateMoney(null,true),"")});
test("unconfigured API fails closed",async()=>{const res=await api(new Request("https://example.test/api/data"));assert.equal(res.status,503)});
