import { db } from "@/db";
import { shifts } from "@/db/schema";
import { desc } from "drizzle-orm";
import { LayoutGrid, TrendingUp } from "lucide-react";
import SalesAuditControl from "@/components/controleur/SalesAuditControl";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { stations } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";

export default async function SalesAuditPage() {
  const user = await getSessionUser();
  if (!user || !user.companyId || !["CONTROLEUR", "ADMIN", "PDG"].includes(user.role)) redirect("/login");

  const companyStations = await db.select({ id: stations.id })
    .from(stations)
    .where(eq(stations.companyId, user.companyId));
  const allShifts = companyStations.length ? await db.query.shifts.findMany({
    where: inArray(shifts.stationId, companyStations.map((station) => station.id)),
    with: {
      pompiste: true,
      station: true,
      meterReadings: {
        with: {
          nozzle: true
        }
      },
      cashReceipts: true
    },
    orderBy: [desc(shifts.startTime)],
    limit: 100 // Augmenté pour l'audit
  }) : [];

  return (
    <div className="space-y-10 pb-20 p-6 bg-slate-50 min-h-screen">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
           <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
              <TrendingUp className="h-6 w-6 text-orange-500" />
           </div>
           <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">
             Contrôle des Ventes
           </h1>
        </div>
        <p className="text-slate-500 font-medium italic text-sm ml-1">
          Audit complet des volumes et flux financiers du réseau.
        </p>
      </div>

      <SalesAuditControl shifts={allShifts as any} />
    </div>
  );
}
