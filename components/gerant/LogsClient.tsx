"use client";

import { useState } from "react";
import {
  History,
  PlayCircle,
  Banknote,
  Truck,
  Wallet,
  Clock,
  User as UserIcon,
  Search,
  Filter,
  X
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

interface Log {
  id: string;
  type: string;
  title: string;
  description: string;
  date: string;
  user: string;
}

interface LogsClientProps {
  initialLogs: Log[];
  showAll: boolean;
}

export default function LogsClient({ initialLogs, showAll }: LogsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [type, setType] = useState(searchParams.get("type") || "all");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (search) params.set("search", search);
    else params.delete("search");

    if (type !== "all") params.set("type", type);
    else params.delete("type");

    router.push(`/gerant/logs?${params.toString()}`);
  };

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
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher une activité..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none cursor-pointer font-bold text-slate-700"
              >
                <option value="all">Tous les types</option>
                <option value="SERVICE">Services</option>
                <option value="CASH">Recettes</option>
                <option value="DELIVERY">Livraisons</option>
                <option value="EXPENSE">Dépenses</option>
              </select>

              <button
                type="submit"
                className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all flex items-center gap-2"
              >
                <Filter className="h-4 w-4" />
                Filtrer
              </button>

              {(search || type !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setType("all");
                    router.push("/gerant/logs" + (showAll ? "?all=true" : ""));
                  }}
                  className="p-2.5 bg-slate-100 text-slate-500 rounded-xl hover:bg-slate-200 transition-all"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="divide-y divide-slate-50">
          {initialLogs.length > 0 ? (
            initialLogs.map((log) => (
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
              <h3 className="text-lg font-bold text-slate-900">Aucune activité trouvée</h3>
              <p className="text-slate-500 text-sm">Essayez de modifier vos filtres ou votre recherche.</p>
            </div>
          )}
        </div>

        {initialLogs.length > 0 && !showAll && (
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
