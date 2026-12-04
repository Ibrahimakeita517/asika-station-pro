import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { Users, TrendingUp } from "lucide-react";
import PompistePerformanceControl from "@/components/controleur/PompistePerformanceControl";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function PompisteAuditPage() {
  const user = await getSessionUser();
  if (!user || !user.companyId || !["CONTROLEUR", "ADMIN", "PDG"].includes(user.role)) redirect("/login");

  // Récupérer les pompistes avec toutes les données nécessaires pour l'audit de performance
  const pompistes = await db.query.users.findMany({
    where: and(eq(users.role, "POMPISTE"), eq(users.companyId, user.companyId)),
    with: {
        station: true,
        shifts: {
            with: {
                cashReceipts: true,
                meterReadings: true
            }
        }
    }
  });

  return (
    <div className="space-y-10 pb-20 p-6 bg-slate-50 min-h-screen">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
           <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
              <Users className="h-6 w-6 text-orange-500" />
           </div>
           <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">
             Performance Agents
           </h1>
        </div>
        <p className="text-slate-500 font-medium italic text-sm ml-1">
          Analyse de conformité et suivi des volumes par pompiste.
        </p>
      </div>

      <PompistePerformanceControl pompistes={pompistes as any} />
    </div>
  );
}
