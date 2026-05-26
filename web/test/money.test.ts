import { describe, it, expect } from "vitest";
import { dollarsToCents, centsToDollars } from "../src/utils/money";

describe("money utils", () => {
  it("converts dollars to cents", () => {
    expect(dollarsToCents(10)).toBe(1000);
    expect(dollarsToCents("10.55")).toBe(1055);
  });

  it("converts cents to dollars string", () => {
    expect(centsToDollars(1055)).toBe("10.55");
  });
});
