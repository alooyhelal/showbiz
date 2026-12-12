import { test } from "node:test";
import assert from "node:assert/strict";
import { applyAdmin } from "./cj-worker.js";

const base = () => ({
  pid: "p1",
  nameEn: "CJ Name",
  nameAr: "",
  image: "cj.jpg",
  images: ["cj.jpg", "b.jpg"],
  variants: [{ vid: "v1", price: 10 }, { vid: "v2", price: null }],
});

test("بدون أي تعديل: السعر = تكلفة CJ", () => {
  const out = applyAdmin(base(), { ov: {}, pr: {} }, "p1");
  assert.equal(out.variants[0].price, 10);
  assert.equal(out.variants[0].cost, undefined); // التكلفة ما تطلع للمتجر
  assert.equal(out.nameEn, "CJ Name");
});

test("الشحن المضاف ونسبة الربح تنحسب على السعر", () => {
  // 10 + شحن 2 + ربح 10% (1) = 13
  const out = applyAdmin(base(), { ov: {}, pr: { p1: { ship_add: 2, margin_pct: 10 } } }, "p1");
  assert.equal(out.variants[0].price, 13);
  assert.equal(out.variants[0].cost, undefined); // التكلفة ما تطلع للمتجر
});

test("الأسماء والصورة تتغير، واسم CJ الأصلي يبقى", () => {
  const maps = { ov: { p1: { name_ar: "اسم عربي", name_en: "My Name", image_url: "https://x.y/a.jpg" } }, pr: {} };
  const out = applyAdmin(base(), maps, "p1");
  assert.equal(out.nameAr, "اسم عربي");
  assert.equal(out.nameEn, "My Name");
  assert.equal(out.image, "https://x.y/a.jpg");
  assert.equal(out.images[0], "https://x.y/a.jpg");
  assert.equal(out.cjNameEn, "CJ Name");
});

test("الفاريانت بدون سعر ما ينكسر", () => {
  const out = applyAdmin(base(), { ov: {}, pr: { p1: { ship_add: 2, margin_pct: 10 } } }, "p1");
  assert.equal(out.variants[1].price, null);
});
