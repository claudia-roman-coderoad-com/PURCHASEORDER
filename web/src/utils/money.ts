export function dollarsToCents(d: number | string): number {
  const n = typeof d === "string" ? parseFloat(d) : d;
  if (Number.isNaN(n)) throw new Error("invalid amount");
  return Math.round(n * 100);
}

export function centsToDollars(c: number): string {
  return (c / 100).toFixed(2);
}
