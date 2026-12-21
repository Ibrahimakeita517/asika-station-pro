"use client";

import { useState } from "react";
import { Truck, Calendar, Droplets, ArrowLeft, Download, Filter, Search } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

interface TanksHistoryClientProps {
  deliveries: any[];
}

export default function TanksHistoryClient({ deliveries }: TanksHistoryClientProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [fuelFilter, setFuelFilter] = useState("all");

  const filteredDeliveries = deliveries.filter(d => {
    const matchesSearch = d.deliveryNoteRef?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         d.supplier?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFuel = fuelFilter === "all" || d.tank.fuelType === fuelFilter;
    return matchesSearch && matchesFuel;
  });

  const exportToCSV = () => {
    const headers = ["Date", "Reference", "Produit", "Cuve", "Fournisseur", "Quantite (L)", "Prix Unitaire", "Total"];
    const rows = filteredDeliveries.map(d => [
      new Date(d.receivedAt).toLocaleDateString(),
      d.deliveryNoteRef || "N/A",
      d.tank.fuelType,
      d.tank.name,
      d.supplier.name,
      d.quantityReceived,
      d.unitPrice,
      d.totalAmount
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `livraisons_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/gerant/tanks"
            className="h-10 w-10 flex items-center justify-center bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Historique des Livraisons</h1>
            <p className="text-slate-500 text-sm">Registre complet des approvisionnements en carburant.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportToCSV}
            className="inline-flex items-center px-4 py-2 bg-white text-slate-700 text-sm font-bold rounded-xl border border-slate-200 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
          >
            <Download className="h-4 w-4 mr-2 text-slate-400" />
            Exporter CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher une référence ou fournisseur..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <select
          value={fuelFilter}
          onChange={(e) => setFuelFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-medium focus:outline-none"
        >
          <option value="all">Tous les produits</option>
          <option value="ESSENCE">ESSENCE</option>
          <option value="GASOIL">GASOIL</option>
        </select>
        <div className="h-8 w-px bg-slate-100 hidden md:block"></div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
          {filteredDeliveries.length} résultat(s)
        </p>
      </div>

      {/* Delivery Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date & Réf</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Produit & Cuve</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Fournisseur</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Quantité</th>
              <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Montant Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredDeliveries.map((delivery) => (
              <tr key={delivery.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-5">
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-900 text-sm">
                      {new Date(delivery.receivedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                      REF: {delivery.deliveryNoteRef || 'N/A'}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-5">
                   <div className="flex items-center gap-3">
                      <div className={cn(
                        "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
                        delivery.tank.fuelType === 'ESSENCE' ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'
                      )}>
                        <Droplets className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-700 text-sm">{delivery.tank.fuelType}</p>
                        <p className="text-[10px] text-slate-400 font-bold">{delivery.tank.name}</p>
                      </div>
                   </div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-slate-300" />
                    <span className="text-sm font-medium text-slate-600">{delivery.supplier.name}</span>
                  </div>
                </td>
                <td className="px-6 py-5">
                  <div className="flex flex-col">
                    <span className="font-black text-slate-900 text-sm">{Number(delivery.quantityReceived).toLocaleString()} L</span>
                    <span className="text-[10px] text-slate-400 font-bold"><CurrencyAmount amount={delivery.unitPrice} /> / L</span>
                  </div>
                </td>
                <td className="px-6 py-5 text-right">
                   <span className="font-black text-slate-900 text-base"><CurrencyAmount amount={delivery.totalAmount} /></span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredDeliveries.length === 0 && (
          <div className="p-20 text-center">
            <div className="inline-flex items-center justify-center h-16 w-16 bg-slate-50 rounded-full mb-4">
              <Truck className="h-8 w-8 text-slate-200" />
            </div>
            <p className="text-slate-500 font-medium">Aucun résultat trouvé.</p>
          </div>
        )}
      </div>
    </div>
  );
}
