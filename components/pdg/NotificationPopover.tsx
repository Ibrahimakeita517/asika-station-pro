"use client";

import { Bell, AlertTriangle, Package, Banknote, Clock, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import { getPdgNotifications } from "@/app/actions/pdg";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { PushSubscriptionManager } from "../push/PushSubscriptionManager";

export default function NotificationPopover() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadNotifications() {
      const data = await getPdgNotifications();
      setNotifications(data);
      setLoading(false);
    }
    loadNotifications();
    // Refresh every 5 minutes
    const interval = setInterval(loadNotifications, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.length;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-slate-600 hover:bg-slate-50 rounded-full relative transition-colors"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2 h-2.5 w-2.5 bg-rose-500 rounded-full border-2 border-white animate-pulse"></span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)}></div>
          <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-20 animate-in fade-in zoom-in-95 duration-100">
            <div className="px-4 py-4 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">Alertes Critiques</h3>
                <PushSubscriptionManager />
              </div>
              <span className="text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded-full font-black">
                {unreadCount} NOUVELLES
              </span>
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center text-slate-400 text-sm font-medium">Chargement...</div>
              ) : notifications.length > 0 ? (
                notifications.map((n) => (
                  <div key={n.id} className="p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors flex gap-3">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      n.type === 'STOCK_LOW' ? 'bg-amber-50 text-amber-600' :
                      n.type === 'CASH_GAP' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'
                    }`}>
                      {n.type === 'STOCK_LOW' ? <Package className="h-5 w-5" /> :
                       n.type === 'CASH_GAP' ? <Banknote className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-black text-slate-900 leading-tight">{n.title}</p>
                      <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">{n.message}</p>
                      <div className="flex items-center gap-1 mt-2 text-[10px] text-slate-400 font-bold uppercase">
                        <Clock className="h-3 w-3" />
                        {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: fr })}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center">
                  <p className="text-sm text-slate-500 font-black uppercase tracking-widest">Aucune alerte</p>
                  <p className="text-xs text-slate-400 mt-2 font-medium">Tout fonctionne normalement dans votre réseau.</p>
                </div>
              )}
            </div>

            <button className="w-full py-3 bg-slate-50 text-center text-xs font-black text-blue-600 hover:bg-slate-100 transition-colors uppercase tracking-widest flex items-center justify-center gap-2">
              Voir tout l'historique <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
