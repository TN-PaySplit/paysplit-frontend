/**
 * Pure integer minor-unit currency utilities (kobo <-> Naira).
 * Avoids floating-point arithmetic so monetary inputs never drift.
 */

export interface FormatCurrencyOptions {
  currency?: string;
  showDecimals?: boolean;
}

export function formatKoboToNaira(
  amountMinor: number,
  options: FormatCurrencyOptions = {}
): string {
  const { currency = "NGN", showDecimals = true } = options;
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError("amountMinor must be a safe integer representing minor units");
  }

  const isNegative = amountMinor < 0;
  const abs = Math.abs(amountMinor);
  const major = Math.floor(abs / 100);
  const minor = abs % 100;

  const formattedMajor = major.toLocaleString("en-NG");
  const symbol = currency === "NGN" ? "₦" : `${currency} `;
  const decimalPart = showDecimals ? `.${minor.toString().padStart(2, "0")}` : "";

  return `${isNegative ? "-" : ""}${symbol}${formattedMajor}${decimalPart}`;
}

/**
 * Parses a human Naira string (e.g., "600,000.50", "19.99", "5000") into exact integer kobo.
 * Returns null when invalid or containing more than 2 decimal places.
 */
export function parseNairaInputToKobo(rawInput: string): number | null {
  const cleaned = rawInput.trim().replace(/[₦,\s]/g, "");
  if (!cleaned) {
    return null;
  }

  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) {
    return null;
  }

  const wholePart = match[1];
  if (!wholePart) {
    return null;
  }
  const fracPart = (match[2] ?? "").padEnd(2, "0");

  const wholeNumber = Number(wholePart);
  const fracNumber = Number(fracPart);
  const totalKobo = wholeNumber * 100 + fracNumber;

  if (!Number.isSafeInteger(totalKobo)) {
    return null;
  }

  return totalKobo;
}
