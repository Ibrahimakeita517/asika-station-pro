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
  ArrowRight,
  RefreshCw,
  Eye
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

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
      toast.error("Erreur lors du chargement des journaux d'audit");
    } finally {
      setLoading(false);
    }
  }

  const getActionColor = (action: string) => {
    const act = action.toUpperCase();
    if (act.includes("BLOCKED") || act.includes("SECURITY") || act.includes("DELETE") || act.includes("REFUSE"))
      return "text-rose-600 bg-rose-50 border-rose-100";
    if (act.includes("CREATE") || act.includes("CONFIRM") || act.includes("ONBOARD"))
      return "text-emerald-600 bg-emerald-50 border-emerald-100";
    if (act.includes("UPDATE") || act.includes("MANAGED") || act.includes("ROTATED"))
      return "text-orange-600 bg-orange-50 border-orange-100";
    return "text-neutral-600 bg-neutral-50 border-neutral-100";
  };

  const formatLogValue = (val: string) => {
    if (!val || val === "(vide)") return <span className="text-neutral-300 italic">Vide</span>;
    try {
      const parsed = JSON.parse(val);
      if (typeof parsed === 'object') {
        // Si c'est juste un changement de statut simple
        if (parsed.status && Object.keys(parsed).length === 1) {
          return <span className="font-black">{parsed.status}</span>;
        }
        // Sinon on affiche les clés importantes
        return (
          <div className="space-y-1">
            {Object.entries(parsed).map(([k, v]: [string, any]) => (
              <div key={k} className="flex gap-2">
                <span className="opacity-50">{k}:</span>
                <span className="font-bold">{String(v)}</span>
              </div>
            ))}
          </div>
        );
      }
      return val;
    } catch (e) {
      return val;
    }
  };

  const filteredLogs = logs.filter(log =>
    log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.entityType?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.user?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une action..."
              className="pl-11 pr-4 py-3 text-sm border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500 w-64 bg-white font-medium"
            />
          </div>
          <button
            onClick={loadLogs}
            className="flex items-center gap-2 px-5 py-3 bg-white border-2 border-neutral-100 rounded-2xl text-xs font-black text-neutral-600 hover:bg-neutral-50 uppercase tracking-widest transition-all"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-neutral-100 bg-neutral-50/50 flex items-center justify-between">
          <span className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em]">Flux d'activités récent</span>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Live Monitoring</span>
          </div>
        </div>

        <div className="divide-y divide-neutral-100">
          {loading && logs.length === 0 ? (
            <div className="p-20 text-center">
              <RefreshCw className="h-10 w-10 text-orange-600 animate-spin mx-auto mb-4" />
              <p className="text-xs font-black text-neutral-400 uppercase tracking-widest">Analyse du journal en cours...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-20 text-center">
              <Activity className="h-10 w-10 text-neutral-200 mx-auto mb-4" />
              <p className="text-xs font-black text-neutral-400 uppercase tracking-widest">Aucune activité trouvée</p>
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div key={log.id} className="px-8 py-8 hover:bg-neutral-50/50 transition-colors group">
                <div className="flex items-start gap-6">
                  <div className={`mt-1 p-3 rounded-2xl border ${getActionColor(log.action)} shadow-sm transition-transform group-hover:scale-110`}>
                    <Activity className="h-5 w-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-black text-neutral-900 uppercase tracking-tight">
                          {log.action.replace(/_/g, ' ')}
                        </h3>
                        <span className="px-2 py-0.5 bg-neutral-100 text-neutral-500 text-[9px] font-black rounded-md uppercase tracking-widest">
                          {log.entityType}
                        </span>
                      </div>
                      <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest bg-white border border-neutral-100 px-3 py-1 rounded-full shadow-sm">
                        {format(new Date(log.createdAt), "dd MMM yyyy • HH:mm:ss", { locale: fr })}
                      </span>
                    </div>

                    <div className="flex items-center gap-6 text-[10px] font-black uppercase tracking-widest text-neutral-500 mb-4">
                      <div className="flex items-center gap-2 px-2 py-1 bg-neutral-100 rounded-lg">
                        <User className="h-3 w-3 text-orange-600" />
                        <span className="text-neutral-900">{log.user?.name || "Système"}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                         <span className="opacity-40">Adresse IP:</span>
                         <span className="text-neutral-700">{log.ipAddress || "Interne"}</span>
                      </div>
                    </div>

                    {(log.oldValue || log.newValue) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-rose-50/30 rounded-2xl border border-rose-100/50">
                          <div className="text-[9px] text-rose-500 font-black uppercase mb-3 tracking-widest flex items-center gap-2">
                            <div className="h-1 w-1 rounded-full bg-rose-500" />
                            Ancienne Valeur
                          </div>
                          <div className="text-[11px] font-mono text-rose-700 break-words">
                            {formatLogValue(log.oldValue)}
                          </div>
                        </div>
                        <div className="p-4 bg-emerald-50/30 rounded-2xl border border-emerald-100/50">
                          <div className="text-[9px] text-emerald-600 font-black uppercase mb-3 tracking-widest flex items-center gap-2">
                            <div className="h-1 w-1 rounded-full bg-emerald-600" />
                            Nouvelle Valeur
                          </div>
                          <div className="text-[11px] font-mono text-emerald-700 break-words">
                            {formatLogValue(log.newValue)}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {filteredLogs.length > 0 && (
          <div className="p-6 border-t border-neutral-100 bg-neutral-50 text-center">
            <p className="text-[9px] font-black text-neutral-400 uppercase tracking-[0.2em]">
              Affichage des {filteredLogs.length} dernières actions de sécurité
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

