"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Search,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  ExternalLink,
  DollarSign,
  AlertTriangle,
  History,
  Printer,
  X,
  Loader2,
  Building2,
  ShieldAlert
} from "lucide-react";
import { getPayments, getCompanyPaymentHistory } from "@/app/actions/superadmin";
import { PaymentVerificationModal } from "@/components/superadmin/PaymentVerificationModal";
import { toast } from "sonner";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Historique d'entreprise
  const [historyCompany, setHistoryCompany] = useState<any>(null);
  const [companyHistory, setCompanyHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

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

  const loadHistory = async (company: any) => {
    setHistoryCompany(company);
    setLoadingHistory(true);
    try {
      const data = await getCompanyPaymentHistory(company.id);
      setCompanyHistory(data.payments);
    } catch (error) {
      toast.error("Impossible de charger l'historique");
    } finally {
      setLoadingHistory(false);
    }
  };

  const handlePrint = (payment: any) => {
    if (!payment) {
      toast.error("Données de paiement invalides");
      return;
    }

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      toast.error("Le bloqueur de fenêtres surgissantes empêche l'impression");
      return;
    }

    const amountFormatted = payment.amount ? parseFloat(payment.amount).toLocaleString('fr-FR') : '0';
    const dateFormatted = payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString('fr-FR') : 'N/A';
    const nowFormatted = new Date().toLocaleString('fr-FR');

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Reçu - ${payment.reference || 'Paiement'}</title>
          <style>
            @page { size: auto; margin: 0mm; }
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 60px; color: #1a1a1a; line-height: 1.5; background: #fff; }
            .receipt-container { max-width: 800px; margin: 0 auto; }
            .header { border-bottom: 3px solid #f97316; padding-bottom: 30px; margin-bottom: 40px; display: flex; justify-content: space-between; align-items: flex-end; }
            .logo { font-size: 28px; font-weight: 900; color: #171717; letter-spacing: -1px; }
            .receipt-title { font-size: 32px; font-weight: 900; text-transform: uppercase; color: #171717; }
            .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; margin-bottom: 50px; }
            .label { font-size: 11px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
            .value { font-size: 16px; font-weight: 700; color: #1e293b; }
            .amount-card { background: #f8fafc; border: 2px solid #f1f5f9; padding: 40px; border-radius: 30px; text-align: center; margin: 50px 0; }
            .amount-label { font-size: 12px; font-weight: 800; color: #64748b; text-transform: uppercase; margin-bottom: 10px; }
            .amount-value { font-size: 48px; font-weight: 900; color: #171717; }
            .footer { margin-top: 80px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 30px; font-weight: 600; }
            .status-stamp { display: inline-block; border: 4px solid #10b981; color: #10b981; padding: 10px 20px; font-size: 24px; font-weight: 900; text-transform: uppercase; transform: rotate(-10deg); border-radius: 12px; margin-top: 20px; }
            @media print {
              body { padding: 40px; }
              .amount-card { background: #f8fafc !important; -webkit-print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            <div class="header">
              <div class="logo">ASIKA STATIONS</div>
              <div class="receipt-title">Reçu Officiel</div>
            </div>

            <div class="details-grid">
              <div>
                <div class="label">Client / Entreprise</div>
                <div class="value">${payment.company?.name || historyCompany?.name || 'Client ASIKA'}</div>
                <div style="margin-top: 25px;">
                  <div class="label">Référence Transaction</div>
                  <div class="value">${payment.reference || 'REF-' + (payment.id ? payment.id.substring(0, 8) : '0000')}</div>
                </div>
              </div>
              <div>
                <div class="label">Date d'émission</div>
                <div class="value">${dateFormatted}</div>
                <div style="margin-top: 25px;">
                  <div class="label">Méthode de Paiement</div>
                  <div class="value">${payment.method || 'Transfert / Autre'}</div>
                </div>
              </div>
            </div>

            <div class="amount-card">
              <div class="amount-label">Montant Total Réglé</div>
              <div class="amount-value">${amountFormatted} FCFA</div>
              <div class="status-stamp">Confirmé</div>
            </div>

            <div class="footer">
              Ce reçu sert de preuve de paiement pour les services ASIKA-PRO SaaS.<br>
              Généré le ${nowFormatted} • ID: ${payment.id || 'N/A'}
            </div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 500);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };


  const getStatusInfo = (payment: any) => {
    const now = new Date();
    const expiryDate = payment.subscription?.endDate ? new Date(payment.subscription.endDate) : null;
    const isExpired = expiryDate ? expiryDate < now : false;
    const isSoon = expiryDate ? (expiryDate.getTime() - now.getTime()) < (10 * 24 * 60 * 60 * 1000) && !isExpired : false;

    if (isExpired) {
      return { label: "Expiré", color: "bg-rose-50 text-rose-600 border-rose-100", icon: ShieldAlert };
    }
    if (payment.status === "PENDING") {
      return { label: "En attente", color: "bg-orange-50 text-orange-600 border-orange-100", icon: Clock };
    }
    if (isSoon) {
      return { label: "Bientôt", color: "bg-amber-50 text-amber-600 border-amber-100", icon: AlertTriangle };
    }
    if (payment.status === "CONFIRMED") {
      return { label: "Confirmé", color: "bg-neutral-900 text-white border-neutral-900", icon: CheckCircle2 };
    }
    return { label: payment.status, color: "bg-neutral-50 text-neutral-600 border-neutral-100", icon: Clock };
  };

  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      const now = new Date();
      const expiryDate = p.subscription?.endDate ? new Date(p.subscription.endDate) : null;
      const isExpired = expiryDate ? expiryDate < now : false;
      const isSoon = expiryDate ? (expiryDate.getTime() - now.getTime()) < (10 * 24 * 60 * 60 * 1000) && !isExpired : false;

      let matchesTab = true;
      if (activeTab === "PENDING") matchesTab = p.status === "PENDING" || isExpired;
      else if (activeTab === "CONFIRMED") matchesTab = p.status === "CONFIRMED" && !isExpired && !isSoon;
      else if (activeTab === "EXPIRED") matchesTab = isExpired;
      else if (activeTab === "SOON") matchesTab = isSoon;

      const matchesSearch =
        p.company.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.reference && p.reference.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesTab && matchesSearch;
    });
  }, [payments, activeTab, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight">Suivi des Paiements</h1>
          <p className="text-neutral-500 font-medium">Gérez les transactions et surveillez les expirations</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-[2rem] border border-neutral-100">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Rechercher une entreprise..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-neutral-50 border-2 border-neutral-50 rounded-2xl text-xs font-bold focus:border-orange-500 focus:bg-white outline-none transition-all text-neutral-900"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: "Tous" },
            { id: "PENDING", label: "En attente" },
            { id: "SOON", label: "Bientôt" },
            { id: "EXPIRED", label: "Expirés" },
            { id: "CONFIRMED", label: "Confirmés" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                activeTab === tab.id ? "bg-orange-600 text-white shadow-lg shadow-orange-900/20" : "bg-neutral-50 text-neutral-400 hover:bg-neutral-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden">
        {loading ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest animate-pulse">Chargement...</div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-20 text-center text-neutral-400 font-black uppercase tracking-widest">Aucune transaction</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-neutral-50 text-neutral-400 text-[10px] font-black uppercase tracking-[0.2em]">
                <tr>
                  <th className="px-8 py-5">Entreprise / Réf</th>
                  <th className="px-8 py-5">Montant</th>
                  <th className="px-8 py-5">Échéance</th>
                  <th className="px-8 py-5 text-center">Statut</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredPayments.map((payment) => {
                  const status = getStatusInfo(payment);
                  const Icon = status.icon;
                  return (
                    <tr key={payment.id} className="hover:bg-neutral-50/50 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-500 group-hover:bg-orange-600 group-hover:text-white transition-all shadow-inner">
                            <Building2 className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-black text-neutral-900">{payment.company.name}</p>
                            <p className="text-[10px] text-neutral-400 font-bold uppercase">{payment.reference || 'P-REF'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <p className="text-sm font-black text-neutral-900">{parseFloat(payment.amount).toLocaleString()} <span className="text-[10px] text-neutral-400">FCFA</span></p>
                      </td>
                      <td className="px-8 py-6">
                        {payment.subscription?.endDate ? (
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-neutral-700">{new Date(payment.subscription.endDate).toLocaleDateString()}</span>
                            <span className="text-[9px] text-neutral-400 font-black uppercase tracking-tighter">{payment.subscription.plan.name}</span>
                          </div>
                        ) : "-"}
                      </td>
                      <td className="px-8 py-6 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] font-black uppercase border ${status.color}`}>
                          <Icon className="h-3 w-3" /> {status.label}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {payment.status === "PENDING" && (
                            <button
                              onClick={() => { setSelectedPayment(payment); setIsVerifyModalOpen(true); }}
                              className="px-4 py-2 text-[9px] font-black text-white bg-orange-600 rounded-xl hover:bg-orange-700 uppercase tracking-widest transition-all"
                            >
                              Vérifier
                            </button>
                          )}
                          {payment.status === "CONFIRMED" && (
                            <button
                              onClick={() => handlePrint(payment)}
                              className="p-2.5 text-neutral-400 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all"
                              title="Imprimer le reçu"
                            >
                              <Printer className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => loadHistory(payment.company)}
                            className="p-2.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-xl transition-all"
                            title="Historique des paiements"
                          >
                            <History className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Historique */}
      {historyCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-100">
              <div>
                <h3 className="text-lg font-black text-neutral-900">Historique des paiements</h3>
                <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest">{historyCompany.name}</p>
              </div>
              <button onClick={() => setHistoryCompany(null)} className="p-2 text-neutral-400 hover:bg-neutral-100 rounded-xl">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto">
              {loadingHistory ? (
                <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-orange-600" /></div>
              ) : (
                <div className="space-y-4">
                  {companyHistory.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-4 rounded-2xl bg-neutral-50 border border-neutral-100">
                      <div className="flex items-center gap-4">
                        <div className={`p-2.5 rounded-xl ${p.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-600' : 'bg-orange-100 text-orange-600'}`}>
                          <DollarSign className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-neutral-900">{parseFloat(p.amount).toLocaleString()} FCFA</p>
                          <p className="text-[10px] text-neutral-400 font-bold uppercase">{new Date(p.paymentDate).toLocaleDateString()} · {p.method}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-lg ${p.status === 'CONFIRMED' ? 'bg-neutral-900 text-white' : 'bg-white text-orange-600 border border-orange-100'}`}>
                          {p.status === 'CONFIRMED' ? 'Payé' : 'En attente'}
                        </span>
                        {p.status === 'CONFIRMED' && (
                          <button onClick={() => handlePrint(p)} className="p-2 text-neutral-400 hover:text-orange-600 bg-white rounded-lg border border-neutral-100">
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <PaymentVerificationModal
        isOpen={isVerifyModalOpen}
        payment={selectedPayment}
        onClose={() => setIsVerifyModalOpen(false)}
        onSuccess={loadPayments}
      />
    </div>
  );
}
