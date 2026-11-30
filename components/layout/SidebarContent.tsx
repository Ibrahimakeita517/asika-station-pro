"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlayCircle,
  ClipboardCheck,
  ArrowLeftRight,
  History,
  AlertTriangle,
  X,
  LogOut
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/app/actions/auth";
import Image from "next/image";

const navigation = [
  { name: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
  { name: "Mes relevés", href: "/readings/new", icon: ClipboardCheck },
  { name: "Passations", href: "/handovers", icon: ArrowLeftRight },
  { name: "Historique", href: "/history", icon: History },
];

interface Props {
  user: any;
  onClose?: () => void;
}

export default function SidebarContent({ user, onClose }: Props) {
  const pathname = usePathname();

  const handleLogout = async () => {
    await logoutAction();
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  return (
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

      <div className="mt-8 flex-1 flex flex-col">
        <nav className="flex-1 px-3 space-y-1">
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
                    : "text-gray-300 hover:bg-white/5 hover:text-white",
                  "group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all"
                )}
              >
                <item.icon
                  className={cn(
                    isActive ? "text-white" : "text-gray-400 group-hover:text-gray-300",
                    "mr-3 flex-shrink-0 h-5 w-5"
                  )}
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 bg-white/5 m-4 rounded-2xl border border-white/5">
        <div className="flex items-center">
          <div className="h-10 w-10 rounded-full bg-brand-orange flex items-center justify-center text-white font-bold">
            {user ? getInitials(user.name) : "??"}
          </div>
          <div className="ml-3 overflow-hidden">
            <p className="text-sm font-medium text-white truncate">{user?.name || "Invité"}</p>
            <p className="text-xs text-gray-400 truncate">{user?.station?.name || "Sans station"}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-gray-400 hover:text-brand-orange hover:bg-white/5 rounded-xl transition-all border border-white/5"
        >
          <LogOut className="h-4 w-4" />
          Déconnexion
        </button>
      </div>
    </div>
  );
}
