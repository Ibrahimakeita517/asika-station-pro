"use strict";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  FileText,
  Users,
  MapPin,
  Bell,
  HelpCircle,
  BarChart3,
  ShieldCheck,
  Database,
  Lock,
  Settings,
  LogOut,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction, getCurrentUser } from "@/app/actions/auth";
import Image from "next/image";
import { useEffect, useState } from "react";

const navigation = [
  { name: "Tableau de bord", href: "/superadmin/dashboard", icon: LayoutDashboard },
  { name: "Entreprises", href: "/superadmin/companies", icon: Building2 },
  { name: "Abonnements", href: "/superadmin/subscriptions", icon: CreditCard },
  { name: "Paiements", href: "/superadmin/payments", icon: CreditCard },
  { name: "Facturation", href: "/superadmin/invoices", icon: FileText },
  { name: "Utilisateurs", href: "/superadmin/users", icon: Users },
  { name: "Toutes les stations", href: "/superadmin/stations", icon: MapPin },
  { name: "Notifications", href: "/superadmin/notifications", icon: Bell },
  { name: "Support client", href: "/superadmin/support", icon: HelpCircle },
  { name: "Rapports", href: "/superadmin/reports", icon: BarChart3 },
  { name: "Administrateurs", href: "/superadmin/admins", icon: ShieldCheck },
  { name: "Sauvegardes", href: "/superadmin/backups", icon: Database },
  { name: "Sécurité", href: "/superadmin/security", icon: Lock },
  { name: "Paramètres", href: "/superadmin/settings", icon: Settings },
];

export default function SuperAdminSidebar({ isOpen, onClose }: { isOpen?: boolean, onClose?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    async function loadUser() {
      const u = await getCurrentUser();
      setUser(u);
    }
    loadUser();
  }, []);

  const handleLogout = async () => {
    await logoutAction();
  };

  const userPermissions = user?.permissions ? JSON.parse(user.permissions) : [];
  const isAdmin = user?.role === "ADMIN";
  const isSuperAdmin = user?.role === "SUPERADMIN";

  const filteredNavigation = navigation.filter(item => {
    if (isSuperAdmin) return true;
    if (isAdmin) {
      return userPermissions.includes(item.href);
    }
    return false;
  });

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#171717] overflow-y-auto">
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

      <div className="mt-8 flex-1 flex flex-col">
        <nav className="flex-1 px-4 space-y-2">
          {filteredNavigation.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={cn(
                  isActive
                    ? "bg-orange-600 text-white shadow-lg shadow-orange-900/20"
                    : "text-neutral-400 hover:bg-neutral-800 hover:text-white",
                  "group flex items-center px-4 py-3 text-xs font-black uppercase tracking-widest rounded-2xl transition-all"
                )}
              >
                <item.icon
                  className={cn(
                    isActive ? "text-white" : "text-neutral-500 group-hover:text-neutral-300",
                    "mr-3 flex-shrink-0 h-5 w-5"
                  )}
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 bg-neutral-900 m-4 rounded-[2rem] border border-neutral-800">
        <div className="flex items-center p-2">
          <div className="h-10 w-10 rounded-xl bg-orange-500 flex items-center justify-center overflow-hidden border border-orange-400/20 shadow-inner">
            <Image src="/img/logo.png" alt="Profile" width={40} height={40} className="object-cover" />
          </div>
          <div className="ml-3 overflow-hidden">
            <p className="text-sm font-black text-white truncate uppercase tracking-tighter">{user?.name || "Admin"}</p>
            <p className="text-[10px] text-neutral-500 font-black truncate uppercase tracking-widest">{user?.role === 'SUPERADMIN' ? 'Super Admin' : 'Administrateur'}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white bg-neutral-800 hover:bg-[#171717] rounded-xl transition-all border border-neutral-700"
        >
          <LogOut className="h-4 w-4 text-orange-500" />
          Déconnexion
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Sidebar Desktop */}
      <div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-30 border-r border-neutral-800">
        {SidebarContent}
      </div>

      {/* Sidebar Mobile (Overlay) */}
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
