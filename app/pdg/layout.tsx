import { redirect } from "next/navigation";
import PdgLayoutClient from "@/app/pdg/PdgLayoutClient";
import { TenantCurrencyProvider } from "@/components/currency/TenantCurrencyProvider";
import { getCompanyCurrencyConfig } from "@/lib/company-currency";
import { getTenantUser } from "@/lib/tenant-security";
import { db } from "@/db";
import { companies } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getGlobalPerformanceTrend } from "@/app/actions/pdg";

export default async function PdgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getTenantUser(["PDG"]);
  if (!user) redirect("/login");

  // Redirection si l'abonnement est expiré
  if (user.subscriptionExpired) {
    const results = await db.select({ name: companies.name })
      .from(companies)
      .where(eq(companies.id, user.companyId))
      .limit(1);
    const company = results[0];
    redirect(`/expired?company=${encodeURIComponent(company?.name || "")}`);
  }

  const [currencyConfig, performanceTrend] = await Promise.all([
    getCompanyCurrencyConfig(user.companyId),
    getGlobalPerformanceTrend()
  ]);

  return (
    <TenantCurrencyProvider config={currencyConfig}>
      <PdgLayoutClient performanceTrend={performanceTrend} isGracePeriod={user.isGracePeriod}>
        {children}
      </PdgLayoutClient>
    </TenantCurrencyProvider>
  );
}
