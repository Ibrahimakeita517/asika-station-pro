"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Search,
  Plus,
  MoreHorizontal,
  Filter,
  Download,
  MapPin,
  ChevronRight,
  Activity,
  Droplets,
  Fuel
} from "lucide-react";
import { getStationsList } from "@/app/actions/superadmin";

export default function SuperAdminStationsPage() {
  const [stations, setStations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadStations();
  }, []);

  async function loadStations() {
    try {
      setLoading(true);
      const data = await getStationsList();
      setStations(data);
    } catch (error) {
      console.error("Failed to load stations", error);
    } finally {
      setLoading(false);
    }
  }

  const filteredStations = stations.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.company?.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight">Toutes les Stations</h1>
          <p className="text-neutral-500 font-medium">Vue d'ensemble de toutes les stations déployées sur la plateforme</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-5 py-3 text-xs font-black uppercase tracking-widest text-neutral-600 bg-white border-2 border-neutral-100 rounded-2xl hover:bg-neutral-50 transition-all">
            <Download className="h-4 w-4" />
            Exporter
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-neutral-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Rechercher par nom, ville, entreprise..."
            className="w-full pl-12 pr-4 py-3 text-sm font-medium border-2 border-neutral-50 bg-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-5 py-3 text-xs font-black uppercase tracking-widest text-neutral-600 border-2 border-neutral-100 rounded-2xl hover:bg-neutral-50 transition-all">
            <Filter className="h-4 w-4" />
            Filtres
          </button>
        </div>
      </div>

      {/* Stations Table */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden">
        {loading ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest animate-pulse">Chargement des stations...</div>
        ) : filteredStations.length === 0 ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest">Aucune station trouvée</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-50 text-neutral-400 text-[10px] font-black uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-8 py-5">Station</th>
                  <th className="px-8 py-5">Entreprise</th>
                  <th className="px-8 py-5">Localisation</th>
                  <th className="px-8 py-5 text-center">Pompes</th>
                  <th className="px-8 py-5 text-center">Utilisateurs</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredStations.map((station) => (
                  <tr key={station.id} className="hover:bg-neutral-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-orange-100 flex items-center justify-center text-orange-600 text-lg font-black shadow-sm">
                          <Fuel className="h-6 w-6" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-neutral-900">{station.name}</p>
                          <p className="text-[10px] text-neutral-400 font-bold uppercase mt-0.5">
                            ID: {station.id.substring(0, 8)}...
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                       <div className="flex items-center gap-2">
                         <Building2 className="h-4 w-4 text-neutral-400" />
                         <span className="text-xs font-black text-neutral-700 uppercase tracking-tighter">{station.company?.name}</span>
                       </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-neutral-400" />
                        <span className="text-xs font-medium text-neutral-600">{station.location || "N/A"}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-neutral-100 text-neutral-900 text-[10px] font-black uppercase tracking-widest border border-neutral-200">
                        {station.pumpsCount}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-neutral-100 text-neutral-900 text-[10px] font-black uppercase tracking-widest border border-neutral-200">
                        {station.usersCount}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button className="p-2.5 text-neutral-400 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all border border-transparent hover:border-orange-100">
                          <ChevronRight className="h-5 w-5" />
                        </button>
                        <button className="p-2.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-xl transition-all">
                          <MoreHorizontal className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
