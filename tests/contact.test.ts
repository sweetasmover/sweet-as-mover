import { describe, expect, it } from "vitest";
import { contactErrors, looksLikeSpam, type ContactInput } from "../src/lib/contact";

const ok: ContactInput = { name: "Aroha", email: "aroha@example.nz", phone: "021 123 4567", topic: "general", message: "Can you move a piano?", website: "", elapsedMs: 20000 };

describe("contact form", () => {
  it("accepts a normal message", () => {
    expect(contactErrors(ok)).toEqual({});
    expect(looksLikeSpam(ok)).toBe(false);
  });
  it("needs a name, a valid email and a message", () => {
    expect(Object.keys(contactErrors({ ...ok, name: " ", email: "nope", message: "" })).sort()).toEqual(["email", "message", "name"]);
    expect(contactErrors({ ...ok, phone: "abc" })).toHaveProperty("phone");
  });
  it("catches bots", () => {
    expect(looksLikeSpam({ ...ok, website: "http://spam" })).toBe(true);
    expect(looksLikeSpam({ ...ok, elapsedMs: 2000 })).toBe(true);
    expect(looksLikeSpam({ ...ok, message: "http://a http://b http://c http://d" })).toBe(true);
  });
});
