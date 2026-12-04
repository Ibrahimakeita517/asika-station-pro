"use client";

import { createContext, useContext, type ReactNode } from "react";
import { formatCompanyCurrency } from "@/lib/currency-shared";
import type { CompanyCurrencyConfig } from "@/lib/currency-shared";

type TenantCurrencyContextValue = CompanyCurrencyConfig;

const TenantCurrencyContext = createContext<TenantCurrencyContextValue>({
  currency: "FCFA",
  rates: { FCFA: 1 },
  rateDate: "",
});

export function TenantCurrencyProvider({
  config,
  children,
}: {
  config: CompanyCurrencyConfig;
  children: ReactNode;
}) {
  return <TenantCurrencyContext.Provider value={config}>{children}</TenantCurrencyContext.Provider>;
}

export function useTenantCurrency() {
  return useContext(TenantCurrencyContext);
}

export function CurrencyAmount({
  amount,
  className,
}: {
  amount: number | string;
  className?: string;
}) {
  const config = useTenantCurrency();
  return <span className={className}>{formatCompanyCurrency(amount, config.currency, config.rates)}</span>;
}

export function CurrencyCode({ className }: { className?: string }) {
  const { currency } = useTenantCurrency();
  return <span className={className}>{currency}</span>;
}
