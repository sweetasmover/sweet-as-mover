import { describe, expect, it } from "vitest";
import { buildMime } from "../src/lib/google/mime";

const base = { from: "info@example.com", fromName: "Sweet as Mover", to: "office@example.com", subject: "Hello", text: "Kia ora Māia" };
const headers = (raw: string) => raw.split("\r\n\r\n")[0];

describe("buildMime", () => {
  it("sends plain and HTML versions that decode back", () => {
    const raw = buildMime({ ...base, html: "<p>Kia ora Māia</p>", replyTo: "jo@example.com" }, "B");
    expect(headers(raw)).toContain("Reply-To: jo@example.com");
    const parts = raw.split("--B").slice(1, 3).map((p) => Buffer.from(p.split("\r\n\r\n")[1], "base64").toString());
    expect(parts).toEqual(["Kia ora Māia", "<p>Kia ora Māia</p>"]);
  });
  it("can't be tricked into extra headers", () => {
    const raw = buildMime({ ...base, subject: "Hi\r\nBcc: x@example.com", replyTo: "a@example.com\r\nBcc: y@example.com" });
    expect(headers(raw)).not.toMatch(/^Bcc:/m);
  });
  it("encodes non-English subjects in short words that decode back", () => {
    const subject = "New booking request from Māia Tāmaki Ngāi Tahu 🚚 (SAM-Q-ABC123)";
    const words = [...headers(buildMime({ ...base, subject })).matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)];
    expect(words.every((w) => w[0].length <= 75)).toBe(true);
    expect(words.map((w) => Buffer.from(w[1], "base64").toString()).join("")).toBe(subject);
  });
});
