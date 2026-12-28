import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import ManagerLayoutClient from "@/components/layout/ManagerLayoutClient";
import { db } from "@/db";
import { and, eq } from "drizzle-orm";
import { companies, stations } from "@/db/schema";
import { TenantCurrencyProvider } from "@/components/currency/TenantCurrencyProvider";
import { getCompanyCurrencyConfig } from "@/lib/company-currency";

export default async function ManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  if (!user || user.role !== 'GERANT' || !user.companyId || !user.stationId) {
    redirect('/login');
  }

  // Redirection si l'abonnement est expiré
  if (user.subscriptionExpired) {
    const results = await db.select({ name: companies.name })
      .from(companies)
      .where(eq(companies.id, user.companyId))
      .limit(1);
    const company = results[0];
    redirect(`/expired?company=${encodeURIComponent(company?.name || "")}&reason=${user.subscriptionReason || "EXPIRED"}`);
  }

  // Enrichissement avec les données de la station pour le Header
  const stationResults = await db.select()
    .from(stations)
    .where(and(
      eq(stations.id, user.stationId),
      eq(stations.companyId, user.companyId),
    ))
    .limit(1);
  const station = stationResults[0];
  if (!station) redirect("/login");

  const companyResults = await db.select({ name: companies.name })
    .from(companies)
    .where(eq(companies.id, user.companyId))
    .limit(1);
  const company = companyResults[0];
  if (!company) redirect("/login");

  const headerUser = {
    name: user.name,
    email: user.email,
    stationId: user.stationId,
    station: { name: station.name },
    company: { name: company.name },
    isGracePeriod: user.isGracePeriod,
  };
  const currencyConfig = await getCompanyCurrencyConfig(user.companyId);

  return (
    <TenantCurrencyProvider config={currencyConfig}>
      <ManagerLayoutClient user={headerUser}>
        {children}
      </ManagerLayoutClient>
    </TenantCurrencyProvider>
  );
}
