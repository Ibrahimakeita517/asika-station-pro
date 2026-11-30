"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Search,
  Filter,
  MoreVertical,
  Shield,
  UserCircle,
  Building2,
  MapPin,
  Mail,
  MoreHorizontal
} from "lucide-react";
import { getAllPlatformUsers } from "@/app/actions/superadmin";

export default function GlobalUsersPage() {
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    async function loadUsers() {
      try {
        const data = await getAllPlatformUsers();
        setUsersList(data);
      } catch (error) {
        console.error("Failed to load users", error);
      } finally {
        setLoading(false);
      }
    }
    loadUsers();
  }, []);

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "SUPERADMIN": return "bg-[#171717] text-orange-500 border border-orange-500/20";
      case "PDG": return "bg-orange-600 text-white shadow-lg shadow-orange-900/10";
      case "GERANT": return "bg-neutral-800 text-white";
      case "CONTROLEUR": return "bg-neutral-100 text-neutral-900 border border-neutral-200";
      default: return "bg-neutral-400 text-white";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight">Utilisateurs Plateforme</h1>
          <p className="text-neutral-500 font-medium">Gérez tous les comptes utilisateurs à travers les entreprises</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-neutral-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Rechercher par nom, email, entreprise..."
            className="w-full pl-12 pr-4 py-3 text-sm font-medium border-2 border-neutral-50 bg-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <select className="px-6 py-3 text-xs font-black uppercase tracking-widest text-neutral-600 border-2 border-neutral-100 bg-white rounded-2xl focus:outline-none focus:border-orange-500 transition-all">
            <option value="all">Tous les rôles</option>
            <option value="PDG">PDG</option>
            <option value="GERANT">Gérants</option>
            <option value="POMPISTE">Pompistes</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-neutral-50 text-neutral-400 text-[10px] font-black uppercase tracking-[0.2em]">
              <tr>
                <th className="px-8 py-5">Utilisateur</th>
                <th className="px-8 py-5">Entreprise / Station</th>
                <th className="px-8 py-5 text-center">Rôle</th>
                <th className="px-8 py-5">Créé le</th>
                <th className="px-8 py-5 text-center">Statut</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center text-neutral-400 font-black uppercase tracking-widest animate-pulse">Chargement...</td>
                </tr>
              ) : usersList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center text-neutral-400 font-black uppercase tracking-widest">Aucun utilisateur trouvé</td>
                </tr>
              ) : (
                usersList.filter(u =>
                  u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  u.company?.name.toLowerCase().includes(searchTerm.toLowerCase())
                ).map((user) => (
                  <tr key={user.id} className="hover:bg-neutral-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-400 group-hover:bg-orange-600 group-hover:text-white transition-all shadow-inner">
                          <UserCircle className="h-6 w-6" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-neutral-900">{user.name}</p>
                          <p className="text-[10px] text-neutral-400 font-bold uppercase flex items-center gap-1.5 mt-0.5">
                            <Mail className="h-3 w-3 text-orange-600" /> {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="space-y-1.5">
                        <p className="text-xs font-black text-neutral-800 flex items-center gap-2 uppercase tracking-tighter">
                          <Building2 className="h-3.5 w-3.5 text-orange-600" /> {user.company?.name || "N/A"}
                        </p>
                        <p className="text-[10px] text-neutral-400 font-black uppercase flex items-center gap-2 tracking-widest">
                          <MapPin className="h-3.5 w-3.5 text-neutral-400" /> {user.station?.name || "Toutes les stations"}
                        </p>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-[0.1em] ${getRoleBadge(user.role)}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-[10px] font-bold text-neutral-500 uppercase">
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border ${
                        user.status === 'ACTIVE' ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-neutral-50 text-neutral-600 border-neutral-100'
                      }`}>
                        {user.status === 'ACTIVE' ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button className="p-2.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-xl transition-all">
                        <MoreHorizontal className="h-5 w-5" />
                      </button>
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
