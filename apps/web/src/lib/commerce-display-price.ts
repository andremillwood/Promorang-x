/** UI-only formatting: no inferred currency, zero, or conversion. Server checkout still owns the final quote. */
export function commerceDisplayPrice(amount: unknown, currency: unknown, locale: string): string | null {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0 ||
      typeof currency !== "string" || !/^[A-Z]{3}$/i.test(currency)) return null;
  const code = currency.toUpperCase();
  // Intl formatting accepts unknown three-letter codes, so reject those where its currency list is available.
  const supported = (Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf;
  if (supported && !supported("currency").includes(code)) return null;
  try {
    return new Intl.NumberFormat(locale, { style:"currency", currency:code }).format(amount);
  } catch { return null; }
}
