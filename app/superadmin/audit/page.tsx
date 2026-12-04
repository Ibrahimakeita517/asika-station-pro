"use client";

import { useEffect, useState } from "react";
import { getAuditLogs } from "@/app/actions/superadmin";
import {
  Shield,
  Search,
  Calendar,
  Filter,
  User,
  Activity,
  ArrowRight
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
  }, []);

  async function loadLogs() {
    setLoading(true);
    try {
      const data = await getAuditLogs();
      setLogs(data);
    } catch (error) {
      console.error("Erreur chargement logs", error);
    } finally {
      setLoading(false);
    }
  }

  const getActionColor = (action: string) => {
    if (action.includes("BLOCKED")) return "text-red-600 bg-red-50 border-red-100";
    if (action.includes("CREATE") || action.includes("CONFIRM")) return "text-orange-600 bg-orange-50 border-orange-100";
    if (action.includes("DELETE") || action.includes("REFUSE")) return "text-red-600 bg-red-50 border-red-100";
    if (action.includes("UPDATE")) return "text-orange-600 bg-orange-50 border-orange-100";
    return "text-neutral-600 bg-neutral-50 border-neutral-100";
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight flex items-center gap-3">
            <Shield className="h-8 w-8 text-orange-600" />
            JOURNAL D'AUDIT
          </h1>
          <p className="text-neutral-500 font-medium mt-1">Historique des actions administratives sur la plateforme</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Rechercher une action..."
              className="pl-11 pr-4 py-3 text-sm border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500 w-64 bg-white font-medium"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-3 border border-neutral-200 rounded-2xl text-sm font-black text-neutral-600 hover:bg-neutral-50 uppercase tracking-widest transition-colors">
            <Calendar className="h-4 w-4" />
            Période
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-neutral-100 bg-neutral-50/50 flex items-center justify-between">
          <span className="text-xs font-black text-neutral-900 uppercase tracking-[0.2em]">Dernières activités</span>
          <button onClick={loadLogs} className="text-[10px] font-black text-orange-600 hover:underline uppercase tracking-widest">Actualiser</button>
        </div>

        <div className="divide-y divide-neutral-100">
          {loading ? (
            <div className="p-12 text-center text-neutral-400 font-bold uppercase tracking-widest text-xs">Chargement des logs...</div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-neutral-400 font-bold uppercase tracking-widest text-xs">Aucun log enregistré</div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="px-8 py-6 hover:bg-neutral-50 transition-colors">
                <div className="flex items-start gap-6">
                  <div className={`mt-1 p-3 rounded-2xl border ${getActionColor(log.action)} shadow-sm`}>
                    <Activity className="h-5 w-5" />
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black text-neutral-900 uppercase tracking-tight">
                        {log.action}
                        <span className="ml-2 font-bold text-neutral-400 lowercase tracking-normal">sur {log.entityType}</span>
                      </h3>
                      <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                        {format(new Date(log.createdAt), "dd/MM/yyyy HH:mm:ss", { locale: fr })}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-6 text-[10px] font-black uppercase tracking-widest text-neutral-500">
                      <div className="flex items-center gap-1.5">
                        <User className="h-3 w-3" />
                        {log.user?.name || "Système"}
                      </div>
                      <div className="flex items-center gap-1.5">
                         <span className="opacity-50">IP:</span> {log.ipAddress || "Interne"}
                      </div>
                    </div>

                    {(log.oldValue || log.newValue) && (
                      <div className="mt-4 p-4 bg-neutral-50 rounded-2xl border border-neutral-100 text-[10px] font-mono grid grid-cols-2 gap-6">
                        <div>
                          <p className="text-neutral-400 font-black uppercase mb-2 tracking-widest opacity-70">Ancienne Valeur</p>
                          <div className="truncate text-red-600 font-bold">{log.oldValue || "(vide)"}</div>
                        </div>
                        <div>
                          <p className="text-neutral-400 font-black uppercase mb-2 tracking-widest flex items-center gap-2 opacity-70">
                            Nouvelle Valeur <ArrowRight className="h-2 w-2" />
                          </p>
                          <div className="truncate text-orange-600 font-bold">{log.newValue || "(vide)"}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-6 border-t border-neutral-100 bg-neutral-50 text-center">
          <button className="text-[10px] font-black text-orange-600 uppercase tracking-[0.2em] hover:text-orange-700 transition-colors">
            Voir tout l'historique
          </button>
        </div>
      </div>
    </div>
  );
}
