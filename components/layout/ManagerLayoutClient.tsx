"use client";

import { useState } from "react";
import ManagerSidebar from "@/components/layout/ManagerSidebar";
import Header from "@/components/layout/Header";

interface ManagerLayoutClientProps {
  children: React.ReactNode;
  user: any;
}

export default function ManagerLayoutClient({ children, user }: ManagerLayoutClientProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-brand-gray overflow-hidden">
      {/* Sidebar Gérant */}
      <ManagerSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden md:pl-64">
        {/* Header avec les infos utilisateur */}
        <Header user={user} onMenuClick={() => setIsSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-brand-gray pb-24 md:pb-8">
          {children}
        </main>
      </div>
    </div>
  );
}
