"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  Mail,
  Phone,
  ArrowLeft,
  Clock,
  ShieldCheck,
  CreditCard,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  Plus,
  RefreshCcw,
  History
} from "lucide-react";
import {
  getCompanyById,
  getActiveSubscriptionPlans,
  manageCompanySubscription,
  setCompanyTrial,
  getCompanyPaymentHistory
} from "@/app/actions/superadmin";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line
} from "recharts";

export default function CompanyDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [company, setCompany] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<any[]>([]);
  const [paymentData, setPaymentData] = useState<{payments: any[], chartData: any[]}>({ payments: [], chartData: [] });

  // State for Trial Modal
  const [showTrialModal, setShowTrialModal] = useState(false);
  const [trialDays, setTrialDays] = useState(14);

  // State for Subscription Management
  const [showSubModal, setShowSubModal] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [billingInterval, setBillingInterval] = useState("1");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      setLoading(true);
      const [companyData, plansData, historyData] = await Promise.all([
        getCompanyById(id),
        getActiveSubscriptionPlans(),
        getCompanyPaymentHistory(id)
      ]);
      setCompany(companyData);
      setPlans(plansData);
      setPaymentData(historyData);

      if (companyData.currentSubscription) {
        setSelectedPlanId(companyData.currentSubscription.planId);
        setExpiryDate(new Date(companyData.currentSubscription.endDate).toISOString().split('T')[0]);
        setBillingInterval(String(companyData.currentSubscription.billingIntervalMonths || "1"));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  const handleTrialActivation = async () => {
    setProcessing(true);
    try {
      await setCompanyTrial(id, trialDays);
      await loadData();
      setShowTrialModal(false);
    } catch (error) {
      alert("Erreur activation essai");
    } finally {
      setProcessing(false);
    }
  };

  const handleSubscriptionUpdate = async () => {
    setProcessing(true);
    try {
      const result = await manageCompanySubscription({
        companyId: id,
        planId: selectedPlanId,
        expiresOn: expiryDate,
        billingIntervalMonths: Number(billingInterval)
      });

      if (result.success) {
        await loadData();
        setShowSubModal(false);
        alert("Abonnement mis à jour avec succès.");
      }
    } catch (error: any) {
      alert(error.message || "Erreur lors de la mise à jour de l'abonnement");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
      </div>
    );
  }

  if (!company) return <div>Entreprise non trouvée</div>;

  const daysLeft = company.currentSubscription
    ? Math.ceil((new Date(company.currentSubscription.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/superadmin/companies" className="p-3 bg-white rounded-2xl border border-neutral-100 shadow-sm hover:bg-neutral-50 transition-all">
            <ArrowLeft className="h-5 w-5 text-neutral-600" />
          </Link>
          <div>
            <h1 className="text-3xl font-black text-neutral-900 tracking-tight">{company.name}</h1>
            <p className="text-neutral-500 font-medium">Détails et gestion de l'abonnement</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
            <button
              onClick={() => setShowTrialModal(true)}
              className="px-6 py-3 bg-orange-50 text-orange-600 border border-orange-100 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-orange-100 transition-all"
            >
              Activer un essai (Gratuit)
            </button>
            <button
              onClick={() => setShowSubModal(true)}
              className="px-6 py-3 bg-[#171717] text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-900/10"
            >
              Réabonner / Modifier
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-8">
          {/* Status Card */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-neutral-100 flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="h-20 w-20 rounded-3xl bg-neutral-50 border border-neutral-100 flex items-center justify-center text-3xl font-black text-neutral-900">
                {company.name.charAt(0)}
              </div>
              <div>
                <p className="text-[10px] text-neutral-400 font-black uppercase tracking-[0.2em] mb-1">Statut Actuel</p>
                <div className="flex items-center gap-3">
                  <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest ${
                    company.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600' :
                    company.status === 'TRIAL' ? 'bg-orange-50 text-orange-600' : 'bg-rose-50 text-rose-600'
                  }`}>
                    {company.status}
                  </span>
                  {company.status !== 'ACTIVE' && (
                    <span className="text-xs font-bold text-rose-500 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> Accès limité ou bloqué
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[10px] text-neutral-400 font-black uppercase tracking-[0.2em] mb-1">Jours Restants</p>
              <p className={`text-4xl font-black ${daysLeft <= 3 ? 'text-rose-600' : 'text-neutral-900'}`}>
                {daysLeft > 0 ? daysLeft : 0}
              </p>
            </div>
          </div>

          {/* Contact Details */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-neutral-100">
            <h3 className="text-sm font-black text-neutral-900 uppercase tracking-widest mb-6 border-b border-neutral-50 pb-4">Informations de contact</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-neutral-400 font-black uppercase">Email</p>
                    <p className="text-sm font-bold text-neutral-900">{company.email || 'Non renseigné'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-neutral-400 font-black uppercase">Téléphone</p>
                    <p className="text-sm font-bold text-neutral-900">{company.phone || 'Non renseigné'}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-neutral-400 font-black uppercase">Inscrit le</p>
                    <p className="text-sm font-bold text-neutral-900">{new Date(company.createdAt).toLocaleDateString('fr-FR', { dateStyle: 'long' })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-neutral-400 font-black uppercase">NIF</p>
                    <p className="text-sm font-bold text-neutral-900">{company.nif || 'Non renseigné'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-8">
          <div className="bg-[#171717] p-8 rounded-[2.5rem] text-white shadow-xl shadow-neutral-900/20">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 mb-6">Abonnement Actif</h3>
            {company.currentSubscription ? (
              <div className="space-y-6">
                <div>
                  <p className="text-2xl font-black text-white">{company.currentSubscription.plan.name}</p>
                  <p className="text-orange-400 text-xs font-bold mt-1">
                    {parseFloat(company.currentSubscription.plan.price).toLocaleString()} FCFA / {company.currentSubscription.plan.durationDays} jours
                  </p>
                </div>
                <div className="pt-6 border-t border-white/10 space-y-3">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-neutral-400">Expire le</span>
                    <span>{new Date(company.currentSubscription.endDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-neutral-400">Intervalle</span>
                    <span>{company.currentSubscription.billingIntervalMonths} mois</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-4 text-neutral-500 text-xs font-bold italic">Aucun abonnement actif</div>
            )}
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-neutral-100">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 mb-6">Statistiques</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
                <p className="text-2xl font-black text-neutral-900">{company.stations.length}</p>
                <p className="text-[10px] text-neutral-400 font-black uppercase">Stations</p>
              </div>
              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
                <p className="text-2xl font-black text-neutral-900">{company.users.length}</p>
                <p className="text-[10px] text-neutral-400 font-black uppercase">Utilisateurs</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment History & Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-neutral-100">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-sm font-black text-neutral-900 uppercase tracking-widest">Évolution des Paiements</h3>
            <History className="h-5 w-5 text-neutral-400" />
          </div>

          <div className="h-[300px] w-full">
            {paymentData.chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={paymentData.chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f5" />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{fontSize: 10, fontWeight: 700, fill: '#A3A3A3'}}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{fontSize: 10, fontWeight: 700, fill: '#A3A3A3'}}
                    tickFormatter={(value) => `${value/1000}k`}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    cursor={{fill: '#f8fafc'}}
                  />
                  <Bar dataKey="amount" fill="#ea580c" radius={[4, 4, 0, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-neutral-400 gap-2">
                <CreditCard className="h-8 w-8 opacity-20" />
                <p className="text-xs font-bold uppercase tracking-widest">Aucune donnée de paiement</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-neutral-100">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-sm font-black text-neutral-900 uppercase tracking-widest">Historique Récent</h3>
            <CreditCard className="h-5 w-5 text-neutral-400" />
          </div>

          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
            {paymentData.payments.length > 0 ? (
              paymentData.payments.map((payment: any) => (
                <div key={payment.id} className="flex items-center justify-between p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
                  <div>
                    <p className="text-sm font-black text-neutral-900">{parseFloat(payment.amount).toLocaleString()} FCFA</p>
                    <p className="text-[10px] text-neutral-400 font-bold uppercase">{new Date(payment.paymentDate).toLocaleDateString('fr-FR')}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-tighter ${
                    payment.status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-600' :
                    payment.status === 'PENDING' ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
                  }`}>
                    {payment.status}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-neutral-400 text-xs font-bold italic">
                Aucun paiement enregistré
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Trial Modal */}
      {showTrialModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 animate-in fade-in zoom-in duration-300">
            <h2 className="text-2xl font-black text-neutral-900 tracking-tight mb-2">Activer un essai gratuit</h2>
            <p className="text-neutral-500 text-sm font-medium mb-8">Définissez la durée de l'essai. L'accès sera automatiquement bloqué à la fin.</p>

            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1 mb-2 block">Nombre de jours</label>
                <div className="grid grid-cols-3 gap-3">
                  {[7, 14, 30].map(d => (
                    <button
                      key={d}
                      onClick={() => setTrialDays(d)}
                      className={`py-4 rounded-2xl text-sm font-black border-2 transition-all ${trialDays === d ? 'border-orange-500 bg-orange-50 text-orange-600' : 'border-neutral-50 bg-neutral-50 text-neutral-400 hover:border-neutral-200'}`}
                    >
                      {d} Jours
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  onClick={() => setShowTrialModal(false)}
                  className="flex-1 py-4 text-xs font-black uppercase text-neutral-400"
                >
                  Annuler
                </button>
                <button
                  onClick={handleTrialActivation}
                  disabled={processing}
                  className="flex-2 py-4 px-8 bg-orange-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-orange-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirmer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Modal */}
      {showSubModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="p-8 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
                <h2 className="text-2xl font-black text-neutral-900 tracking-tight">Réabonnement / Modification</h2>
                <button onClick={() => setShowSubModal(false)} className="text-neutral-400 hover:text-neutral-900"><RefreshCcw className="h-5 w-5" /></button>
            </div>

            <div className="p-8 space-y-6">
              <div>
                <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1 mb-2 block">Choisir un Plan</label>
                <div className="grid grid-cols-1 gap-2">
                  {plans.map(p => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPlanId(p.id)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between ${selectedPlanId === p.id ? 'border-orange-500 bg-orange-50' : 'border-neutral-50 hover:border-neutral-200'}`}
                    >
                      <div>
                        <p className={`font-black text-sm uppercase ${selectedPlanId === p.id ? 'text-orange-600' : 'text-neutral-900'}`}>{p.name}</p>
                        <p className="text-[10px] font-bold text-neutral-400">{parseFloat(p.price).toLocaleString()} FCFA / {p.durationDays}j</p>
                      </div>
                      {selectedPlanId === p.id && <CheckCircle2 className="h-5 w-5 text-orange-600" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1 mb-2 block">Date Expiration (Manuelle)</label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full p-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl text-sm font-bold focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1 mb-2 block">Facturation (Mois)</label>
                  <select
                    value={billingInterval}
                    onChange={(e) => setBillingInterval(e.target.value)}
                    className="w-full p-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl text-sm font-bold focus:border-orange-500 focus:outline-none"
                  >
                    <option value="1">1 mois</option>
                    <option value="5">5 mois</option>
                    <option value="12">12 mois (1 an)</option>
                  </select>
                </div>
              </div>

              <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[10px] font-bold text-amber-800 leading-relaxed">
                  Modifier l'abonnement affecte directement l'accès de l'entreprise. En cas d'expiration, les utilisateurs verront le message de contact (83221696).
                </p>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  onClick={() => setShowSubModal(false)}
                  className="flex-1 py-4 text-xs font-black uppercase text-neutral-400"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSubscriptionUpdate}
                  disabled={processing || !selectedPlanId || !expiryDate}
                  className="flex-2 py-4 px-8 bg-[#171717] text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-neutral-800 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
