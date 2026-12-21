"use client";

import { useState } from "react";
import { CreditCard, X, AlertTriangle, CheckCircle2, Loader2, Banknote, Scissors } from "lucide-react";
import { payPompisteDebt } from "@/app/actions/finance";
import { toast } from "sonner";

interface PayDebtModalProps {
  debt: {
    id: string;
    amount: string | number;
    pompiste: { name: string };
  };
  onClose: () => void;
}

export default function PayDebtModal({ debt, onClose }: PayDebtModalProps) {
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState<"CASH" | "SALARY_DEDUCTION">("CASH");
  const [amount, setAmount] = useState(debt.amount.toString());

  const handlePay = async () => {
    setLoading(true);
    try {
      const result = await payPompisteDebt(debt.id, Number(amount), method);
      if (result.success) {
        toast.success("La dette a été mise à jour avec succès.");
        onClose();
      } else {
        toast.error(result.error || "Erreur lors du paiement");
      }
    } catch (error) {
      toast.error("Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-brand-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
        <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-xl font-black text-brand-black uppercase tracking-tighter">Régulariser Dette</h2>
            <p className="text-[10px] text-brand-orange font-black uppercase tracking-widest mt-1">Pompiste: {debt.pompiste.name}</p>
          </div>
          <button onClick={onClose} className="h-10 w-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-brand-orange transition-colors shadow-sm">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-8 space-y-6">
          <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Montant à payer (FCFA)</label>
            <div className="relative">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-white border-2 border-slate-100 rounded-xl px-4 py-3 text-xl font-black text-brand-black focus:border-brand-orange outline-none transition-all"
                placeholder="0"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 font-black">FCFA</div>
            </div>
            <p className="text-[10px] text-slate-400 mt-2 font-bold italic">Solde restant : {debt.amount} FCFA</p>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Mode de règlement</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMethod("CASH")}
                className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                  method === "CASH" ? "border-brand-orange bg-brand-orange/5 text-brand-orange" : "border-slate-50 bg-slate-50/50 text-slate-400"
                }`}
              >
                <Banknote className="h-6 w-6" />
                <span className="text-[10px] font-black uppercase tracking-widest">Espèces</span>
              </button>
              <button
                type="button"
                onClick={() => setMethod("SALARY_DEDUCTION")}
                className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                  method === "SALARY_DEDUCTION" ? "border-brand-orange bg-brand-orange/5 text-brand-orange" : "border-slate-50 bg-slate-50/50 text-slate-400"
                }`}
              >
                <Scissors className="h-6 w-6" />
                <span className="text-[10px] font-black uppercase tracking-widest text-center">Prélèvement Salaire</span>
              </button>
            </div>
          </div>

          <button
            onClick={handlePay}
            disabled={loading || !amount || Number(amount) <= 0}
            className="w-full h-14 bg-brand-black hover:bg-slate-800 disabled:bg-slate-200 text-white font-black rounded-2xl shadow-xl shadow-brand-black/20 transition-all flex items-center justify-center gap-3 group"
          >
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="h-5 w-5 text-brand-orange group-hover:scale-110 transition-transform" />
                <span className="text-xs uppercase tracking-widest">Confirmer le paiement</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
