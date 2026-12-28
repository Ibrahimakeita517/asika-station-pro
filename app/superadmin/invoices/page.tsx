"use client";

import { useEffect, useState } from "react";
import { getInvoices } from "@/app/actions/superadmin";
import {
  FileText,
  Search,
  Download,
  Eye,
  Filter,
  Building2,
  Calendar,
  CreditCard,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { formatFCFA } from "@/lib/utils";
import { toast } from "sonner";

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    loadInvoices();
  }, []);

  async function loadInvoices() {
    setLoading(true);
    try {
      const data = await getInvoices();
      setInvoices(data);
    } catch (error) {
      console.error("Erreur chargement factures", error);
      toast.error("Impossible de charger les factures");
    } finally {
      setLoading(false);
    }
  }

  const filteredInvoices = invoices.filter(inv =>
    inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    inv.company?.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExportCSV = () => {
    setIsExporting(true);
    try {
      const headers = ["N° Facture", "Client", "Date d'émission", "Montant", "Statut"];
      const rows = filteredInvoices.map(inv => [
        inv.invoiceNumber,
        inv.company?.name,
        format(new Date(inv.issueDate), "dd/MM/yyyy"),
        inv.amount,
        inv.status
      ]);

      const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `factures-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Export CSV réussi");
    } catch (error) {
      toast.error("Erreur lors de l'exportation");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">FACTURES & REÇUS</h1>
          <p className="text-neutral-500 font-medium mt-1">Gestion et suivi de la facturation client</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="N° facture ou entreprise..."
              className="pl-11 pr-4 py-3 text-sm border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500 w-64 bg-white font-medium"
            />
          </div>
          <button
            onClick={handleExportCSV}
            disabled={isExporting}
            className="flex items-center gap-2 px-6 py-3 bg-[#171717] text-white rounded-xl text-[10px] font-black hover:bg-black transition-all uppercase tracking-widest shadow-lg shadow-neutral-900/20 disabled:opacity-50"
          >
            {isExporting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Exporter CSV
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-100 text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em]">
                <th className="px-8 py-5">N° Facture</th>
                <th className="px-8 py-5">Client</th>
                <th className="px-8 py-5">Date d'émission</th>
                <th className="px-8 py-5">Montant</th>
                <th className="px-8 py-5">Statut</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-50">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-8 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <RefreshCw className="h-8 w-8 text-orange-600 animate-spin" />
                      <span className="text-neutral-400 font-black uppercase tracking-widest text-[10px]">Chargement des factures...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-16 text-center">
                    <div className="flex flex-col items-center gap-3 opacity-40">
                      <FileText className="h-12 w-12 text-neutral-300" />
                      <span className="text-neutral-400 font-black uppercase tracking-widest text-[10px]">
                        {searchQuery ? "Aucun résultat pour cette recherche" : "Aucune facture générée"}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-neutral-50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-neutral-100 rounded-lg text-neutral-500 group-hover:bg-orange-100 group-hover:text-orange-600 transition-colors">
                          <FileText className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-black text-neutral-900 uppercase tracking-tight">{inv.invoiceNumber}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3 text-xs font-black text-neutral-700 uppercase tracking-tight">
                        <Building2 className="h-3 w-3 text-orange-600" />
                        {inv.company?.name}
                      </div>
                    </td>
                    <td className="px-8 py-6 text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                      {format(new Date(inv.issueDate), "dd MMMM yyyy", { locale: fr })}
                    </td>
                    <td className="px-8 py-6 text-sm font-black text-neutral-900">
                      {formatFCFA(inv.amount)}
                    </td>
                    <td className="px-8 py-6">
                      {inv.status === 'PAID' ? (
                        <span className="px-3 py-1.5 text-[9px] font-black bg-emerald-500 text-white rounded-lg uppercase tracking-widest">Payée</span>
                      ) : inv.status === 'OVERDUE' ? (
                        <span className="px-3 py-1.5 text-[9px] font-black bg-rose-500 text-white rounded-lg uppercase tracking-widest">En retard</span>
                      ) : (
                        <span className="px-3 py-1.5 text-[9px] font-black bg-neutral-900 text-white rounded-lg uppercase tracking-widest">En attente</span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => toast.info("Ouverture de la facture " + inv.invoiceNumber)}
                          className="p-2.5 text-neutral-400 hover:text-[#171717] hover:bg-neutral-100 rounded-xl transition-all border border-transparent hover:border-neutral-200"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => toast.success("Téléchargement démarré")}
                          className="p-2.5 text-neutral-400 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all border border-transparent hover:border-orange-100"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

