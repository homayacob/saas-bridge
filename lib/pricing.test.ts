import { describe, expect, it } from "vitest";
import { computePricing, DEFAULTS, type Offer } from "./pricing";

const o = (site: string, price: number, inStock: boolean, match: Offer["match"] = "gtin"): Offer => ({
  site, url: `https://example.com/${site}`, price, shipping: 0, inStock, match,
});

// docs/pricing-engine-formulas.md §9 worked example (JBL Flip 6)
const worked = {
  ...DEFAULTS,
  p0: 4499,
  c: 3300,
  k: 0,
  v: 0.2,
  mMin: 0.1,
  shipOwn: 0,
  advantages: { ...DEFAULTS.advantages, longerWarranty: true }, // 2-year warranty -> delta 2%
  offers: [o("A", 4299, true), o("B", 4199, false), o("C", 4399, true), o("D", 4599, true)],
};

describe("pricing engine v1 — §9 worked example", () => {
  const r = computePricing(worked);

  it("§1 in-stock set and position", () => {
    expect(r.S).toEqual([4299, 4399, 4599]);
    expect(r.stats!.p50).toBe(4399);
    expect(r.stats!.p75).toBeCloseTo(4499, 6);
    expect(r.PI!).toBeCloseTo(0.0227, 3); // +2.3%
    expect(r.g!).toBeCloseTo(0.0465, 3); // +4.7%
  });

  it("§3 Edgeworth: out-of-stock B excluded, ref = 4,299, one cheaper rival out of stock", () => {
    expect(r.ref).toBe(4299);
    expect(r.cheaperOutOfStock.map((x) => x.site)).toEqual(["B"]);
  });

  it("§4 delta and candidate", () => {
    expect(r.delta).toBeCloseTo(0.02, 10);
    expect(r.candidate!).toBeCloseTo(4384.98, 2);
  });

  it("§5 floor = 4,400", () => {
    expect(r.pFloor!).toBeCloseTo(4400, 6);
  });

  it("§7 final = 4,400 TL and margin check 10%", () => {
    expect(r.final!).toBeCloseTo(4400, 6);
    const net = r.final! / 1.2;
    expect((net - 3300) / net).toBeCloseTo(0.1, 6);
    expect(r.notCompetitive).toBe(false);
    expect(r.sentence).toContain("4.400 TL");
  });

  it("§2 Bertrand flag: g > 3% with no differentiation advantage", () => {
    const noAdv = computePricing({ ...worked, advantages: DEFAULTS.advantages });
    expect(noAdv.bertrand).toBe(true);
    expect(r.bertrand).toBe(false); // has a warranty advantage
  });
});

describe("pricing engine v1 — edge cases", () => {
  it("empty in-stock set: no recommendation", () => {
    const r = computePricing({ ...DEFAULTS, p0: 100, offers: [o("A", 90, false)] });
    expect(r.stats).toBeNull();
    expect(r.final).toBeNull();
    expect(r.cheaperOutOfStock).toHaveLength(1);
  });

  it("single offer: P75 = that price, final = ref", () => {
    const r = computePricing({ ...DEFAULTS, p0: 120, offers: [o("A", 100, true)] });
    expect(r.stats!.p75).toBe(100);
    expect(r.final).toBe(100);
  });

  it("floor above P75: not competitive, no price", () => {
    const r = computePricing({ ...DEFAULTS, p0: 4499, c: 4000, offers: worked.offers });
    expect(r.notCompetitive).toBe(true);
    expect(r.final).toBeNull();
  });

  it("name-only matches are greyed out and excluded", () => {
    const r = computePricing({ ...DEFAULTS, p0: 100, offers: [o("A", 50, true, "name"), o("B", 95, true, "model")] });
    expect(r.greyed.map((x) => x.site)).toEqual(["A"]);
    expect(r.S).toEqual([95]);
  });

  it("shipping is added to the effective price", () => {
    const r = computePricing({ ...DEFAULTS, p0: 100, offers: [{ ...o("A", 90, true), shipping: 15 }] });
    expect(r.S).toEqual([105]);
  });
});
