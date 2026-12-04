import { redirect } from "next/navigation";
import PdgLayoutClient from "@/app/pdg/PdgLayoutClient";
import { TenantCurrencyProvider } from "@/components/currency/TenantCurrencyProvider";
import { getCompanyCurrencyConfig } from "@/lib/company-currency";
import { getTenantUser } from "@/lib/tenant-security";

export default async function PdgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getTenantUser(["PDG"]);
  if (!user) redirect("/login");
  const currencyConfig = await getCompanyCurrencyConfig(user.companyId);
  return (
    <TenantCurrencyProvider config={currencyConfig}>
      <PdgLayoutClient>{children}</PdgLayoutClient>
    </TenantCurrencyProvider>
  );
}
