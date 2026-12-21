import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getStationLogs } from "@/app/actions/gerant";
import {
  History,
  PlayCircle,
  Banknote,
  Truck,
  Wallet,
  Clock,
  User as UserIcon,
  Search
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function StationLogsPage({
  searchParams
}: {
  searchParams: { all?: string }
}) {
  const user = await getSessionUser();

  if (!user || user.role !== 'GERANT' || !user.stationId) {
    redirect('/login');
  }

  const showAll = searchParams.all === 'true';
  const logs = await getStationLogs(user.stationId, showAll ? 100 : 20);

  const getIcon = (type: string) => {
    switch (type) {
      case 'SERVICE': return <PlayCircle className="h-5 w-5" />;
      case 'CASH': return <Banknote className="h-5 w-5" />;
      case 'DELIVERY': return <Truck className="h-5 w-5" />;
      case 'EXPENSE': return <Wallet className="h-5 w-5" />;
      default: return <History className="h-5 w-5" />;
    }
  };

  const getColor = (type: string) => {
    switch (type) {
      case 'SERVICE': return "bg-blue-50 text-blue-600 border-blue-100";
      case 'CASH': return "bg-emerald-50 text-emerald-600 border-emerald-100";
      case 'DELIVERY': return "bg-purple-50 text-purple-600 border-purple-100";
      case 'EXPENSE': return "bg-amber-50 text-amber-600 border-amber-100";
      default: return "bg-slate-50 text-slate-600 border-slate-100";
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Journal d'activité</h1>
          <p className="text-slate-500 font-medium">Historique récent de la station</p>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-50 bg-slate-50/30">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher une activité..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-50">
          {logs.length > 0 ? (
            logs.map((log) => (
              <div key={log.id} className="p-6 hover:bg-slate-50 transition-colors group">
                <div className="flex items-start gap-4">
                  <div className={cn(
                    "h-12 w-12 rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-110",
                    getColor(log.type)
                  )}>
                    {getIcon(log.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                      <h3 className="font-bold text-slate-900 truncate uppercase tracking-tight">
                        {log.title}
                      </h3>
                      <span className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-1 shrink-0">
                        <Clock className="h-3 w-3" />
                        {format(new Date(log.date), 'Pp', { locale: fr })}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 font-medium mb-3">
                      {log.description}
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center">
                        <UserIcon className="h-3 w-3 text-slate-500" />
                      </div>
                      <span className="text-xs font-bold text-slate-600">{log.user}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-20 text-center">
              <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <History className="h-10 w-10 text-slate-200" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Aucune activité</h3>
              <p className="text-slate-500 text-sm">Les événements de la station apparaîtront ici.</p>
            </div>
          )}
        </div>

        {logs.length > 0 && !showAll && (
          <div className="p-4 bg-slate-50/50 text-center border-t border-slate-50">
            <Link
              href="/gerant/logs?all=true"
              className="text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors inline-block"
            >
              Voir l'historique complet
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
