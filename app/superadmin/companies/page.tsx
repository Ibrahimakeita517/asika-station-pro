"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Search,
  Plus,
  MoreHorizontal,
  Filter,
  Download,
  Mail,
  Phone,
  Calendar,
  ChevronRight,
  ShieldAlert,
  CheckCircle2,
  Clock
} from "lucide-react";
import { getCompaniesList, updateCompanyStatus } from "@/app/actions/superadmin";
import { CompanyModal } from "@/components/superadmin/CompanyModal";
import { OnboardingWizard } from "@/components/superadmin/OnboardingWizard";

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  useEffect(() => {
    loadCompanies();
  }, []);

  async function loadCompanies() {
    try {
      setLoading(true);
      const data = await getCompaniesList();
      setCompanies(data);
    } catch (error) {
      console.error("Failed to load companies", error);
    } finally {
      setLoading(false);
    }
  }

  const handleStatusChange = async (id: string, newStatus: string) => {
    if (confirm(`Changer le statut en ${newStatus} ?`)) {
      try {
        await updateCompanyStatus(id, newStatus);
        loadCompanies();
      } catch (error) {
        alert("Erreur lors du changement de statut");
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE": return "bg-emerald-50 text-emerald-600 border-emerald-100";
      case "TRIAL": return "bg-orange-50 text-orange-600 border-orange-100";
      case "SUSPENDED": return "bg-rose-50 text-rose-600 border-rose-100";
      case "EXPIRED": return "bg-amber-50 text-amber-600 border-amber-100";
      default: return "bg-neutral-50 text-neutral-600 border-neutral-100";
    }
  };

  const filteredCompanies = companies.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight">Gestion des Entreprises</h1>
          <p className="text-neutral-500 font-medium">Consultez et gérez les entreprises clientes de STATION PRO</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsOnboardingOpen(true)}
            className="flex items-center gap-2 px-5 py-3 text-xs font-black uppercase tracking-widest text-neutral-600 bg-white border-2 border-neutral-100 rounded-2xl hover:bg-neutral-50 transition-all"
          >
            <Plus className="h-4 w-4" />
            Onboarding Complet
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 text-xs font-black uppercase tracking-widest text-white bg-orange-600 rounded-2xl hover:bg-orange-700 transition-all shadow-xl shadow-orange-900/20"
          >
            <Building2 className="h-4 w-4" />
            Simple Entreprise
          </button>
        </div>
      </div>

      <CompanyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadCompanies}
      />

      <OnboardingWizard
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        onSuccess={loadCompanies}
      />

      {/* Filters & Search */}
      <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-neutral-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Rechercher par nom, email, NIF..."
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
          <select className="px-5 py-3 text-xs font-black uppercase tracking-widest text-neutral-600 border-2 border-neutral-100 bg-white rounded-2xl focus:outline-none focus:border-orange-500 transition-all">
            <option value="all">Tous les statuts</option>
            <option value="active">Actives</option>
            <option value="trial">Période d'essai</option>
            <option value="suspended">Suspendues</option>
          </select>
        </div>
      </div>

      {/* Companies Table */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden">
        {loading ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest animate-pulse">Chargement des entreprises...</div>
        ) : filteredCompanies.length === 0 ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest">Aucune entreprise trouvée</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-50 text-neutral-400 text-[10px] font-black uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-8 py-5">Entreprise</th>
                  <th className="px-8 py-5">Contact</th>
                  <th className="px-8 py-5 text-center">Stations</th>
                  <th className="px-8 py-5">Abonnement</th>
                  <th className="px-8 py-5 text-center">Statut</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredCompanies.map((company) => (
                  <tr key={company.id} className="hover:bg-neutral-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-[#171717] flex items-center justify-center text-white text-lg font-black shadow-lg">
                          {company.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-black text-neutral-900">{company.name}</p>
                          <p className="text-[10px] text-neutral-400 font-bold uppercase flex items-center gap-1.5 mt-0.5">
                            <Calendar className="h-3 w-3" /> Inscrit le {new Date(company.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-neutral-700 flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 text-orange-600" /> {company.email || "N/A"}
                        </p>
                        <p className="text-[10px] font-black text-neutral-400 flex items-center gap-2 uppercase">
                          <Phone className="h-3.5 w-3.5 text-neutral-400" /> {company.phone || "N/A"}
                        </p>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-neutral-100 text-neutral-900 text-[10px] font-black uppercase tracking-widest border border-neutral-200">
                        {company.stationsCount}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      {company.currentSubscription ? (
                        <div>
                          <p className="text-sm font-black text-neutral-900 uppercase tracking-tighter">{company.currentSubscription.plan.name}</p>
                          <p className="text-[10px] text-neutral-400 font-bold uppercase mt-0.5">Exp : {new Date(company.currentSubscription.endDate).toLocaleDateString()}</p>
                        </div>
                      ) : (
                        <span className="text-[10px] text-neutral-400 font-black uppercase italic tracking-widest">Aucun plan</span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border ${getStatusColor(company.status)}`}>
                        {company.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {company.status === "ACTIVE" ? (
                          <button
                            onClick={() => handleStatusChange(company.id, "SUSPENDED")}
                            className="px-4 py-2 text-[9px] font-black text-rose-600 bg-rose-50 border border-rose-100 rounded-xl hover:bg-rose-100 uppercase tracking-widest transition-all"
                          >
                            Suspendre
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(company.id, "ACTIVE")}
                            className="px-4 py-2 text-[9px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl hover:bg-emerald-100 uppercase tracking-widest transition-all"
                          >
                            Activer
                          </button>
                        )}
                        <button className="p-2.5 text-neutral-400 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all border border-transparent hover:border-orange-100">
                          <ChevronRight className="h-5 w-5" />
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
