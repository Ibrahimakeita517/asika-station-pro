"use client";

import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateStationReportPDF } from "@/lib/pdf";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface ExportDashboardPDFProps {
  stationName: string;
  period: string;
  stats: any;
}

export default function ExportDashboardPDF({ stationName, period, stats }: ExportDashboardPDFProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const url = await generateStationReportPDF({
        stationName,
        period: period === 'today' ? "Aujourd'hui" : period === 'week' ? "Cette Semaine" : "Ce Mois",
        date: format(new Date(), 'dd MMMM yyyy', { locale: fr }),
        commercial: stats.commercial,
        tanks: stats.tanks,
        live: stats.live
      });

      const link = document.createElement('a');
      link.href = url;
      link.download = `rapport-${stationName.toLowerCase().replace(/\s+/g, '-')}-${period}-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Rapport PDF généré");
    } catch (error) {
      console.error("PDF Export Error:", error);
      toast.error("Erreur lors de la génération du PDF");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleExport}
      disabled={isExporting}
      className="border-slate-200 text-slate-600 font-bold rounded-xl flex gap-2 hover:bg-slate-50 transition-all"
    >
      {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
      <span className="hidden sm:inline">Exporter PDF</span>
    </Button>
  );
}
