import { describe, expect, it } from "vitest";
import { DEFAULT_SITE, mergeSite, phoneHref, isValidEmail, isValidPhone } from "../src/lib/siteConfig";

describe("website settings", () => {
  it("falls back to defaults and ignores unknown or non-text values", () => {
    expect(mergeSite(null)).toEqual(DEFAULT_SITE);
    const m = mergeSite({ phone: "03 123 4567", evil: "<script>", email: 5 });
    expect(m.phone).toBe("03 123 4567");
    expect(m.email).toBe(DEFAULT_SITE.email);
    expect(m).not.toHaveProperty("evil");
  });
  it("makes NZ phone links", () => {
    expect(phoneHref("021 049 0731")).toBe("tel:+64210490731");
    expect(phoneHref("+64 3 123 4567")).toBe("tel:+6431234567");
  });
  it("validates email and phone", () => {
    expect(isValidEmail("info@sweetasmover.co.nz")).toBe(true);
    expect(isValidEmail("nope")).toBe(false);
    expect(isValidPhone("021 049 0731")).toBe(true);
    expect(isValidPhone("call me")).toBe(false);
  });
});

describe("about page defaults", () => {
  it("uses the owner's own story and makes no unsupported claims", () => {
    expect(DEFAULT_SITE.aboutHeading).toBeTruthy();
    expect(DEFAULT_SITE.aboutStory).toContain("founded by Christian");
    expect(DEFAULT_SITE.aboutServices.split("\n")).toContain("WINZ moving quotes");
    expect(DEFAULT_SITE.aboutPoints.split("\n").length).toBeGreaterThan(1);
    expect(DEFAULT_SITE.aboutPoints.toLowerCase()).not.toMatch(/insur|years|review|award|guarantee/);
  });
});
