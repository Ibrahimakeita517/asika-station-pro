import { db } from "@/db";
import { pompisteDebts, users } from "@/db/schema";
import { desc, and, eq, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import {
  CreditCard,
  TrendingUp
} from "lucide-react";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";
import DebtsClient from "./DebtsClient";

export default async function ManagerDebtsPage() {
  const manager = await getCurrentUser();
  if (!manager || manager.role !== "GERANT" || !manager.stationId || !manager.companyId) redirect("/login");
  const stationId = manager.stationId;
  const companyId = manager.companyId;

  // Récupérer toutes les dettes de la station
  const stationPompistes = await db.select({ id: users.id })
    .from(users)
    .where(and(
      eq(users.companyId, companyId),
      eq(users.stationId, stationId),
      eq(users.role, "POMPISTE"),
    ));

  const allDebts = stationPompistes.length ? await db.query.pompisteDebts.findMany({
    where: inArray(pompisteDebts.pompisteId, stationPompistes.map((p) => p.id)),
    orderBy: [desc(pompisteDebts.createdAt)],
    with: {
      pompiste: true,
      shift: true,
    }
  }) : [];

  const totalUnpaid = allDebts
    .filter(d => d.status === "UNPAID" || d.status === "PARTIAL")
    .reduce((acc, curr) => acc + Number(curr.amount), 0);

  const serializedDebts = allDebts.map(d => ({
    ...d,
    createdAt: d.createdAt.toISOString(),
    paidAt: d.paidAt?.toISOString() || null,
    pompiste: {
      ...d.pompiste,
      createdAt: d.pompiste.createdAt.toISOString(),
    },
    shift: d.shift ? {
      ...d.shift,
      startTime: d.shift.startTime.toISOString(),
      endTime: d.shift.endTime?.toISOString() || null,
    } : null,
  }));

  return (
    <div className="p-6 space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-brand-black tracking-tight uppercase">Livre des Dettes</h1>
          <p className="text-slate-500 text-sm font-medium">Suivi des écarts de caisse et remboursements.</p>
        </div>

        <div className="bg-brand-orange/10 border border-brand-orange/20 p-4 px-6 rounded-[2rem] flex items-center gap-4">
            <div className="h-12 w-12 bg-brand-orange rounded-2xl flex items-center justify-center text-white shadow-lg shadow-brand-orange/20">
                <TrendingUp className="h-6 w-6" />
            </div>
            <div>
                <p className="text-[10px] font-black text-brand-orange uppercase tracking-widest">Total Dettes en cours</p>
                <p className="text-2xl font-black text-brand-black"><CurrencyAmount amount={totalUnpaid} /></p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
            <h2 className="font-black text-brand-black flex items-center gap-2 uppercase text-sm tracking-widest">
              <CreditCard className="h-4 w-4 text-brand-orange" />
              Historique des Dettes
            </h2>
          </div>

          <DebtsClient initialDebts={serializedDebts} />
        </div>
      </div>
    </div>
  );
}
