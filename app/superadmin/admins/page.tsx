"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Search,
  Plus,
  MoreHorizontal,
  Mail,
  User,
  Shield,
  Trash2,
  Lock,
  ChevronRight,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { getAllPlatformUsers } from "@/app/actions/superadmin";

export default function AdminsPage() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    loadAdmins();
  }, []);

  async function loadAdmins() {
    try {
      setLoading(true);
      const allUsers = await getAllPlatformUsers();
      // Filtrer pour ne garder que les administrateurs de la plateforme
      const platformAdmins = allUsers.filter((u: any) => u.role === "ADMIN");
      setAdmins(platformAdmins);
    } catch (error) {
      console.error("Failed to load admins", error);
    } finally {
      setLoading(false);
    }
  }

  const filteredAdmins = admins.filter(a =>
    a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">ADMINISTRATEURS SYSTÈME</h1>
          <p className="text-neutral-500 font-medium mt-1">Gérez les accès et privilèges des administrateurs STATION PRO</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-4 bg-orange-600 text-white text-xs font-black rounded-2xl hover:bg-orange-700 transition-all uppercase tracking-widest shadow-xl shadow-orange-900/20">
          <Plus className="h-4 w-4" />
          Ajouter un Admin
        </button>
      </div>

      {/* Search & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-white p-5 rounded-[2rem] shadow-sm border border-neutral-100">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Rechercher par nom ou email..."
              className="w-full pl-12 pr-4 py-3 text-sm font-medium border-2 border-neutral-50 bg-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="bg-[#171717] p-5 rounded-[2rem] shadow-lg flex items-center justify-between px-8 text-white">
          <div>
            <p className="text-[10px] font-black text-neutral-500 uppercase tracking-widest">Total Admins</p>
            <p className="text-2xl font-black text-white">{admins.length}</p>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-white/5 flex items-center justify-center text-orange-500">
            <ShieldCheck className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Admins Table */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden">
        {loading ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest animate-pulse">Chargement des administrateurs...</div>
        ) : filteredAdmins.length === 0 ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest">Aucun administrateur trouvé</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-50 text-neutral-400 text-[10px] font-black uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-8 py-5">Administrateur</th>
                  <th className="px-8 py-5">Contact</th>
                  <th className="px-8 py-5">Privilèges</th>
                  <th className="px-8 py-5 text-center">Statut</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredAdmins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-neutral-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center text-lg font-black shadow-sm">
                          <User className="h-6 w-6" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-neutral-900">{admin.name}</p>
                          <p className="text-[10px] text-neutral-400 font-bold uppercase mt-0.5">ID: {admin.id.substring(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2 text-xs font-bold text-neutral-700">
                        <Mail className="h-3.5 w-3.5 text-orange-600" /> {admin.email}
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-lg bg-[#171717] text-white text-[9px] font-black uppercase tracking-widest">Full Access</span>
                        <Shield className="h-3 w-3 text-orange-500" />
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <div className="flex justify-center">
                         {admin.status === 'ACTIVE' ? (
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-widest border border-emerald-100">
                            <CheckCircle2 className="h-3 w-3" /> Actif
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-[9px] font-black uppercase tracking-widest border border-rose-100">
                            <XCircle className="h-3 w-3" /> Inactif
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button title="Changer mot de passe" className="p-2.5 text-neutral-400 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all border border-transparent hover:border-orange-100">
                          <Lock className="h-4 w-4" />
                        </button>
                        <button title="Désactiver/Supprimer" className="p-2.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all border border-transparent hover:border-rose-100">
                          <Trash2 className="h-4 w-4" />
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
