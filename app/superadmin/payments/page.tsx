"use client";

import { useEffect, useState } from "react";
import {
  CreditCard,
  Search,
  Filter,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  MoreVertical,
  Calendar,
  Building2,
  ExternalLink,
  DollarSign
} from "lucide-react";
import { getPayments, confirmPayment } from "@/app/actions/superadmin";
import { PaymentVerificationModal } from "@/components/superadmin/PaymentVerificationModal";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadPayments();
  }, []);

  async function loadPayments() {
    try {
      setLoading(true);
      const data = await getPayments();
      setPayments(data);
    } catch (error) {
      console.error("Failed to load payments", error);
    } finally {
      setLoading(false);
    }
  }

  const handleVerify = (payment: any) => {
    setSelectedPayment(payment);
    setIsModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "CONFIRMED":
        return <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-neutral-900 text-white border border-neutral-900"><CheckCircle2 className="h-3 w-3 text-orange-500" /> Confirmé</span>;
      case "PENDING":
        return <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-orange-50 text-orange-600 border border-orange-100"><Clock className="h-3 w-3" /> En attente</span>;
      case "REFUSED":
        return <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-rose-50 text-rose-600 border border-rose-100"><XCircle className="h-3 w-3" /> Refusé</span>;
      default:
        return <span className="px-3 py-1.5 rounded-xl text-[10px] font-black uppercase bg-neutral-50 text-neutral-600 border border-neutral-100">{status}</span>;
    }
  };

  const filteredPayments = payments.filter(p => {
    const matchesTab = activeTab === "all" || p.status === activeTab;
    const matchesSearch =
      p.company.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.reference && p.reference.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  const totalConfirmed = payments
    .filter(p => p.status === 'CONFIRMED')
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  const totalPending = payments
    .filter(p => p.status === 'PENDING')
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight">Suivi des Paiements</h1>
          <p className="text-neutral-500 font-medium">Gérez les transactions et les renouvellements d'abonnements</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-6 py-3 text-xs font-black uppercase tracking-widest text-neutral-600 bg-white border-2 border-neutral-100 rounded-2xl hover:bg-neutral-50 transition-all">
            <Download className="h-4 w-4" />
            Rapport Financier
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm">
          <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-1">Revenu Total</p>
          <p className="text-2xl font-black text-neutral-900">{totalConfirmed.toLocaleString()} <span className="text-xs">FCFA</span></p>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm">
          <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-1">En attente</p>
          <p className="text-2xl font-black text-orange-600">{totalPending.toLocaleString()} <span className="text-xs">FCFA</span></p>
        </div>
        <div className="bg-[#171717] p-6 rounded-[2rem] text-white shadow-xl shadow-neutral-900/10">
          <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-1">Transactions</p>
          <p className="text-2xl font-black">{payments.length}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-[2rem] border border-neutral-100">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Rechercher une entreprise ou référence..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-neutral-50 border-2 border-neutral-50 rounded-2xl text-xs font-bold focus:border-orange-500 focus:bg-white outline-none transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          {[
            { id: "all", label: "Tous" },
            { id: "PENDING", label: "En attente" },
            { id: "CONFIRMED", label: "Confirmés" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                activeTab === tab.id ? "bg-orange-600 text-white shadow-lg shadow-orange-900/20" : "bg-neutral-50 text-neutral-400 hover:bg-neutral-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Payments List */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden">
        {loading ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest animate-pulse">Chargement des transactions...</div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest">Aucun paiement trouvé</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-50 text-neutral-400 text-[10px] font-black uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-8 py-5">Transaction / Entreprise</th>
                  <th className="px-8 py-5">Montant</th>
                  <th className="px-8 py-5 text-center">Mode</th>
                  <th className="px-8 py-5">Date</th>
                  <th className="px-8 py-5 text-center">Statut</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-neutral-50/50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-500 group-hover:bg-orange-600 group-hover:text-white transition-all shadow-inner">
                          <DollarSign className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-neutral-900">{payment.reference || 'REF-' + payment.id.substring(0,8)}</p>
                          <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-tight">{payment.company.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-lg font-black text-neutral-900 tracking-tighter">{parseFloat(payment.amount).toLocaleString()} <span className="text-[10px] text-neutral-400 ml-0.5">FCFA</span></p>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className="text-[10px] font-black text-neutral-500 uppercase bg-neutral-100 px-3 py-1.5 rounded-xl border border-neutral-200">
                        {payment.method}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-[10px] font-bold text-neutral-500 uppercase">
                      {new Date(payment.paymentDate).toLocaleDateString()}
                    </td>
                    <td className="px-8 py-6 text-center">
                      {getStatusBadge(payment.status)}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {payment.status === "PENDING" && (
                          <button
                            onClick={() => handleVerify(payment)}
                            className="px-5 py-2.5 text-[9px] font-black text-white bg-orange-600 rounded-xl hover:bg-orange-700 uppercase tracking-widest shadow-lg shadow-orange-900/10 active:scale-95 transition-all"
                          >
                            Vérifier
                          </button>
                        )}
                        <button className="p-2.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-xl transition-all">
                          <ExternalLink className="h-4 w-4" />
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

      <PaymentVerificationModal
        isOpen={isModalOpen}
        payment={selectedPayment}
        onClose={() => setIsModalOpen(false)}
        onSuccess={loadPayments}
      />
    </div>
  );
}
