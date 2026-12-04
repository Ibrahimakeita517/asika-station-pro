"use client";

import { useState } from "react";
import { Droplets, AlertTriangle, History, Truck, Calendar, ChevronRight, TrendingUp, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import AddDeliveryButton from "@/components/gerant/AddDeliveryButton";
import Link from "next/link";
import ManualDipModal from "./modals/ManualDipModal";
import RefuelModal from "./modals/RefuelModal";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

interface TanksClientProps {
  stationTanks: any[];
  recentDeliveries: any[];
  stationId: string;
  userId: string;
  allSuppliers: any[];
}

export default function TanksClient({ stationTanks, recentDeliveries, stationId, userId, allSuppliers }: TanksClientProps) {
  const [selectedTankForDip, setSelectedTankForDip] = useState<any>(null);
  const [selectedTankForRefuel, setSelectedTankForRefuel] = useState<any>(null);

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Gestion des Cuves</h1>
          <p className="text-slate-500 text-sm">Niveaux de stock en temps réel et historique des approvisionnements.</p>
        </div>
        <div className="flex gap-3">
           <Link
            href="/gerant/tanks/history"
            className="inline-flex items-center px-4 py-2 bg-white text-slate-700 text-sm font-bold rounded-xl border border-slate-200 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
          >
            <History className="h-4 w-4 mr-2 text-slate-400" />
            Historique complet
          </Link>
          <AddDeliveryButton stationId={stationId} userId={userId} tanks={stationTanks} suppliers={allSuppliers} />
        </div>
      </div>

      {/* Tanks Visual Gauges */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stationTanks.map((tank) => {
          const percentage = (Number(tank.currentStock) / Number(tank.capacity)) * 100;
          const isLow = Number(tank.currentStock) <= Number(tank.alertThreshold);
          const fuelColor = tank.fuelType === "ESSENCE" ? "from-red-500 to-red-600" : "from-orange-500 to-orange-600";
          const bgColor = tank.fuelType === "ESSENCE" ? "bg-red-50" : "bg-orange-50";
          const textColor = tank.fuelType === "ESSENCE" ? "text-red-600" : "text-orange-600";

          return (
            <div key={tank.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-all">
              <div className="p-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn("p-2.5 rounded-2xl", bgColor, textColor)}>
                    <Droplets className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{tank.name}</h3>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{tank.fuelType}</p>
                  </div>
                </div>
                {isLow && (
                  <div className="bg-red-50 text-red-600 px-3 py-1 rounded-full flex items-center gap-1.5 animate-pulse">
                    <AlertTriangle className="h-3 w-3" />
                    <span className="text-[10px] font-black uppercase">Stock Bas</span>
                  </div>
                )}
              </div>

              <div className="px-6 pb-6 space-y-6">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-4xl font-black text-slate-900 tracking-tighter">
                      {Number(tank.currentStock).toLocaleString('fr-FR')}
                      <span className="text-sm font-bold text-slate-400 ml-1.5 uppercase">L</span>
                    </p>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                      Capacité totale: {Number(tank.capacity).toLocaleString('fr-FR')} L
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={cn("text-lg font-black", isLow ? 'text-red-600' : 'text-blue-600')}>
                      {percentage.toFixed(1)}%
                    </p>
                  </div>
                </div>

                {/* Vertical Gauge Simulation */}
                <div className="relative w-full h-4 bg-slate-100 rounded-full overflow-hidden shadow-inner border border-slate-200/50">
                  <div
                    className={cn("absolute top-0 left-0 h-full transition-all duration-1000 ease-out rounded-full bg-gradient-to-r shadow-lg", fuelColor)}
                    style={{ width: `${percentage}%` }}
                  >
                    <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.15)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.15)_50%,rgba(255,255,255,0.15)_75%,transparent_75%,transparent)] bg-[length:1rem_1rem] opacity-20" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50/80 p-3 rounded-2xl border border-slate-100 group hover:bg-white transition-colors">
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider mb-1">Seuil Alerte</p>
                    <p className="text-xs font-bold text-slate-700">{Number(tank.alertThreshold).toLocaleString('fr-FR')} L</p>
                  </div>
                  <div className="bg-slate-50/80 p-3 rounded-2xl border border-slate-100 group hover:bg-white transition-colors">
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-wider mb-1">Dernière Jauge</p>
                    <p className="text-xs font-bold text-slate-700">
                      {tank.lastInventoryDate ? new Date(tank.lastInventoryDate).toLocaleDateString('fr-FR') : '---'}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setSelectedTankForDip(tank)}
                    className="flex-1 py-2.5 bg-white text-slate-700 border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all active:scale-95"
                  >
                    Jauge Manuelle
                  </button>
                  <button
                    onClick={() => setSelectedTankForRefuel(tank)}
                    className="flex-1 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all shadow-md active:scale-95"
                  >
                    Ravitaillement
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Combined Supply Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between px-2">
             <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Truck className="h-5 w-5 text-blue-500" />
                Livraisons Récentes
              </h2>
              <Link
                href="/gerant/tanks/history"
                className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1 rounded-full transition-colors"
              >
                Tout l'historique
              </Link>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="divide-y divide-slate-100">
              {recentDeliveries.map((delivery) => (
                <div key={delivery.id} className="p-5 hover:bg-slate-50/50 transition-colors group cursor-pointer">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={cn(
                        "h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm",
                        delivery.tank.fuelType === 'ESSENCE' ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'
                      )}>
                        <Droplets className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-900 text-base">{Number(delivery.quantityReceived).toLocaleString()} L de {delivery.tank.fuelType}</p>
                          <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-bold uppercase tracking-tight">
                            REF: {delivery.deliveryNoteRef || 'N/A'}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 mt-1.5">
                           <span className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                            <Truck className="h-3.5 w-3.5 text-slate-400" />
                            {delivery.supplier.name}
                          </span>
                          <span className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {new Date(delivery.receivedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:text-right gap-6">
                      <div>
                        <p className="font-black text-slate-900 text-lg"><CurrencyAmount amount={delivery.totalAmount} /></p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider"><CurrencyAmount amount={delivery.unitPrice} /> / L</p>
                      </div>
                      <div className="h-8 w-8 rounded-full border border-slate-200 flex items-center justify-center group-hover:bg-blue-600 group-hover:border-blue-600 group-hover:text-white transition-all">
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {recentDeliveries.length === 0 && (
                <div className="p-16 text-center">
                  <div className="mx-auto h-12 w-12 text-slate-200 mb-4">
                    <Truck className="h-full w-full" />
                  </div>
                  <p className="text-slate-400 font-medium italic text-sm">Aucune livraison enregistrée sur cette station.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Quick Stats Card */}
          <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-xl shadow-slate-200 relative overflow-hidden">
             <TrendingUp className="absolute -right-6 -bottom-6 h-32 w-32 text-slate-800 opacity-50 -rotate-12" />
             <div className="relative z-10">
               <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-4">Volume Total en Cuve</h3>
               <div className="flex items-baseline gap-2 mb-2">
                 <p className="text-4xl font-black tracking-tighter">
                   {stationTanks.reduce((acc, tank) => acc + Number(tank.currentStock), 0).toLocaleString()}
                 </p>
                 <span className="text-sm font-bold text-slate-500 uppercase">Litres</span>
               </div>
               <p className="text-xs text-slate-400 font-medium leading-relaxed">
                 Votre capacité de stockage actuelle est utilisée à {( (stationTanks.reduce((acc, tank) => acc + Number(tank.currentStock), 0) / stationTanks.reduce((acc, tank) => acc + Number(tank.capacity), 0)) * 100 || 0 ).toFixed(1)}%.
               </p>
             </div>
          </div>

          {/* Vendors Quick Links */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <h2 className="font-bold text-slate-800 mb-5 flex items-center gap-2">
              <Truck className="h-5 w-5 text-blue-500" />
              Fournisseurs Actifs
            </h2>
            <div className="space-y-3">
              {allSuppliers.slice(0, 3).map(supplier => (
                <div key={supplier.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                   <div className="flex items-center gap-3">
                     <div className="h-8 w-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[10px] font-bold">
                        {supplier.name.substring(0, 2).toUpperCase()}
                     </div>
                     <span className="text-sm font-bold text-slate-700">{supplier.name}</span>
                   </div>
                   <div className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]"></div>
                </div>
              ))}
              <Link
                href="/gerant/suppliers"
                className="block w-full py-3 mt-2 text-center text-xs font-bold text-blue-600 hover:bg-blue-50 border-2 border-dashed border-blue-100 rounded-2xl transition-all"
              >
                + Gérer Fournisseurs
              </Link>
            </div>
          </div>

          {/* Info Card */}
          <div className="bg-blue-50 rounded-3xl p-5 border border-blue-100">
             <div className="flex gap-4">
                <div className="p-2 bg-blue-100 rounded-xl h-fit">
                  <Info className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                   <h4 className="font-bold text-blue-900 text-sm mb-1">Rappel Jaugeage</h4>
                   <p className="text-xs text-blue-700/80 leading-relaxed">
                     Il est recommandé de faire un jaugeage manuel chaque matin avant l'ouverture pour détecter d'éventuelles fuites ou erreurs d'index.
                   </p>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {selectedTankForDip && (
        <ManualDipModal
          isOpen={!!selectedTankForDip}
          onClose={() => setSelectedTankForDip(null)}
          tank={selectedTankForDip}
        />
      )}
      {selectedTankForRefuel && (
        <RefuelModal
          isOpen={!!selectedTankForRefuel}
          onClose={() => setSelectedTankForRefuel(null)}
          tank={selectedTankForRefuel}
        />
      )}
    </div>
  );
}
