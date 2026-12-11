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

  const company = await db.query.companies.findFirst({
    where: eq(companies.id, user.companyId),
    columns: { name: true },
  });
  if (!company) redirect("/login");

  // Redirection si l'abonnement est expiré
  if (user.subscriptionExpired) {
    redirect(`/expired?company=${encodeURIComponent(company.name || "")}`);
  }

  const station = user.stationId
    ? await db.query.stations.findFirst({
        where: and(
          eq(stations.id, user.stationId),
          eq(stations.companyId, user.companyId),
        ),
        columns: { name: true },
      })
    : null;
  if (user.stationId && !station) redirect("/login");

  const headerUser = {
    name: user.name,
    email: user.email,
    stationId: user.stationId,
    company: { name: company.name },
    station: station ? { name: station.name } : null,
  };
  const currencyConfig = await getCompanyCurrencyConfig(user.companyId);

  return (
    <TenantCurrencyProvider config={currencyConfig}>
      <ControllerLayoutClient user={headerUser}>{children}</ControllerLayoutClient>
    </TenantCurrencyProvider>
  );
}
