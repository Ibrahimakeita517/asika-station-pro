"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  PlayCircle,
  Banknote,
  Droplet,
  Package,
  Truck,
  Wallet,
  AlertTriangle,
  BarChart3,
  Bell,
  History,
  User,
  LogOut,
  X,
  Droplets,
  Fuel
} from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { logoutAction } from "@/app/actions/auth";

const navigation = [
  { name: "Tableau de bord", href: "/gerant/dashboard", icon: LayoutDashboard },
  { name: "Pompistes", href: "/gerant/pompistes", icon: Users },
  { name: "Affectations", href: "/gerant/assignments", icon: CalendarDays },
  { name: "Réception Recettes", href: "/gerant/cash-reception", icon: Banknote },
  { name: "Livre des Dettes", href: "/gerant/debts", icon: Wallet },
  { name: "Pompes & Pistolets", href: "/gerant/equipments", icon: Fuel },
  { name: "Carburants & Prix", href: "/gerant/prices", icon: Droplet },
  { name: "Gestion des Cuves", href: "/gerant/tanks", icon: Package },
  { name: "Fournisseurs", href: "/gerant/suppliers", icon: Truck },
  { name: "Dépenses", href: "/gerant/expenses", icon: Wallet },
  { name: "Journal d'activité", href: "/gerant/logs", icon: History },
];

export default function ManagerSidebar({ isOpen, onClose }: { isOpen?: boolean, onClose?: () => void }) {
  const pathname = usePathname();

  const handleLogout = async () => {
    await logoutAction();
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-brand-black overflow-y-auto border-r border-white/5">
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

      <div className="mt-6 flex-1 flex flex-col">
        <nav className="flex-1 px-3 space-y-0.5">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={cn(
                  isActive
                    ? "bg-brand-orange/10 text-brand-orange border-l-4 border-brand-orange"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200 border-l-4 border-transparent",
                  "group flex items-center px-4 py-2.5 text-sm font-semibold transition-all"
                )}
              >
                <item.icon
                  className={cn(
                    isActive ? "text-brand-orange" : "text-slate-500 group-hover:text-slate-400",
                    "mr-3 flex-shrink-0 h-5 w-5 transition-colors"
                  )}
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-white/5 bg-black/20">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-brand-orange flex items-center justify-center overflow-hidden border border-white/10">
            <Image src="/img/logo.png" alt="Profile" width={40} height={40} className="object-cover" />
          </div>
          <div className="overflow-hidden flex-1">
            <p className="text-sm font-bold text-white truncate">Modibo Gérant</p>
            <p className="text-[10px] text-brand-orange font-black uppercase tracking-wider">Manager Station</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-slate-400 hover:text-brand-orange hover:bg-white/5 rounded-xl transition-all border border-white/5"
        >
          <LogOut className="h-4 w-4" />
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
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm" onClick={onClose} />
          <div className="fixed inset-y-0 left-0 w-64 shadow-2xl animate-in slide-in-from-left duration-300">
            {SidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
