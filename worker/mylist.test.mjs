// اختبار جلب كل صفحات «منتجاتي» من CJ بردود وهمية: node --test worker/
import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchMyAll } from "./cj-worker.js";

function fakeCJ(total) {
  const calls = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("getAccessToken")) return new Response(JSON.stringify({ data: { accessToken: "t" } }));
    const q = new URL(u).searchParams;
    const page = Number(q.get("pageNum")), size = Number(q.get("pageSize"));
    calls.push(page);
    const start = (page - 1) * size;
    const content = Array.from({ length: Math.max(0, Math.min(size, total - start)) }, (_, i) => ({ productId: "p" + (start + i) }));
    return new Response(JSON.stringify({ result: true, data: { content, totalRecords: total } }));
  };
  return calls;
}

test("all pages are fetched, no 50 limit", { timeout: 20000 }, async () => {
  const calls = fakeCJ(234);
  const list = await fetchMyAll({ CJ_API_KEY: "k" });
  assert.equal(list.length, 234);
  assert.deepEqual(calls, [1, 2, 3]);
});

test("a small list needs one page", async () => {
  const calls = fakeCJ(30);
  const list = await fetchMyAll({ CJ_API_KEY: "k" });
  assert.equal(list.length, 30);
  assert.deepEqual(calls, [1]);
});
