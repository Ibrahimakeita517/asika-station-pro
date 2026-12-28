import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/db";
import { companies, stations } from "@/db/schema";
import ControllerLayoutClient from "@/components/layout/ControllerLayoutClient";
import { TenantCurrencyProvider } from "@/components/currency/TenantCurrencyProvider";
import { getCompanyCurrencyConfig } from "@/lib/company-currency";

export default async function ControllerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user?.companyId) redirect("/login");

  const companyResults = await db.select({ name: companies.name })
    .from(companies)
    .where(eq(companies.id, user.companyId))
    .limit(1);
  const company = companyResults[0];
  if (!company) redirect("/login");

  // Redirection si l'abonnement est expiré
  if (user.subscriptionExpired) {
    redirect(`/expired?company=${encodeURIComponent(company.name || "")}`);
  }

  let station = null;
  if (user.stationId) {
    const stationResults = await db.select({ name: stations.name })
      .from(stations)
      .where(and(
        eq(stations.id, user.stationId),
        eq(stations.companyId, user.companyId),
      ))
      .limit(1);
    station = stationResults[0];
  }
  if (user.stationId && !station) redirect("/login");

  const headerUser = {
    name: user.name,
    email: user.email,
    stationId: user.stationId,
    company: { name: company.name },
    station: station ? { name: station.name } : null,
    isGracePeriod: user.isGracePeriod,
  };
  const currencyConfig = await getCompanyCurrencyConfig(user.companyId);

  return (
    <TenantCurrencyProvider config={currencyConfig}>
      <ControllerLayoutClient user={headerUser}>{children}</ControllerLayoutClient>
    </TenantCurrencyProvider>
  );
}
