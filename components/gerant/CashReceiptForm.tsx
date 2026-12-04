"use client";

import { useState } from "react";
import { Banknote, AlertCircle, CheckCircle2, Loader2, Save, CreditCard } from "lucide-react";
import { recordCashReceipt, createPompisteDebt } from "@/app/actions/finance";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { CurrencyAmount, CurrencyCode, useTenantCurrency } from "@/components/currency/TenantCurrencyProvider";
import { formatCompanyCurrency } from "@/lib/currency-shared";

interface CashReceiptFormProps {
  shift: any;
  managerId: string;
}

export default function CashReceiptForm({ shift, managerId }: CashReceiptFormProps) {
  const currencyConfig = useTenantCurrency();
  const [amountReceived, setAmountReceived] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState<any>(null);
  const router = useRouter();

  const expectedXof = Number(shift.totalAmountCalculated);
  const received = Number(amountReceived) || 0;
  const rate = currencyConfig.rates[currencyConfig.currency];
  const receivedXof = Math.round((received / rate) * 100) / 100;
  const gapXof = receivedXof - expectedXof;
  const gap = gapXof * rate;

  const handleSubmit = async () => {
    if (!amountReceived) {
      toast.error("Veuillez saisir le montant reçu");
      return;
    }

    setLoading(true);
    try {
      const res = await recordCashReceipt(
        shift.id,
        managerId,
        received,
        expectedXof,
        notes
      );

      if (res.success) {
        setReceipt(res.receipt);
        toast.success("Encaissement enregistré avec succès");
        if (gap === 0) {
            router.refresh();
        }
      } else {
        toast.error(res.error || "Une erreur est survenue");
      }
    } catch (error) {
      toast.error("Erreur technique");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDebt = async () => {
    if (!receipt) return;

    setLoading(true);
    try {
      const res = await createPompisteDebt(
        shift.pompisteId,
        shift.id,
        receipt.id,
        gap
      );

      if (res.success) {
        toast.success("Dette enregistrée pour le pompiste");
        router.refresh();
      } else {
        toast.error(res.error || "Erreur lors de la création de la dette");
      }
    } catch (error) {
        toast.error("Erreur technique");
    } finally {
      setLoading(false);
    }
  };

  if (receipt && gap !== 0) {
    return (
      <div className="bg-white rounded-[2.5rem] border border-neutral-200 shadow-xl overflow-hidden animate-in zoom-in duration-300">
        <div className={`p-10 text-center ${gap < 0 ? 'bg-red-50' : 'bg-orange-50'}`}>
          <div className={`mx-auto h-20 w-20 rounded-[1.5rem] flex items-center justify-center mb-6 shadow-lg ${gap < 0 ? 'bg-red-600 text-white' : 'bg-orange-600 text-white'}`}>
            <AlertCircle className="h-10 w-10" />
          </div>
          <h2 className="text-2xl font-black text-neutral-900 uppercase tracking-tight">Attention : Écart Détecté</h2>
          <p className="text-neutral-500 text-sm mt-3 font-medium">Le versement ne correspond pas aux ventes calculées.</p>
        </div>

        <div className="p-10 space-y-8">
          <div className="grid grid-cols-2 gap-6">
            <div className="p-6 bg-neutral-50 rounded-[2rem] border border-neutral-100 text-center shadow-inner">
              <p className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em] mb-2">Manquant</p>
              <p className="text-2xl font-black text-red-600">{formatCompanyCurrency(Math.abs(gapXof), currencyConfig.currency, currencyConfig.rates)}</p>
            </div>
            <div className="p-6 bg-neutral-50 rounded-[2rem] border border-neutral-100 text-center shadow-inner">
              <p className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em] mb-2">Reçu</p>
              <p className="text-2xl font-black text-neutral-900">{formatCompanyCurrency(receivedXof, currencyConfig.currency, currencyConfig.rates)}</p>
            </div>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleCreateDebt}
              disabled={loading}
              className="w-full py-6 bg-red-600 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-[0.3em] shadow-xl shadow-red-900/20 hover:bg-red-700 transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <CreditCard className="h-5 w-5" />}
              Mettre en Dette
            </button>
            <button
              onClick={() => router.refresh()}
              className="w-full py-6 bg-neutral-100 text-neutral-900 rounded-[2rem] font-black text-[10px] uppercase tracking-[0.3em] hover:bg-neutral-200 transition-all border-2 border-neutral-200"
            >
              Ignorer et Fermer
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
      <div className="p-8 border-b border-neutral-100 bg-neutral-50/50 flex items-center justify-between">
        <h2 className="font-black text-neutral-900 flex items-center gap-3 uppercase text-xs tracking-[0.2em]">
          <div className="bg-orange-600 p-2 rounded-lg">
            <Banknote className="h-5 w-5 text-white" />
          </div>
          Encaissement : {shift.pompiste.name}
        </h2>
        <span className="text-[10px] font-black bg-neutral-900 text-white px-4 py-2 rounded-xl uppercase tracking-widest">
          Service #{shift.id.slice(0, 5)}
        </span>
      </div>

      <div className="p-8 space-y-10">
        <div className="flex justify-between items-end">
            <div>
                <p className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em] mb-2">Montant Attendu</p>
                <p className="text-5xl font-black text-neutral-900 tracking-tighter"><CurrencyAmount amount={expectedXof} /></p>
            </div>
            {received > 0 && (
                <div className={`text-right animate-in fade-in slide-in-from-right-4`}>
                    <p className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em] mb-2">Écart</p>
                    <p className={`text-2xl font-black ${gap === 0 ? 'text-green-600' : gap < 0 ? 'text-red-500' : 'text-orange-500'}`}>
                        {gap > 0 ? '+' : ''}{formatCompanyCurrency(gapXof, currencyConfig.currency, currencyConfig.rates)}
                    </p>
                </div>
            )}
        </div>

        <div className="space-y-6">
          <div className="relative">
            <label className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.2em] ml-4 mb-3 block">Somme reçue du pompiste</label>
            <input
              type="number"
              value={amountReceived}
              onChange={(e) => setAmountReceived(e.target.value)}
              placeholder="0.00"
              className="w-full pl-8 pr-20 py-7 bg-neutral-50 border-2 border-neutral-100 rounded-[2.5rem] focus:bg-white focus:border-orange-500 transition-all font-mono font-black text-4xl text-neutral-900 outline-none shadow-inner"
            />
            <CurrencyCode className="absolute right-8 top-[68%] -translate-y-1/2 font-black text-neutral-300 text-sm uppercase" />
          </div>

          <div className="relative">
            <label className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.2em] ml-4 mb-3 block">Commentaire (optionnel)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Note sur l'encaissement..."
              className="w-full p-8 bg-neutral-50 border-2 border-neutral-100 rounded-[2.5rem] focus:bg-white focus:border-orange-500 transition-all text-sm font-bold text-neutral-700 resize-none h-32 outline-none shadow-inner"
            />
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full py-7 bg-[#171717] text-white rounded-[2.5rem] font-black text-[10px] uppercase tracking-[0.4em] shadow-2xl shadow-neutral-900/30 hover:bg-black active:scale-[0.98] transition-all flex items-center justify-center gap-4 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Save className="h-6 w-6 text-orange-500" />}
          Valider l'encaissement
        </button>
      </div>
    </div>
  );
}
