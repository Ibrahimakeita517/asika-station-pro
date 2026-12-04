export const SUPPORTED_CURRENCIES = ["FCFA"] as const;
export type CompanyCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export type CompanyCurrencyRates = Record<CompanyCurrency, 1>;

export type CompanyCurrencyConfig = {
  currency: CompanyCurrency;
  rates: CompanyCurrencyRates;
  rateDate: "";
};

export function formatCompanyCurrency(
  amount: number | string,
  currency: CompanyCurrency,
  _rates: CompanyCurrencyRates,
) {
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(value)) return "—";

  const formatted = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    currencyDisplay: "code",
    maximumFractionDigits: 2,
  }).format(value);
  return formatted.replace("XOF", "FCFA");
}

export function convertToXof(amount: number, _currency: CompanyCurrency, _rates: CompanyCurrencyRates) {
  if (!Number.isFinite(amount)) throw new Error("Le montant à convertir est invalide.");
  return amount;
}

export function convertFromXof(amount: number, _currency: CompanyCurrency, _rates: CompanyCurrencyRates) {
  if (!Number.isFinite(amount)) throw new Error("Le montant à convertir est invalide.");
  return amount;
}
