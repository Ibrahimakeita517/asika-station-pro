"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowRightLeft,
  History,
  UserCircle,
  AlertTriangle
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomNavProps {
  hasPending?: boolean;
}

export default function BottomNav({ hasPending = false }: BottomNavProps) {
  const pathname = usePathname();

  const navigation = [
    { name: "Accueil", href: "/dashboard", icon: LayoutDashboard },
    ...(hasPending ? [{ name: "Passations", href: "/handovers", icon: ArrowRightLeft }] : []),
    { name: "Incidents", href: "/incidents", icon: AlertTriangle },
    { name: "Historique", href: "/history", icon: History },
    { name: "Profil", href: "/profile", icon: UserCircle },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-brand-gray px-6 py-3 z-50 flex justify-between items-center shadow-[0_-4px_20px_rgba(0,0,0,0.05)] rounded-t-[2.5rem]">
      {navigation.map((item) => {
        const isActive = pathname === item.href;
        return (
          <Link
            key={item.name}
            href={item.href}
            className={cn(
              "flex flex-col items-center gap-1 transition-all active:scale-90",
              isActive ? "text-brand-orange" : "text-brand-black/40"
            )}
          >
            <div className={cn(
                "p-2.5 rounded-2xl transition-all",
                isActive ? "bg-brand-orange/10" : "bg-transparent"
            )}>
                <item.icon className={cn("h-6 w-6", isActive ? "stroke-[2.5px]" : "stroke-[2px]")} />
            </div>
            <span className={cn("text-[10px] font-black uppercase tracking-tighter transition-all", isActive ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1 h-0 overflow-hidden")}>
                {item.name}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
