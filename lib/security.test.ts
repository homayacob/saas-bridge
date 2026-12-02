import { describe, expect, it } from "vitest";
import { isPrivateAddress, safeUrl } from "./extract";

describe("safeUrl", () => {
  it("blocks script and data links", () => {
    expect(safeUrl("javascript:alert(1)")).toBe("#");
    expect(safeUrl(" JaVaScRiPt:alert(1)")).toBe("#");
    expect(safeUrl("data:text/html,<b>x</b>")).toBe("#");
    expect(safeUrl(undefined)).toBe("#");
  });
  it("keeps http(s) links", () => {
    expect(safeUrl("https://www.trendyol.com/x")).toBe("https://www.trendyol.com/x");
  });
});

describe("isPrivateAddress", () => {
  it("rejects internal targets", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.79", "169.254.169.254", "::1", "fd00::1", "::ffff:127.0.0.1"]) expect(isPrivateAddress(ip)).toBe(true);
  });
  it("allows public addresses", () => {
    expect(isPrivateAddress("104.16.230.132")).toBe(false);
  });
});
