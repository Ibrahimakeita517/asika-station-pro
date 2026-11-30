"use client";

import { useState } from "react";
import SidebarContent from "./SidebarContent";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Sidebar({ user }: { user?: any }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Bouton Menu Mobile - Masqué pour le rôle POMPISTE car on utilise le BottomNav */}
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "md:hidden fixed top-4 left-4 z-50 p-2 bg-slate-900 text-white rounded-lg shadow-lg",
          user?.role === 'POMPISTE' && "hidden"
        )}
      >
        <Menu className="h-6 w-6" />
      </button>

      {/* Sidebar Desktop */}
      <div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-30">
        <SidebarContent user={user} />
      </div>

      {/* Sidebar Mobile (Overlay) */}
      {isOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-64 shadow-2xl animate-in slide-in-from-left duration-300">
            <SidebarContent user={user} onClose={() => setIsOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
