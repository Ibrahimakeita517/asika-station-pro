import { redirect } from "next/navigation";
import PdgLayoutClient from "@/app/pdg/PdgLayoutClient";
import { TenantCurrencyProvider } from "@/components/currency/TenantCurrencyProvider";
import { getCompanyCurrencyConfig } from "@/lib/company-currency";
import { getTenantUser } from "@/lib/tenant-security";
import { db } from "@/db";
import { companies } from "@/db/schema";
import { eq } from "drizzle-orm";

export default async function PdgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getTenantUser(["PDG"]);
  if (!user) redirect("/login");

  // Redirection si l'abonnement est expiré
  if (user.subscriptionExpired) {
    const company = await db.query.companies.findFirst({
      where: eq(companies.id, user.companyId),
      columns: { name: true },
    });
    redirect(`/expired?company=${encodeURIComponent(company?.name || "")}`);
  }

  const currencyConfig = await getCompanyCurrencyConfig(user.companyId);
  return (
    <TenantCurrencyProvider config={currencyConfig}>
      <PdgLayoutClient>{children}</PdgLayoutClient>
    </TenantCurrencyProvider>
  );
}
