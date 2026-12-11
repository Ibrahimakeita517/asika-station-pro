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
    const company = await db.query.companies.findFirst({
      where: eq(companies.id, user.companyId),
      columns: { name: true },
    });
    redirect(`/expired?company=${encodeURIComponent(company?.name || "")}`);
  }

  // Enrichissement avec les données de la station pour le Header
  const station = await db.query.stations.findFirst({
    where: and(
      eq(stations.id, user.stationId),
      eq(stations.companyId, user.companyId),
    )
  });
  if (!station) redirect("/login");

  const company = await db.query.companies.findFirst({
    where: eq(companies.id, user.companyId),
    columns: { name: true },
  });
  if (!company) redirect("/login");

  const headerUser = {
    name: user.name,
    email: user.email,
    stationId: user.stationId,
    station: { name: station.name },
    company: { name: company.name },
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
