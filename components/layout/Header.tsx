import { Bell, User, LogOut, Menu, ArrowRight, X } from "lucide-react";
import { useState, useEffect } from "react";
import { PushSubscriptionManager } from "../push/PushSubscriptionManager";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getUrgentNotifications } from "@/app/actions/notifications";

interface HeaderProps {
  user?: any;
  onMenuClick?: () => void;
}

export default function Header({ user, onMenuClick }: HeaderProps) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Chargement des notifications réelles
  useEffect(() => {
    if (user?.stationId) {
      const fetchNotifs = async () => {
        const data = await getUrgentNotifications(user.stationId);
        setNotifications(data);
      };
      fetchNotifs();
      const interval = setInterval(fetchNotifs, 60000); // Rafraîchir toutes les minutes
      return () => clearInterval(interval);
    }
  }, [user?.stationId]);

  // Formatage de la date
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };
  const dateString = now.toLocaleDateString('fr-FR', options);

  const getInitials = (name: string) => {
    return name?.split(" ").map((n) => n[0]).join("").toUpperCase().substring(0, 2) || "??";
  };

  return (
    <header className="flex flex-col shrink-0 z-30">
      {user?.isGracePeriod && (
        <div className="bg-brand-orange text-white text-[10px] font-bold py-1 px-4 text-center uppercase tracking-wider animate-pulse">
          Période de grâce active - Pensez à renouveler l'abonnement
        </div>
      )}
      <div className="h-20 bg-white border-b border-brand-gray flex items-center justify-between px-4 md:px-8 flex-shrink-0 shadow-sm">
        <div className="flex items-center gap-4">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="p-3 -ml-2 text-brand-black/60 hover:bg-brand-gray rounded-2xl md:hidden transition-all active:scale-95"
          >
            <Menu className="h-6 w-6" />
          </button>
        )}

        <div className="hidden md:block">
          <p className="max-w-[50vw] truncate text-[10px] text-brand-orange font-black uppercase tracking-[0.2em] mb-0.5">
            {user?.station?.name || "Toutes les stations"}
            {user?.company?.name ? ` · ${user.company.name}` : ""}
          </p>
          <h1 className="text-sm font-black text-brand-black capitalize">
            {dateString}
          </h1>
        </div>
      </div>

          <div className="flex items-center gap-3 md:gap-6">
        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className={`p-3 rounded-2xl relative transition-all active:scale-90 ${showNotifications ? 'bg-brand-orange text-white shadow-lg shadow-orange-200' : 'bg-brand-gray text-brand-black/60 hover:bg-brand-black/5'}`}
          >
            <Bell className="h-5 w-5" />
            <span className="absolute top-2.5 right-2.5 h-2.5 w-2.5 bg-brand-orange rounded-full border-2 border-white"></span>
          </button>

          {showNotifications && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => { setShowNotifications(false); setSelectedNotif(null); }}></div>
              <div className="absolute right-0 mt-4 w-[320px] sm:w-[400px] bg-white rounded-[2.5rem] shadow-2xl border border-brand-black/5 overflow-hidden z-20 animate-in fade-in zoom-in-95 duration-200">

                {selectedNotif ? (
                  /* CARTE DE LECTURE DU MESSAGE */
                  <div className="p-8 animate-in slide-in-from-right-4 duration-300">
                    <button
                      onClick={() => setSelectedNotif(null)}
                      className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 hover:text-brand-black flex items-center gap-2"
                    >
                      ← Retour aux alertes
                    </button>

                    <div className={`inline-block px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest mb-4 ${selectedNotif.urgent ? "bg-rose-500 text-white" : "bg-brand-orange text-white"}`}>
                      {selectedNotif.category}
                    </div>

                    <h3 className="text-xl font-black text-brand-black leading-tight mb-4 uppercase tracking-tighter">
                      {selectedNotif.title}
                    </h3>

                    <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 mb-6">
                      <p className="text-sm font-medium text-slate-600 leading-relaxed italic">
                        "{selectedNotif.message}"
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{selectedNotif.time}</span>
                      <button className="bg-brand-black text-white text-[10px] font-black px-6 py-3 rounded-xl uppercase tracking-widest shadow-lg active:scale-95 transition-all">
                        Agir maintenant
                      </button>
                    </div>
                  </div>
                ) : (
                  /* LISTE DES MESSAGES */
                  <>
                    <div className="px-8 py-6 bg-slate-50 border-b border-brand-black/5 flex justify-between items-center">
                      <div className="flex flex-col gap-1">
                        <h3 className="text-xs font-black text-brand-black uppercase tracking-[0.1em]">Alertes & Notifications</h3>
                        <PushSubscriptionManager />
                      </div>
                      <span className="bg-brand-orange text-white text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest">
                        {notifications.length} Actives
                      </span>
                    </div>

                    <div className="max-h-[350px] overflow-y-auto">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => setSelectedNotif(n)}
                          className="px-8 py-6 hover:bg-slate-50 transition-all cursor-pointer border-b border-brand-black/5 last:border-0 group relative"
                        >
                          <div className="flex justify-between items-start mb-1">
                            <p className={`text-xs font-black uppercase tracking-tight ${n.urgent ? 'text-brand-orange' : 'text-brand-black'}`}>{n.title}</p>
                            <span className="text-[9px] text-brand-black/30 font-medium">{n.time}</span>
                          </div>
                          <p className="text-[11px] text-brand-black/60 leading-tight group-hover:text-brand-black transition-colors line-clamp-2">{n.message}</p>
                        </div>
                      ))}
                    </div>

                    <div className="px-6 py-4 text-center border-t border-brand-black/5">
                      <button className="text-[10px] font-black text-brand-orange uppercase tracking-widest hover:underline">Voir tout le journal</button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* Profil */}
        <div className="relative">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 p-1 pr-2 sm:pr-3 hover:bg-brand-gray rounded-full border border-transparent hover:border-brand-black/10 transition-all"
          >
            <div className="h-8 w-8 bg-brand-orange rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm">
              {user ? getInitials(user.name) : "??"}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-bold text-brand-black leading-none">{user?.name || "Invité"}</p>
              <p className="text-[10px] text-brand-black/50 mt-1 font-medium uppercase tracking-tighter">Connecté</p>
            </div>
          </button>

          {showProfileMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowProfileMenu(false)}></div>
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-brand-black/5 py-2 z-20 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-4 py-3 border-b border-brand-black/5 mb-1">
                  <p className="text-sm font-bold text-brand-black">{user?.name}</p>
                  <p className="text-xs text-brand-black/50">{user?.email}</p>
                </div>
                <Link
                  href="/gerant/profile"
                  onClick={() => setShowProfileMenu(false)}
                  className="w-full px-4 py-2 text-left text-sm text-brand-black/70 hover:bg-brand-gray flex items-center gap-3 transition-colors"
                >
                  <User className="h-4 w-4 text-brand-black/40" /> Mon Profil
                </Link>
                <hr className="my-1 border-brand-black/5" />
                <form action={async () => {
                  const { logoutAction } = await import("@/app/actions/auth");
                  await logoutAction();
                }}>
                  <button type="submit" className="w-full px-4 py-2 text-left text-sm text-brand-orange hover:bg-brand-orange/5 flex items-center gap-3 transition-colors">
                    <LogOut className="h-4 w-4" /> Déconnexion
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  </header>
  );
}
