"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Search,
  MoreHorizontal,
  Filter,
  Download,
  Mail,
  Phone,
  Calendar,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Loader2,
  X,
  UserRound,
} from "lucide-react";
import {
  getActiveSubscriptionPlans,
  getCompaniesList,
  manageCompanySubscription,
  updateCompanyStatus,
} from "@/app/actions/superadmin";
import CompanyAccessModal from "@/components/superadmin/CompanyAccessModal";

export default function CompaniesPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [managingCompany, setManagingCompany] = useState<any | null>(null);
  const [subscriptionPlans, setSubscriptionPlans] = useState<any[]>([]);
  const [subscriptionPlanId, setSubscriptionPlanId] = useState("");
  const [subscriptionExpiresOn, setSubscriptionExpiresOn] = useState("");
  const [billingIntervalMonths, setBillingIntervalMonths] = useState("1");
  const [savingSubscription, setSavingSubscription] = useState(false);
  const [accessCompany, setAccessCompany] = useState<any | null>(null);

  useEffect(() => {
    loadCompanies();
  }, []);

  async function loadCompanies() {
    try {
      setLoading(true);
      const res = await getCompaniesList();
      if (res.success) {
        setCompanies(res.data || []);
      } else {
        console.error("Server error:", res.error);
        setCompanies([]);
      }
    } catch (error) {
      console.error("Failed to load companies", error);
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  }

  const handleStatusChange = async (
    id: string,
    newStatus: "TRIAL" | "ACTIVE" | "SUSPENDED" | "EXPIRED" | "ARCHIVED",
  ) => {
    if (confirm(`Changer le statut en ${newStatus} ?`)) {
      try {
        await updateCompanyStatus(id, newStatus);
        loadCompanies();
      } catch (error) {
        alert("Erreur lors du changement de statut");
      }
    }
  };

  const openSubscriptionManagement = async (company: any) => {
    try {
      const activePlans = await getActiveSubscriptionPlans();
      if (activePlans.length === 0) {
        alert("Aucune formule active n'est disponible.");
        return;
      }

      const currentPlan = activePlans.find((plan) =>
        plan.id === company.currentSubscription?.planId
      ) ?? activePlans[0];
      const currentEndDate = company.currentSubscription?.endDate
        ? new Date(company.currentSubscription.endDate)
        : null;
      const suggestedEndDate = currentEndDate && currentEndDate.getTime() > Date.now()
        ? currentEndDate
        : new Date(Date.now() + currentPlan.durationDays * 24 * 60 * 60 * 1000);

      setSubscriptionPlans(activePlans);
      setSubscriptionPlanId(currentPlan.id);
      setSubscriptionExpiresOn(suggestedEndDate.toISOString().slice(0, 10));
      setBillingIntervalMonths(
        [1, 5, 12].includes(company.currentSubscription?.billingIntervalMonths)
          ? String(company.currentSubscription.billingIntervalMonths)
          : "1",
      );
      setManagingCompany(company);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Impossible de charger les formules.");
    }
  };

  const handleSubscriptionSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!managingCompany) return;

    setSavingSubscription(true);
    try {
      await manageCompanySubscription({
        companyId: managingCompany.id,
        planId: subscriptionPlanId,
        expiresOn: subscriptionExpiresOn,
        billingIntervalMonths: Number(billingIntervalMonths),
      });
      setManagingCompany(null);
      await loadCompanies();
      alert("L'abonnement de l'entreprise a été mis à jour.");
    } catch (error) {
      alert(error instanceof Error ? error.message : "Impossible de mettre à jour l'abonnement.");
    } finally {
      setSavingSubscription(false);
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
          <Link
            href="/superadmin/companies/new"
            className="flex items-center gap-2 px-6 py-3 text-xs font-black uppercase tracking-widest text-white bg-orange-600 rounded-2xl hover:bg-orange-700 transition-all shadow-xl shadow-orange-900/20"
          >
            <Building2 className="h-4 w-4" />
            Nouvelle entreprise
          </Link>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-neutral-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Rechercher par nom, email, NIF..."
            className="w-full pl-12 pr-4 py-3 text-sm font-medium border-2 border-neutral-50 bg-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all text-neutral-900"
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
                  <tr
                    key={company.id}
                    onClick={() => router.push(`/superadmin/companies/${company.id}`)}
                    className="hover:bg-neutral-50/50 transition-colors group cursor-pointer"
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-[#171717] flex items-center justify-center text-white text-lg font-black shadow-lg group-hover:bg-orange-600 transition-colors">
                          {company.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-black text-neutral-900 group-hover:text-orange-600 transition-colors">{company.name}</p>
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
                          <p className="text-[10px] text-neutral-400 font-bold uppercase mt-0.5">
                            {company.currentSubscription.billingIntervalMonths} mois · Exp : {new Date(company.currentSubscription.endDate).toLocaleDateString()}
                          </p>
                        </div>
                      ) : (
                        <span className="text-[10px] text-neutral-400 font-black uppercase italic tracking-widest">Aucun plan</span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border ${getStatusColor(company.status)}`}>
                        {company.status}
                        {company.status !== company.dbStatus && (
                          <span className="ml-1 text-[8px] opacity-70">({company.dbStatus})</span>
                        )}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        {company.status === "ACTIVE" ? (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleStatusChange(company.id, "SUSPENDED"); }}
                            className="px-4 py-2 text-[9px] font-black text-rose-600 bg-rose-50 border border-rose-100 rounded-xl hover:bg-rose-100 uppercase tracking-widest transition-all"
                          >
                            Suspendre
                          </button>
                        ) : company.status === "SUSPENDED" ? (
                          <button
                            onClick={(e) => { e.stopPropagation(); handleStatusChange(company.id, "ACTIVE"); }}
                            className="px-4 py-2 text-[9px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 rounded-xl hover:bg-emerald-100 uppercase tracking-widest transition-all"
                          >
                            Activer
                          </button>
                        ) : null}
                        {new Set(["TRIAL", "ACTIVE", "EXPIRED"]).has(company.status) && (
                          <button
                            onClick={(e) => { e.stopPropagation(); void openSubscriptionManagement(company); }}
                            className="px-4 py-2 text-[9px] font-black text-orange-700 bg-orange-50 border border-orange-100 rounded-xl hover:bg-orange-100 uppercase tracking-widest transition-all"
                          >
                            {company.status === "TRIAL"
                              ? "Arrêter l'essai"
                              : "Renouveler / changer"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setAccessCompany(company); }}
                          className="flex items-center gap-2 rounded-xl border border-orange-100 bg-orange-50 px-3 py-2.5 text-[9px] font-black uppercase tracking-widest text-orange-700 transition-all hover:bg-orange-100"
                        >
                          <UserRound className="h-4 w-4" />
                          Gérer accès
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

      {managingCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="company-subscription-title"
            className="w-full max-w-xl rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-5">
              <div>
                <h2 id="company-subscription-title" className="text-lg font-black text-neutral-900">
                  {managingCompany.status === "TRIAL"
                    ? "Arrêter l'essai et activer un abonnement"
                    : "Renouveler ou changer la formule"}
                </h2>
                <p className="mt-1 text-xs font-medium text-neutral-500">{managingCompany.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setManagingCompany(null)}
                disabled={savingSubscription}
                aria-label="Fermer"
                className="rounded-xl p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubscriptionSubmit} className="space-y-5 p-6">
              <div>
                <label htmlFor="company-subscription-plan" className="mb-1.5 block text-sm font-bold text-neutral-700">
                  Formule
                </label>
                <select
                  id="company-subscription-plan"
                  value={subscriptionPlanId}
                  onChange={(event) => setSubscriptionPlanId(event.target.value)}
                  required
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                >
                  {subscriptionPlans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} · {Number(plan.price).toLocaleString("fr-FR")} FCFA
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="company-subscription-expiry" className="mb-1.5 block text-sm font-bold text-neutral-700">
                    Date d'expiration
                  </label>
                  <input
                    id="company-subscription-expiry"
                    type="date"
                    value={subscriptionExpiresOn}
                    onChange={(event) => setSubscriptionExpiresOn(event.target.value)}
                    required
                    className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="company-subscription-interval" className="mb-1.5 block text-sm font-bold text-neutral-700">
                    Durée de facturation
                  </label>
                  <select
                    id="company-subscription-interval"
                    value={billingIntervalMonths}
                    onChange={(event) => setBillingIntervalMonths(event.target.value)}
                    className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  >
                    <option value="1">1 mois</option>
                    <option value="5">5 mois</option>
                    <option value="12">12 mois</option>
                  </select>
                </div>
              </div>

              <p className="rounded-xl bg-amber-50 p-4 text-xs font-medium text-amber-800">
                Cette opération prend effet immédiatement. L'ancien abonnement et ses paiements restent dans l'historique.
              </p>

              <div className="flex justify-end gap-3 border-t border-neutral-100 pt-5">
                <button
                  type="button"
                  onClick={() => setManagingCompany(null)}
                  disabled={savingSubscription}
                  className="rounded-xl border border-neutral-200 px-5 py-3 text-sm font-bold text-neutral-600 hover:bg-neutral-50 disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingSubscription || subscriptionPlans.length === 0}
                  className="flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  {savingSubscription && <Loader2 className="h-4 w-4 animate-spin" />}
                  Enregistrer l'abonnement
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {accessCompany && (
        <CompanyAccessModal
          company={{ id: accessCompany.id, name: accessCompany.name }}
          onClose={() => {
            setAccessCompany(null);
            void loadCompanies();
          }}
        />
      )}
    </div>
  );
}
