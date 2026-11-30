"use client";

import { useState } from "react";
import ControllerSidebar from "@/components/layout/ControllerSidebar";
import Header from "@/components/layout/Header";

export default function ControllerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-brand-gray overflow-hidden">
      {/* Sidebar Contrôleur */}
      <ControllerSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden md:pl-64">
        {/* Header réutilisé */}
        <Header onMenuClick={() => setIsSidebarOpen(true)} />

        {/* Zone de contenu Contrôleur */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
