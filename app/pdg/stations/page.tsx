import {
  Building2,
  MapPin,
  ChevronRight,
  Droplets,
  Users,
  Search,
  Filter,
  MoreVertical,
  Activity
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { getStationsPerformance } from "@/app/actions/pdg";

export const dynamic = "force-dynamic";

export default async function PdgStationsPage() {
  const stationsList = await getStationsPerformance();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-brand-black tracking-tight">Mes Stations</h1>
          <p className="text-slate-500 mt-2 font-medium">Gérez et surveillez la performance de votre réseau.</p>
        </div>
        <div className="flex gap-2">
           <Button className="bg-brand-orange hover:bg-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-900/20">
             + Ajouter une Station
           </Button>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Rechercher une station par nom ou ville..."
              className="pl-10 border-slate-100 bg-slate-50 focus:bg-white transition-all rounded-xl"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="border-slate-200 text-slate-600 font-bold rounded-xl flex gap-2">
              <Filter className="h-4 w-4" />
              Filtres
            </Button>
            <Button variant="outline" className="border-slate-200 text-slate-600 font-bold rounded-xl flex gap-2">
              <Activity className="h-4 w-4" />
              Comparer
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Liste des stations */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {stationsList.map((station) => (
          <Card key={station.id} className="border-none shadow-sm hover:shadow-md transition-all group overflow-hidden rounded-[2.5rem]">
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
                  <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    station.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                  }`}>
                    {station.status}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-50">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Ventes Totales</p>
                    <p className="text-sm font-black text-brand-black mt-1">{parseFloat(station.salesToday).toLocaleString()} F</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Gérant</p>
                    <p className="text-sm font-black text-brand-black mt-1">{station.managerName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Volume Vendu</p>
                    <div className="flex items-center gap-1 mt-1 text-sm font-black text-brand-black">
                      <Droplets className="h-3 w-3 text-brand-orange" />
                      {parseFloat(station.litersToday).toLocaleString()} L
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

      </div>
    </div>
  );
}
