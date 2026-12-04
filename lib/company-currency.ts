import {
  convertFromXof,
  convertToXof,
  SUPPORTED_CURRENCIES,
  type CompanyCurrency,
  type CompanyCurrencyConfig,
} from "@/lib/currency-shared";

export { convertFromXof, convertToXof, SUPPORTED_CURRENCIES };
export type { CompanyCurrency, CompanyCurrencyConfig };

export async function getCompanyCurrencyConfig(_companyId: string): Promise<CompanyCurrencyConfig> {
  return {
    currency: "FCFA",
    rates: { FCFA: 1 },
    rateDate: "",
  };
}
