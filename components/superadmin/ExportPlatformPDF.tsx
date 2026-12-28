"use client";

import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { generatePlatformStatsPDF } from "@/lib/pdf";
import { toast } from "sonner";

interface ExportPlatformPDFProps {
  stats: any;
}

export default function ExportPlatformPDF({ stats }: ExportPlatformPDFProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const url = await generatePlatformStatsPDF({
        days: 365,
        totalUsers: stats.totalUsers,
        growth: "15", // Donnée statique pour l'exemple
        avgRevenuePerClient: stats.totalRevenue / (stats.totalCompanies || 1),
        revenueHistory: stats.revenueHistory || [],
        revenueCurrentPeriod: stats.totalRevenue
      });

      const link = document.createElement('a');
      link.href = url;
      link.download = `plateforme-stats-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Rapport Plateforme PDF généré");
    } catch (error) {
      console.error("PDF Export Error:", error);
      toast.error("Erreur lors de la génération du PDF");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={isExporting}
      className="px-6 py-2.5 bg-orange-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-orange-700 transition-all flex items-center gap-2 shadow-lg shadow-orange-900/10 disabled:opacity-50"
    >
      {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
      Exporter Rapport
    </button>
  );
}
