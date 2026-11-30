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
  CreditCard
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
    } finally {
      setLoading(false);
    }
  }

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
              placeholder="N° facture ou entreprise..."
              className="pl-11 pr-4 py-3 text-sm border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500 w-64 bg-white font-medium"
            />
          </div>
          <button className="flex items-center gap-2 px-6 py-3 bg-[#171717] text-white rounded-xl text-[10px] font-black hover:bg-black transition-all uppercase tracking-widest shadow-lg shadow-neutral-900/20">
            <Download className="h-4 w-4" />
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
                <tr><td colSpan={6} className="px-8 py-16 text-center text-neutral-400 font-black uppercase tracking-widest text-xs">Chargement...</td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={6} className="px-8 py-16 text-center text-neutral-400 font-black uppercase tracking-widest text-xs">Aucune facture générée</td></tr>
              ) : (
                invoices.map((inv) => (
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
                      {format(new Date(inv.issueDate), "dd/MM/yyyy")}
                    </td>
                    <td className="px-8 py-6 text-sm font-black text-neutral-900">
                      {Number(inv.amount).toLocaleString()} <span className="text-[10px] text-neutral-400 ml-0.5">FCFA</span>
                    </td>
                    <td className="px-8 py-6">
                      {inv.status === 'PAID' ? (
                        <span className="px-3 py-1.5 text-[10px] font-black bg-orange-600 text-white rounded-xl uppercase tracking-widest">Payée</span>
                      ) : (
                        <span className="px-3 py-1.5 text-[10px] font-black bg-neutral-100 text-neutral-400 border border-neutral-200 rounded-xl uppercase tracking-widest">En attente</span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button className="p-2.5 text-neutral-400 hover:text-[#171717] hover:bg-neutral-100 rounded-xl transition-all border border-transparent hover:border-neutral-200">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button className="p-2.5 text-neutral-400 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all border border-transparent hover:border-orange-100">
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
