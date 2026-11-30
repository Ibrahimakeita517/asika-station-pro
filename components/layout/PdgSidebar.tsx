"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  TrendingUp,
  Wallet,
  Package,
  BellRing,
  FileBarChart,
  Settings,
  LogOut,
  X,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { logoutAction } from "@/app/actions/auth";

const navigation = [
  { name: "Tableau de bord", href: "/pdg/dashboard", icon: LayoutDashboard },
  { name: "Mes Stations", href: "/pdg/stations", icon: Building2 },
  { name: "Ventes & CA", href: "/pdg/sales", icon: TrendingUp },
  { name: "Stocks & Approvis.", href: "/pdg/stocks", icon: Package },
  { name: "Demandes d'Autorisation", href: "/pdg/approvals", icon: BellRing },
  { name: "Finances & Dépenses", href: "/pdg/expenses", icon: Wallet },
  { name: "Rapports de Gestion", href: "/pdg/reports", icon: FileBarChart },
];

export default function PdgSidebar({ isOpen, onClose }: { isOpen?: boolean, onClose?: () => void }) {
  const pathname = usePathname();

  const handleLogout = async () => {
    await logoutAction();
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-brand-black overflow-y-auto">
      <div className="flex items-center justify-center h-40 flex-shrink-0 px-4 border-b border-white/5 bg-brand-black relative">
        <div className="flex items-center justify-center w-full">
          <Image
            src="/img/logo.png"
            alt="Logo"
            width={220}
            height={100}
            className="object-contain"
            priority
          />
        </div>
        {onClose && (
          <button onClick={onClose} className="md:hidden absolute right-4 top-4 text-slate-400 hover:text-white transition-colors">
            <X className="h-6 w-6" />
          </button>
        )}
      </div>

      <div className="px-4 py-6">
          <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3">Espace Dirigeant</p>
              <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-brand-orange flex items-center justify-center text-white font-bold text-sm">DP</div>
                  <div>
                      <p className="text-sm font-bold text-white leading-none">Diarra PDG</p>
                      <p className="text-[10px] text-brand-orange font-bold mt-1 uppercase tracking-wider">Direction Générale</p>
                  </div>
              </div>
          </div>
      </div>

      <div className="flex-1 flex flex-col px-3">
        <nav className="flex-1 space-y-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={cn(
                  isActive
                    ? "bg-brand-orange text-white shadow-lg shadow-brand-orange/20"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-100",
                  "group flex items-center px-4 py-3 text-sm font-bold rounded-xl transition-all duration-200"
                )}
              >
                <item.icon
                  className={cn(
                    isActive ? "text-white" : "text-slate-500 group-hover:text-slate-300",
                    "mr-3 flex-shrink-0 h-5 w-5 transition-colors"
                  )}
                />
                {item.name}
                {isActive && <ChevronRight className="ml-auto h-4 w-4 text-white/50" />}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-white/5">
        <Link
          href="/pdg/settings"
          className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all"
        >
          <Settings className="h-5 w-5" />
          Paramètres Entreprise
        </Link>
        <button
          onClick={handleLogout}
          className="w-full mt-2 flex items-center gap-3 px-4 py-3 text-sm font-bold text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"
        >
          <LogOut className="h-5 w-5" />
          Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-30">
        {SidebarContent}
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm" onClick={onClose} />
          <div className="fixed inset-y-0 left-0 w-64 shadow-2xl animate-in slide-in-from-left duration-300">
            {SidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
