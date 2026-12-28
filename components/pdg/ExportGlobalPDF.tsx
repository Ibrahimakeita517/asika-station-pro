"use client";

import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateGlobalNetworkPDF } from "@/lib/pdf";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface ExportGlobalPDFProps {
  stats: any;
  quotas: any[];
}

export default function ExportGlobalPDF({ stats, quotas }: ExportGlobalPDFProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const url = await generateGlobalNetworkPDF({
        date: format(new Date(), 'dd MMMM yyyy HH:mm', { locale: fr }),
        stats: {
          totalCA: stats.totalCA,
          totalReceived: stats.totalReceived,
          totalPending: stats.totalPending,
          totalGap: stats.totalGap,
          totalVolume: stats.totalVolume,
        },
        quotas: quotas.map(q => ({
          label: q.label,
          current: q.current,
          target: q.target,
          suffix: q.suffix
        }))
      });

      const link = document.createElement('a');
      link.href = url;
      link.download = `rapport-global-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Rapport Global PDF généré");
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
      onClick={handleExport}
      disabled={isExporting}
      className="bg-white border-slate-100 text-slate-600 font-bold rounded-2xl flex gap-2 hover:bg-slate-50 shadow-sm transition-all"
    >
      {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
      <span className="hidden sm:inline">Exporter PDF Global</span>
    </Button>
  );
}
