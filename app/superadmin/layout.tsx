"use client";

import { useState } from "react";
import SuperAdminSidebar from "@/components/layout/SuperAdminSidebar";
import { Menu, Bell, Search, User, X, ChevronRight, Clock, AlertTriangle } from "lucide-react";
import { PushSubscriptionManager } from "@/components/push/PushSubscriptionManager";

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <div className="min-h-screen bg-brand-gray">
      <SuperAdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="md:pl-64 flex flex-col flex-1">
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b bg-brand-black px-4 shadow-xl md:px-8 text-white">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-400 md:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>

          <div className="hidden md:flex flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Rechercher entreprise, utilisateur..."
              className="w-full pl-10 pr-4 py-2 text-sm border-none bg-white/5 rounded-full focus:outline-none focus:ring-2 focus:ring-brand-orange transition-all text-white placeholder:text-gray-500"
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-gray-400 hover:bg-white/5 rounded-full transition-colors"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-brand-orange rounded-full border-2 border-brand-black"></span>
              </button>

              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowNotifications(false)}></div>
                  <div className="absolute right-0 mt-4 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-white/10 overflow-hidden z-20 animate-in fade-in zoom-in-95 duration-200">
                    <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                      <div className="flex flex-col gap-1">
                        <h3 className="text-xs font-black text-brand-black uppercase tracking-wider">Administration Système</h3>
                        <PushSubscriptionManager />
                      </div>
                      <span className="text-[10px] bg-brand-orange text-white px-2 py-0.5 rounded-full font-black">
                        INFRASTRUCTURE
                      </span>
                    </div>

                    <div className="max-h-[300px] overflow-y-auto p-4">
                      <div className="p-4 border border-brand-orange/10 bg-brand-orange/5 rounded-xl flex gap-3">
                        <AlertTriangle className="h-5 w-5 text-brand-orange flex-shrink-0" />
                        <div>
                          <p className="text-xs font-black text-brand-black leading-tight uppercase">Système de Notification Actif</p>
                          <p className="text-[10px] text-gray-500 mt-1 font-medium leading-relaxed">Activez les notifications push pour recevoir les alertes critiques de maintenance et d'abonnement.</p>
                        </div>
                      </div>
                    </div>

                    <button className="w-full py-3 bg-gray-50 text-center text-[10px] font-black text-brand-black hover:bg-gray-100 transition-colors uppercase tracking-widest flex items-center justify-center gap-2">
                      Accéder au centre de contrôle <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="h-8 w-px bg-white/10 mx-1"></div>
            <div className="flex items-center gap-3 pl-2">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-black text-white leading-none uppercase tracking-tight">Admin StationPro</p>
                <p className="text-[10px] text-brand-orange font-black mt-1 uppercase tracking-widest">Super Administrateur</p>
              </div>
              <div className="h-9 w-9 rounded-2xl bg-brand-orange flex items-center justify-center text-white shadow-lg shadow-brand-orange/20">
                <User className="h-5 w-5" />
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
