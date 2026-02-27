import { formatCurrency } from "@/lib/format";

describe("formatCurrency", () => {
  it("formats values in USD locale", () => {
    expect(formatCurrency(1234.5)).toBe("$1,234.50");
  });

  it("accepts string numbers", () => {
    expect(formatCurrency("99.9")).toBe("$99.90");
  });
});
