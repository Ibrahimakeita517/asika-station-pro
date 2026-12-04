"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShieldCheck,
  Hash,
  Users,
  Building2,
  Banknote,
  Package,
  Truck,
  Wallet,
  ClipboardList,
  AlertOctagon,
  MessageSquareQuote,
  FileBarChart,
  History,
  Bell,
  User,
  LogOut,
  X,
  Search,
  Fuel
} from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { logoutAction } from "@/app/actions/auth";

const navigation = [
  { name: "Tableau de bord", href: "/controleur/dashboard", icon: LayoutDashboard },
  { name: "Stations", href: "/controleur/stations", icon: Building2 },
  { name: "Gestion des comptes", href: "/controleur/users", icon: Users },
  { name: "Validation Tarifs", href: "/controleur/approvals", icon: ShieldCheck },
  { name: "Supervision Services", href: "/controleur/services", icon: Fuel },
  { name: "Contrôle des Ventes", href: "/controleur/sales", icon: ClipboardList },
  { name: "Contrôle des Index", href: "/controleur/indexes", icon: Hash },
  { name: "Suivi Pompistes", href: "/controleur/pompistes", icon: Users },
  { name: "Audit Recettes", href: "/controleur/cash", icon: Banknote },
  { name: "Audit Stocks", href: "/controleur/stocks", icon: Package },
  { name: "Audit Livraisons", href: "/controleur/deliveries", icon: Truck },
  { name: "Examen Dépenses", href: "/controleur/expenses", icon: Wallet },
  { name: "Missions Terrain", href: "/controleur/missions", icon: ClipboardList },
  { name: "Gestion Anomalies", href: "/controleur/anomalies", icon: AlertOctagon },
  { name: "Demandes Explication", href: "/controleur/explanations", icon: MessageSquareQuote },
  { name: "Rapports d'Audit", href: "/controleur/reports", icon: FileBarChart },
  { name: "Journal d'Audit", href: "/controleur/logs", icon: History },
];

export default function ControllerSidebar({ isOpen, onClose }: { isOpen?: boolean, onClose?: () => void }) {
  const pathname = usePathname();

  const handleLogout = async () => {
    await logoutAction();
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#171717] overflow-y-auto border-r border-neutral-800">
      <div className="flex items-center justify-center h-40 flex-shrink-0 px-4 border-b border-neutral-800 bg-[#171717] relative">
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
          <button onClick={onClose} className="md:hidden absolute right-4 top-4 text-neutral-400 hover:text-white transition-colors">
            <X className="h-6 w-6" />
          </button>
        )}
      </div>

      <div className="px-4 py-6">
          <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
              <input
                type="text"
                placeholder="Rechercher audit..."
                className="w-full bg-neutral-900 border border-neutral-800 rounded-2xl py-3 pl-12 pr-4 text-[10px] font-black uppercase tracking-widest text-neutral-300 focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
              />
          </div>
      </div>

      <div className="mt-2 flex-1 flex flex-col">
        <nav className="flex-1 px-4 space-y-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={cn(
                  isActive
                    ? "bg-orange-600 text-[#171717] font-black"
                    : "text-neutral-500 hover:bg-neutral-800/50 hover:text-neutral-200",
                  "group flex items-center px-4 py-3 text-[10px] font-black uppercase tracking-widest rounded-2xl transition-all"
                )}
              >
                <item.icon
                  className={cn(
                    isActive ? "text-[#171717]" : "text-neutral-600 group-hover:text-neutral-400",
                    "mr-3 flex-shrink-0 h-5 w-5 transition-colors"
                  )}
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-6 border-t border-neutral-800 bg-neutral-900/50">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-orange-600 flex items-center justify-center overflow-hidden border border-orange-500/20">
            <Image src="/img/logo.png" alt="Profile" width={40} height={40} className="object-cover" />
          </div>
          <div className="overflow-hidden flex-1">
            <p className="text-sm font-black text-white truncate uppercase tracking-tighter">Contrôleur</p>
            <p className="text-[10px] text-orange-500 font-black uppercase tracking-widest">Audit & Conformité</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-neutral-500 hover:text-orange-500 hover:bg-neutral-800 rounded-xl transition-all border border-neutral-800"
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
          <div className="fixed inset-0 bg-[#171717]/80 backdrop-blur-sm" onClick={onClose} />
          <div className="fixed inset-y-0 left-0 w-64 shadow-2xl animate-in slide-in-from-left duration-300">
            {SidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
