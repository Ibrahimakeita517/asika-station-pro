import BottomNav from "@/components/layout/BottomNav";
import { getCurrentUser } from "@/app/actions/auth";
import { getPendingHandovers } from "@/app/actions/shift";
import { redirect } from "next/navigation";
import Image from "next/image";
import { db } from "@/db";
import { stations } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { TenantCurrencyProvider } from "@/components/currency/TenantCurrencyProvider";
import { getCompanyCurrencyConfig } from "@/lib/company-currency";

export default async function PompisteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user || user.role !== "POMPISTE" || !user.companyId || !user.stationId) {
    redirect("/login");
  }

  const station = await db.query.stations.findFirst({
    where: and(
      eq(stations.id, user.stationId),
      eq(stations.companyId, user.companyId),
    ),
    columns: { id: true },
  });
  if (!station) redirect("/login");

  const pendingHandovers = await getPendingHandovers(user.stationId);
  const hasPending = pendingHandovers.length > 0;
  const currencyConfig = await getCompanyCurrencyConfig(user.companyId);

  return (
    <TenantCurrencyProvider config={currencyConfig}>
    <div className="flex h-screen bg-brand-gray overflow-hidden font-sans">
      {/* AUCUNE SIDEBAR ICI - LOOK APP MOBILE UNIQUEMENT */}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Header style App Mobile (Toujours visible en haut) */}
        <header className="flex items-center justify-between px-6 py-4 bg-brand-black border-b border-white/5 shrink-0 z-30">
          <div className="flex items-center gap-2">
            <Image
              src="/img/logo.png"
              alt="Logo"
              width={28}
              height={28}
              className="rounded-lg shadow-lg shadow-brand-orange/20"
            />
            <span className="text-lg font-black tracking-tighter text-white uppercase">Station Pro</span>
          </div>
          <div className="h-8 w-8 rounded-full bg-brand-orange flex items-center justify-center text-[10px] font-black text-white border border-brand-orange/20">
            {user.name?.split(' ').map((n: any) => n[0]).join('') || "U"}
          </div>
        </header>

        {/* Zone de contenu : Centrée comme sur un téléphone */}
        <main className="flex-1 overflow-y-auto p-4 pb-32 bg-brand-gray">
          <div className="max-w-md mx-auto">
            {children}
          </div>
        </main>

        {/* Barre de navigation basse type Application Mobile */}
        <BottomNav hasPending={hasPending} />
      </div>
    </div>
    </TenantCurrencyProvider>
  );
}
