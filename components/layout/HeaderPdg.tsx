"use client";

import { User, Menu, LogOut, Search, Settings } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import NotificationPopover from "@/components/pdg/NotificationPopover";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

interface HeaderProps {
  onMenuClick: () => void;
  performanceTrend?: { trend: string; isUp: boolean };
  isGracePeriod?: boolean;
}

export default function HeaderPdg({ onMenuClick, performanceTrend, isGracePeriod }: HeaderProps) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const handleLogout = async () => {
    await logoutAction();
  };

  const now = new Date();
  const options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };
  const dateString = now.toLocaleDateString('fr-FR', options);

  return (
    <header className="flex flex-col shrink-0 z-20">
      {isGracePeriod && (
        <div className="bg-brand-orange text-white text-[10px] font-bold py-1 px-4 text-center uppercase tracking-wider animate-pulse">
          Période de grâce active - Pensez à renouveler l'abonnement
        </div>
      )}
      <div className="h-16 bg-white border-b border-brand-gray flex items-center justify-between px-4 md:px-6 flex-shrink-0">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="md:hidden p-2 text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
          aria-label="Ouvrir le menu"
        >
          <Menu className="h-6 w-6" />
        </button>

        <div className="hidden lg:flex items-center relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3" />
          <input
            type="text"
            placeholder="Rechercher une station, un gérant..."
            className="pl-9 pr-4 py-1.5 bg-brand-gray border border-brand-gray rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/20 w-80 font-medium"
          />
        </div>

        <div className="hidden md:block lg:hidden text-xs font-bold text-slate-500 uppercase tracking-wider">
            {dateString}
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <div className="hidden md:flex flex-col items-end mr-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Global Performance</span>
            <span className={cn(
              "text-xs font-black mt-0.5",
              performanceTrend?.isUp ? "text-emerald-600" : "text-rose-600"
            )}>
              {performanceTrend?.isUp ? "+" : "-"}{performanceTrend?.trend || "0.0"}% ce mois
            </span>
        </div>

        <NotificationPopover />

        <div className="relative">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 p-1 pr-2 sm:pr-3 hover:bg-brand-gray rounded-full border border-transparent hover:border-brand-gray transition-all"
          >
            <div className="h-8 w-8 bg-brand-orange rounded-full flex items-center justify-center text-white font-bold text-xs shadow-md">
              DP
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-black text-slate-900 leading-none">Diarra PDG</p>
              <p className="text-[10px] text-brand-orange mt-1 font-bold uppercase tracking-tighter">Direction Générale</p>
            </div>
          </button>

          {showProfileMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowProfileMenu(false)}></div>
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-20 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-4 py-3 border-b border-slate-50 mb-1">
                  <p className="text-sm font-black text-slate-900">Diarra PDG</p>
                  <p className="text-xs text-slate-500 font-medium">pdg@station.ml</p>
                </div>
                <Link href="/pdg/settings" className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors font-bold">
                  <Settings className="h-4 w-4 text-slate-400" /> Paramètres
                </Link>
                <Link href="/pdg/profile" className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors font-bold">
                  <User className="h-4 w-4 text-slate-400" /> Profil Dirigeant
                </Link>
                <hr className="my-1 border-slate-50" />
                <button
                  onClick={handleLogout}
                  className="w-full px-4 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-3 transition-colors font-bold"
                >
                  <LogOut className="h-4 w-4" /> Déconnexion
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
