// اختبار فلترة الطرق حسب الدولة: node --test worker/
import { test } from "node:test";
import assert from "node:assert/strict";
import { filterMethodsForCountry } from "./cj-worker.js";

const sample = [
  { carrier: "CJPacket Liquid Line", aging: "9-14", price: 3 },
  { carrier: "CJPacket Eub", aging: "14-26", price: 4 },
  { carrier: "CJPacket Sensitive", aging: "4-8", price: 16 },
  { carrier: "DHL Official", aging: "3-7", price: 102 },
];

test("SA returns only CJPacket Sensitive", () => {
  const out = filterMethodsForCountry("SA", sample);
  assert.deepEqual(out.map((m) => m.carrier), ["CJPacket Sensitive"]);
});

test("SA with no Sensitive returns empty list (no fallback)", () => {
  const out = filterMethodsForCountry("SA", sample.filter((m) => m.carrier !== "CJPacket Sensitive"));
  assert.deepEqual(out, []);
});

test("non-SA country keeps all methods unchanged", () => {
  const out = filterMethodsForCountry("BH", sample);
  assert.deepEqual(out, sample);
});
