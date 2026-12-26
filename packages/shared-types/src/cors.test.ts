import { describe, expect, it } from "vitest";
import { isCorsOriginAllowed, parseCorsOrigins } from "./index.js";

describe("CORS origin helpers", () => {
  it("parses comma-separated origins and falls back to defaults", () => {
    expect(parseCorsOrigins(undefined, ["http://localhost:5173"])).toEqual(["http://localhost:5173"]);
    expect(parseCorsOrigins(" http://a.test , https://b.test ,, ")).toEqual(["http://a.test", "https://b.test"]);
    expect(parseCorsOrigins("", ["http://localhost:5173"])).toEqual(["http://localhost:5173"]);
  });

  it("allows missing origins for non-browser clients", () => {
    expect(isCorsOriginAllowed(undefined, ["http://localhost:5173"])).toBe(true);
  });

  it("allows only configured origins", () => {
    const allowed = ["http://localhost:5173", "https://app.example.com"];
    expect(isCorsOriginAllowed("http://localhost:5173", allowed)).toBe(true);
    expect(isCorsOriginAllowed("https://app.example.com", allowed)).toBe(true);
    expect(isCorsOriginAllowed("https://evil.example.com", allowed)).toBe(false);
    expect(isCorsOriginAllowed("http://localhost:5174", allowed)).toBe(false);
  });

  it("supports explicit wildcard opt-in", () => {
    expect(isCorsOriginAllowed("https://anything.example.com", ["*"])).toBe(true);
  });
});
