// اختبار فلترة الطرق حسب الدولة: node --test worker/
import { test } from "node:test";
import assert from "node:assert/strict";
import { filterMethodsForCountry } from "./cj-worker.js";

const sample = [
  { carrier: "CJPacket Ordinary", aging: "10-20", price: 2 },
  { carrier: "CJPacket Liquid Line", aging: "9-14", price: 3 },
  { carrier: "CJPacket Eub", aging: "14-26", price: 4 },
  { carrier: "CJPacket Sensitive", aging: "4-8", price: 16 },
  { carrier: "CJPacket Postal", aging: "20-30", price: 19 },
  { carrier: "DHL Official", aging: "3-7", price: 102 },
];
const names = (out) => out.map((m) => m.carrier);

test("SA returns only CJPacket Sensitive", () => {
  assert.deepEqual(names(filterMethodsForCountry("SA", sample)), ["CJPacket Sensitive"]);
});

test("SA with no Sensitive returns empty list (no fallback)", () => {
  const out = filterMethodsForCountry("SA", sample.filter((m) => m.carrier !== "CJPacket Sensitive"));
  assert.deepEqual(out, []);
});

test("OM returns Liquid Line and DHL Official only", () => {
  assert.deepEqual(names(filterMethodsForCountry("OM", sample)), ["CJPacket Liquid Line", "DHL Official"]);
});

test("BH returns Sensitive and Liquid Line only", () => {
  assert.deepEqual(names(filterMethodsForCountry("BH", sample)), ["CJPacket Liquid Line", "CJPacket Sensitive"]);
});

test("AE returns Ordinary, Sensitive and Liquid Line only", () => {
  assert.deepEqual(
    names(filterMethodsForCountry("AE", sample)),
    ["CJPacket Ordinary", "CJPacket Liquid Line", "CJPacket Sensitive"],
  );
});

test("QA returns Sensitive and Liquid Line only", () => {
  assert.deepEqual(names(filterMethodsForCountry("QA", sample)), ["CJPacket Liquid Line", "CJPacket Sensitive"]);
});

test("KW returns Sensitive only", () => {
  assert.deepEqual(names(filterMethodsForCountry("KW", sample)), ["CJPacket Sensitive"]);
});

test("country not in the map keeps all methods unchanged", () => {
  assert.deepEqual(filterMethodsForCountry("XX", sample), sample);
});
