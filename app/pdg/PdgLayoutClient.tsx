"use client";

import { useState } from "react";
import PdgSidebar from "@/components/layout/PdgSidebar";
import HeaderPdg from "@/components/layout/HeaderPdg";

export default function PdgLayout({
  children,
  performanceTrend,
  isGracePeriod
}: {
  children: React.ReactNode;
  performanceTrend: { trend: string; isUp: boolean };
  isGracePeriod?: boolean;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-brand-gray overflow-hidden">
      <PdgSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden md:pl-64">
        <HeaderPdg
          onMenuClick={() => setIsSidebarOpen(true)}
          performanceTrend={performanceTrend}
          isGracePeriod={isGracePeriod}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
