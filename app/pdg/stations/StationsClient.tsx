"use client";

import { useState, useMemo } from "react";
import {
  Building2,
  MapPin,
  ChevronRight,
  Droplets,
  Search,
  Filter,
  MoreVertical,
  Activity,
  X,
  CheckCircle2,
  BarChart3,
  ArrowRightLeft,
  FileDown,
  Loader2
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";
import { generateComparisonPDF } from "@/lib/pdf";
import { toast } from "sonner";

interface Station {
  id: string;
  name: string;
  location: string | null;
  theoreticalCA: number;
  receivedCA: number;
  gap: number;
  litersSold: number;
  managerName: string;
  stockLevel: number;
  status: string;
  expenses: number;
  margin: number;
  unresolvedAnomalies: number;
}

export default function StationsClient({ stations }: { stations: Station[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const filteredStations = useMemo(() => {
    return stations.filter(s => {
      const matchesSearch =
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.location?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
      const matchesStatus = filterStatus === "ALL" || s.status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [stations, searchTerm, filterStatus]);

  const toggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const selectedStations = stations.filter(s => selectedIds.includes(s.id));

  const handleExportPDF = async () => {
    try {
      setIsExporting(true);
      const url = await generateComparisonPDF({ stations: selectedStations });

      // Simuler le téléchargement
      const link = document.createElement('a');
      link.href = url;
      link.download = `comparaison-stations-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Rapport PDF généré avec succès");
    } catch (error) {
      console.error("PDF Export Error:", error);
      toast.error("Erreur lors de la génération du PDF");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Barre de recherche et filtres */}
      <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white/50 backdrop-blur-md">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Rechercher une station par nom ou ville..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 border-slate-100 bg-white/80 focus:bg-white transition-all rounded-xl"
            />
          </div>
          <div className="flex gap-2">
            <div className="flex bg-slate-100 p-1 rounded-xl">
               <button
                 onClick={() => setFilterStatus("ALL")}
                 className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${filterStatus === "ALL" ? 'bg-white text-brand-black shadow-sm' : 'text-slate-500'}`}
               >
                 Toutes
               </button>
               <button
                 onClick={() => setFilterStatus("ACTIVE")}
                 className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${filterStatus === "ACTIVE" ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'}`}
               >
                 Actives
               </button>
            </div>

            <Button
              variant="outline"
              onClick={() => {
                setIsCompareMode(!isCompareMode);
                if (isCompareMode) setSelectedIds([]);
              }}
              className={`border-slate-200 font-bold rounded-xl flex gap-2 transition-all ${isCompareMode ? 'bg-brand-black text-white border-brand-black' : 'text-slate-600'}`}
            >
              <Activity className="h-4 w-4" />
              {isCompareMode ? "Annuler Comparaison" : "Comparer"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Mode Comparaison flottant */}
      {isCompareMode && selectedIds.length > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-brand-black text-white px-6 py-4 rounded-[2rem] shadow-2xl flex items-center gap-6 animate-in slide-in-from-bottom-8 duration-300">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-brand-orange rounded-full flex items-center justify-center font-black text-sm">
              {selectedIds.length}
            </div>
            <p className="text-xs font-black uppercase tracking-widest">Stations sélectionnées</p>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <button
            onClick={() => setShowCompareModal(true)}
            disabled={selectedIds.length < 2}
            className="bg-white text-brand-black px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-brand-orange hover:text-white transition-all disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-brand-black"
          >
            Lancer la comparaison
          </button>
        </div>
      )}

      {/* Liste des stations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {filteredStations.map((station) => (
          <Card
            key={station.id}
            onClick={() => isCompareMode && toggleSelect(station.id)}
            className={`border-none shadow-sm hover:shadow-md transition-all group overflow-hidden rounded-[2.5rem] cursor-pointer relative ${
              isCompareMode && selectedIds.includes(station.id) ? 'ring-2 ring-brand-orange' : ''
            }`}
          >
            {isCompareMode && (
              <div className={`absolute top-6 right-6 h-6 w-6 rounded-full border-2 flex items-center justify-center z-10 transition-all ${
                selectedIds.includes(station.id) ? 'bg-brand-orange border-brand-orange text-white' : 'bg-white/50 border-slate-200'
              }`}>
                {selectedIds.includes(station.id) && <CheckCircle2 className="h-4 w-4" />}
              </div>
            )}

            <CardContent className="p-0">
              <div className="p-6">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-brand-orange/10 flex items-center justify-center text-brand-orange group-hover:bg-brand-orange group-hover:text-white transition-all duration-300">
                      <Building2 className="h-7 w-7" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-brand-black leading-tight">{station.name}</h3>
                      <div className="flex items-center text-slate-400 text-sm mt-1 font-bold">
                        <MapPin className="h-3 w-3 mr-1" />
                        {station.location}
                      </div>
                    </div>
                  </div>
                  {!isCompareMode && (
                    <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      station.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      {station.status}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-50">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Ventes Totales</p>
                    <p className="text-sm font-black text-brand-black mt-1"><CurrencyAmount amount={station.theoreticalCA} /></p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Gérant</p>
                    <p className="text-sm font-black text-brand-black mt-1">{station.managerName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Volume Vendu</p>
                    <div className="flex items-center gap-1 mt-1 text-sm font-black text-brand-black">
                      <Droplets className="h-3 w-3 text-brand-orange" />
                      {station.litersSold.toLocaleString()} L
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-500 uppercase flex items-center gap-1">
                      <Activity className="h-3 w-3 text-brand-orange" />
                      Niveau des Stocks Moyen
                    </span>
                    <span className={`font-black ${station.stockLevel < 20 ? 'text-rose-500' : 'text-brand-black'}`}>
                      {Math.round(station.stockLevel)}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        station.stockLevel < 20 ? 'bg-rose-500' : 'bg-brand-orange'
                      }`}
                      style={{ width: `${station.stockLevel}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-50/80 p-3 flex justify-between items-center group-hover:bg-brand-orange/5 transition-colors">
                 <button className="text-xs font-bold text-slate-500 hover:text-brand-black transition-colors flex items-center gap-1">
                   <MoreVertical className="h-4 w-4" />
                   Options
                 </button>
                 <Link
                   href={`/pdg/stations/${station.id}`}
                   className="text-xs font-black text-white hover:bg-orange-600 transition-colors flex items-center gap-1 bg-brand-orange px-4 py-2 rounded-xl shadow-sm"
                 >
                   Voir les détails
                   <ChevronRight className="h-3 w-3" />
                 </Link>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredStations.length === 0 && (
          <div className="col-span-full py-20 text-center">
            <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="h-10 w-10 text-slate-200" />
            </div>
            <p className="text-slate-400 font-bold uppercase tracking-widest">Aucune station trouvée</p>
          </div>
        )}
      </div>

      {/* Modal de Comparaison */}
      {showCompareModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-brand-black/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[3rem] w-full max-w-5xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-brand-black rounded-2xl flex items-center justify-center text-brand-orange">
                  <ArrowRightLeft className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-brand-black uppercase tracking-tight">Comparaison des Performances</h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Analyse comparative du réseau</p>
                </div>
              </div>
              <button
                onClick={() => setShowCompareModal(false)}
                className="h-10 w-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-brand-orange transition-colors shadow-sm"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-8">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100">
                    <th className="px-6 py-4">Métrique</th>
                    {selectedStations.map(s => (
                      <th key={s.id} className="px-6 py-4 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-brand-black text-sm">{s.name}</span>
                          <span className="text-[8px] text-slate-400">{s.location}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  <tr className="hover:bg-slate-50/50">
                    <td className="px-6 py-6 font-bold text-slate-600 text-xs uppercase tracking-wider">CA Théorique</td>
                    {selectedStations.map(s => (
                      <td key={s.id} className="px-6 py-6 text-center font-black text-brand-black">
                        <CurrencyAmount amount={s.theoreticalCA} />
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50">
                    <td className="px-6 py-6 font-bold text-slate-600 text-xs uppercase tracking-wider">Volume Vendu</td>
                    {selectedStations.map(s => (
                      <td key={s.id} className="px-6 py-6 text-center font-black text-brand-orange">
                        {s.litersSold.toLocaleString()} L
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50">
                    <td className="px-6 py-6 font-bold text-slate-600 text-xs uppercase tracking-wider">Dépenses</td>
                    {selectedStations.map(s => (
                      <td key={s.id} className="px-6 py-6 text-center font-black text-rose-500">
                        <CurrencyAmount amount={(s as any).expenses || 0} />
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50">
                    <td className="px-6 py-6 font-bold text-slate-600 text-xs uppercase tracking-wider">Marge Brute (Est.)</td>
                    {selectedStations.map(s => (
                      <td key={s.id} className={`px-6 py-6 text-center font-black ${(s as any).margin < 0 ? 'text-rose-500' : 'text-emerald-600'}`}>
                        <CurrencyAmount amount={(s as any).margin || 0} />
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50">
                    <td className="px-6 py-6 font-bold text-slate-600 text-xs uppercase tracking-wider">Niveau Stock Moyen</td>
                    {selectedStations.map(s => (
                      <td key={s.id} className="px-6 py-6 text-center">
                         <div className="flex flex-col items-center gap-2">
                           <span className={`font-black ${s.stockLevel < 20 ? 'text-rose-500' : 'text-emerald-600'}`}>{Math.round(s.stockLevel)}%</span>
                           <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                             <div className={`h-full ${s.stockLevel < 20 ? 'bg-rose-500' : 'bg-brand-orange'}`} style={{ width: `${s.stockLevel}%` }} />
                           </div>
                         </div>
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50">
                    <td className="px-6 py-6 font-bold text-slate-600 text-xs uppercase tracking-wider">Écart de Caisse</td>
                    {selectedStations.map(s => (
                      <td key={s.id} className={`px-6 py-6 text-center font-black ${s.gap < 0 ? 'text-rose-500' : 'text-emerald-600'}`}>
                        <CurrencyAmount amount={s.gap} />
                      </td>
                    ))}
                  </tr>
                  <tr className="hover:bg-slate-50/50">
                    <td className="px-6 py-6 font-bold text-slate-600 text-xs uppercase tracking-wider">Anomalies Actives</td>
                    {selectedStations.map(s => (
                      <td key={s.id} className="px-6 py-6 text-center">
                         <div className="flex flex-col items-center gap-1">
                           <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                             s.unresolvedAnomalies > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
                           }`}>
                             {s.unresolvedAnomalies} Alerte{s.unresolvedAnomalies > 1 ? 's' : ''}
                           </span>
                         </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
               <Button
                 onClick={handleExportPDF}
                 disabled={isExporting}
                 className="px-8 py-6 bg-brand-orange text-white text-xs font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-brand-orange/20 hover:bg-orange-600 transition-all flex gap-2"
               >
                 {isExporting ? (
                   <Loader2 className="h-4 w-4 animate-spin" />
                 ) : (
                   <FileDown className="h-4 w-4" />
                 )}
                 Exporter en PDF
               </Button>
               <button
                 onClick={() => setShowCompareModal(false)}
                 className="px-8 py-4 bg-brand-black text-white text-xs font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-brand-black/20 hover:bg-slate-800 transition-all"
               >
                 Fermer l'analyse
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
