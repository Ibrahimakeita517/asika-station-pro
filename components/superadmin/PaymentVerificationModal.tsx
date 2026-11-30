"use client";

import { useState } from "react";
import {
  X,
  CheckCircle2,
  XCircle,
  Loader2,
  DollarSign,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  AlertCircle
} from "lucide-react";
import { confirmPayment, rejectPayment } from "@/app/actions/superadmin";

interface PaymentVerificationModalProps {
  payment: any;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function PaymentVerificationModal({ payment, isOpen, onClose, onSuccess }: PaymentVerificationModalProps) {
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [mode, setMode] = useState<"APPROVE" | "REJECT" | null>(null);

  if (!isOpen || !payment) return null;

  async function handleAction(status: "CONFIRMED" | "REFUSED") {
    if (!notes && status === "REFUSED") {
      alert("Veuillez saisir un motif de refus");
      return;
    }

    setLoading(true);
    try {
      if (status === "CONFIRMED") {
        await confirmPayment(payment.id, "system-admin", notes);
      } else {
        await rejectPayment(payment.id, "system-admin", notes);
      }
      onSuccess();
      onClose();
    } catch (error) {
      alert("Erreur lors du traitement du paiement");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-8 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
          <div>
            <h2 className="text-2xl font-black text-neutral-900 tracking-tight">Vérification Paiement</h2>
            <p className="text-neutral-500 text-xs font-bold uppercase mt-1 tracking-widest">Référence: {payment.reference || payment.id.substring(0,8)}</p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white rounded-2xl transition-colors shadow-sm">
            <X className="h-5 w-5 text-neutral-400" />
          </button>
        </div>

        <div className="p-8 space-y-6">
          <div className="bg-neutral-50 p-6 rounded-3xl border border-neutral-100 space-y-4">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-white flex items-center justify-center text-orange-600 shadow-sm">
                        <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[10px] text-neutral-400 font-black uppercase">Client</p>
                        <p className="text-sm font-black text-neutral-900">{payment.company?.name}</p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-[10px] text-neutral-400 font-black uppercase">Montant</p>
                    <p className="text-xl font-black text-orange-600">{parseFloat(payment.amount).toLocaleString()} FCFA</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-neutral-200/50">
                <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-neutral-400" />
                    <span className="text-[10px] font-black text-neutral-500 uppercase">{payment.method}</span>
                </div>
                <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-neutral-400" />
                    <span className="text-[10px] font-black text-neutral-500 uppercase">{new Date(payment.paymentDate).toLocaleDateString()}</span>
                </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Notes de vérification / Motif de refus</label>
            <textarea
              className="w-full px-6 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold text-sm min-h-[100px]"
              placeholder="Saisissez vos observations ici..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {mode === null ? (
            <div className="flex gap-4">
                <button
                    onClick={() => setMode("REJECT")}
                    className="flex-1 py-4 px-6 border-2 border-rose-100 rounded-2xl text-[10px] font-black text-rose-600 hover:bg-rose-50 transition-all uppercase tracking-widest flex items-center justify-center gap-2"
                >
                    <XCircle className="h-4 w-4" /> Rejeter
                </button>
                <button
                    onClick={() => setMode("APPROVE")}
                    className="flex-[2] py-4 px-6 bg-[#171717] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-orange-600 transition-all shadow-xl shadow-neutral-900/10 flex items-center justify-center gap-2"
                >
                    <CheckCircle2 className="h-4 w-4" /> Approuver
                </button>
            </div>
          ) : mode === "APPROVE" ? (
            <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-emerald-700 text-xs font-bold">
                    <AlertCircle className="h-5 w-5" />
                    Confirmez-vous la réception des fonds sur le compte ?
                </div>
                <div className="flex gap-4">
                    <button onClick={() => setMode(null)} className="flex-1 py-4 text-[10px] font-black uppercase text-neutral-400">Annuler</button>
                    <button
                        onClick={() => handleAction("CONFIRMED")}
                        disabled={loading}
                        className="flex-[2] py-4 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/20"
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirmer le paiement"}
                    </button>
                </div>
            </div>
          ) : (
            <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-rose-50 rounded-2xl border border-rose-100 text-rose-700 text-xs font-bold">
                    <AlertCircle className="h-5 w-5" />
                    Êtes-vous sûr de vouloir rejeter ce paiement ?
                </div>
                <div className="flex gap-4">
                    <button onClick={() => setMode(null)} className="flex-1 py-4 text-[10px] font-black uppercase text-neutral-400">Annuler</button>
                    <button
                        onClick={() => handleAction("REFUSED")}
                        disabled={loading}
                        className="flex-[2] py-4 bg-rose-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-rose-900/20"
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Rejeter le paiement"}
                    </button>
                </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
