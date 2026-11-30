"use client";

import { useState } from "react";
import { Users, UserPlus, Search, Shield, ShieldAlert, MoreVertical, Ban, CheckCircle } from "lucide-react";
import AddPompisteModal from "@/components/gerant/AddPompisteModal";
import { toggleUserStatus } from "@/app/actions/users";

interface Pompiste {
  id: string;
  name: string;
  email: string;
  status: string;
  createdAt: Date;
}

interface PompistesClientProps {
  initialPompistes: Pompiste[];
  stationId: string;
  companyId: string;
}

export default function PompistesClient({ initialPompistes, stationId, companyId }: PompistesClientProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const filteredPompistes = initialPompistes.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    await toggleUserStatus(id, currentStatus);
    setActiveMenu(null);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Gestion des Pompistes</h1>
          <p className="text-slate-500 text-sm">Gérez les comptes et les accès de votre personnel de piste.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-all shadow-md shadow-blue-500/20 active:scale-95"
        >
          <UserPlus className="h-4 w-4 mr-2" />
          Nouveau Pompiste
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Pompistes</p>
              <h3 className="text-3xl font-black text-slate-900 mt-1">{initialPompistes.length}</h3>
            </div>
            <div className="bg-blue-50 p-3 rounded-xl text-blue-600">
              <Users className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Actifs</p>
              <h3 className="text-3xl font-black text-green-600 mt-1">
                {initialPompistes.filter(p => p.status === "ACTIVE").length}
              </h3>
            </div>
            <div className="bg-green-50 p-3 rounded-xl text-green-600">
              <Shield className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Inactifs</p>
              <h3 className="text-3xl font-black text-red-600 mt-1">
                {initialPompistes.filter(p => p.status !== "ACTIVE").length}
              </h3>
            </div>
            <div className="bg-red-50 p-3 rounded-xl text-red-600">
              <ShieldAlert className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center gap-4 bg-slate-50/50">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher par nom ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/80 text-slate-600 text-[10px] font-black uppercase tracking-widest border-b border-slate-200">
                <th className="px-6 py-4">Pompiste</th>
                <th className="px-6 py-4">Email / Identifiant</th>
                <th className="px-6 py-4">Inscrit le</th>
                <th className="px-6 py-4 text-center">Statut</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPompistes.map((pompiste) => (
                <tr key={pompiste.id} className="group hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-700 font-bold border border-slate-200 shadow-sm group-hover:scale-110 transition-transform overflow-hidden">
                        {(pompiste as any).photoUrl ? (
                          <img src={(pompiste as any).photoUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          pompiste.name.charAt(0)
                        )}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900">{pompiste.name}</span>
                        {(pompiste as any).phone && (
                          <span className="text-[10px] text-slate-500 font-medium">{(pompiste as any).phone}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 text-sm font-medium">
                    {pompiste.email}
                  </td>
                  <td className="px-6 py-4 text-slate-600 text-sm">
                    {new Date(pompiste.createdAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                      pompiste.status === "ACTIVE"
                        ? "bg-green-100 text-green-700 border border-green-200"
                        : "bg-red-100 text-red-700 border border-red-200"
                    }`}>
                      {pompiste.status === "ACTIVE" ? "Actif" : "Inactif"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right relative">
                    <button
                      onClick={() => setActiveMenu(activeMenu === pompiste.id ? null : pompiste.id)}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                    >
                      <MoreVertical className="h-5 w-5" />
                    </button>

                    {activeMenu === pompiste.id && (
                      <div className="absolute right-6 top-12 w-48 bg-white rounded-xl shadow-xl border border-slate-200 z-10 py-1 animate-in fade-in slide-in-from-top-2 duration-200">
                        <button
                          onClick={() => handleToggleStatus(pompiste.id, pompiste.status)}
                          className={`w-full text-left px-4 py-2.5 text-sm font-semibold flex items-center gap-2 ${
                            pompiste.status === "ACTIVE" ? "text-red-600 hover:bg-red-50" : "text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {pompiste.status === "ACTIVE" ? (
                            <><Ban className="h-4 w-4" /> Désactiver</>
                          ) : (
                            <><CheckCircle className="h-4 w-4" /> Activer</>
                          )}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {filteredPompistes.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="bg-slate-50 p-4 rounded-full">
                        <Users className="h-8 w-8 text-slate-300" />
                      </div>
                      <p className="text-slate-500 font-medium italic">Aucun pompiste trouvé.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddPompisteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        stationId={stationId}
        companyId={companyId}
      />
    </div>
  );
}
