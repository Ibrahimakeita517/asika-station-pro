"use client";

import { useState } from "react";
import { requestPriceChange } from "@/app/actions/prices";
import { Droplet, Send, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { CurrencyAmount, CurrencyCode } from "@/components/currency/TenantCurrencyProvider";

interface PriceRequestFormProps {
  currentPrices: {
    ESSENCE?: any;
    GASOIL?: any;
  };
}

export default function PriceRequestForm({ currentPrices }: PriceRequestFormProps) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [prices, setPrices] = useState({
    ESSENCE: "",
    GASOIL: ""
  });

  const handleSubmit = async () => {
    if (!prices.ESSENCE && !prices.GASOIL) {
      toast.error("Veuillez saisir au moins un nouveau prix");
      return;
    }

    setLoading(true);
    try {
      if (prices.ESSENCE) {
        await requestPriceChange("ESSENCE", parseFloat(prices.ESSENCE));
      }
      if (prices.GASOIL) {
        await requestPriceChange("GASOIL", parseFloat(prices.GASOIL));
      }

      setSuccess(true);
      setPrices({ ESSENCE: "", GASOIL: "" });
      toast.success("Demande de changement envoyée au contrôleur");

      setTimeout(() => setSuccess(false), 5000);
    } catch (error: any) {
      toast.error(error.message || "Erreur lors de la demande");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
      <div className="p-8 border-b border-neutral-100 bg-neutral-50/50 flex items-center justify-between">
        <h2 className="font-black text-neutral-900 flex items-center gap-3 uppercase text-xs tracking-[0.2em]">
          <div className="bg-orange-600 p-2 rounded-lg">
            <Send className="h-5 w-5 text-white" />
          </div>
          Proposer de nouveaux tarifs
        </h2>
      </div>

      <div className="p-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {['ESSENCE', 'GASOIL'].map((type) => (
            <div key={type} className="space-y-4">
              <div className="flex justify-between items-center px-2">
                <div className="flex items-center gap-2">
                  <div className={`h-2.5 w-2.5 rounded-full ${type === 'ESSENCE' ? 'bg-orange-600' : 'bg-neutral-900'}`}></div>
                  <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">{type}</span>
                </div>
                <span className="text-[10px] font-black text-neutral-500 bg-neutral-100 px-2 py-1 rounded-lg">
                  ACTUEL: <CurrencyAmount amount={Number(currentPrices[type as keyof typeof currentPrices]?.price || 0)} />
                </span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={prices[type as keyof typeof prices]}
                  onChange={(e) => setPrices({ ...prices, [type]: e.target.value })}
                  placeholder="0.00"
                  className="w-full pl-6 pr-16 py-6 bg-neutral-50 border-2 border-neutral-100 rounded-[2rem] focus:bg-white focus:border-orange-500 transition-all font-black text-3xl text-neutral-900 outline-none shadow-inner"
                />
                <CurrencyCode className="absolute right-6 top-1/2 -translate-y-1/2 font-black text-neutral-300 text-sm" />
              </div>
            </div>
          ))}
        </div>

        {success ? (
          <div className="p-6 bg-green-50 border border-green-100 rounded-[2rem] flex items-center gap-4 text-green-700 animate-in fade-in zoom-in duration-300">
            <CheckCircle2 className="h-6 w-6" />
            <p className="text-xs font-black uppercase tracking-widest">Demande transmise au contrôleur avec succès !</p>
          </div>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-6 bg-[#171717] text-white rounded-[2.5rem] font-black text-[10px] uppercase tracking-[0.4em] shadow-xl shadow-neutral-900/20 hover:bg-black active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5 text-orange-600" />}
            Envoyer pour Validation
          </button>
        )}
      </div>

      <div className="px-8 py-6 bg-orange-50/50 border-t border-orange-100 flex items-start gap-4">
        <div className="p-2 bg-orange-100 rounded-lg text-orange-600 mt-0.5">
          <Droplet className="h-4 w-4" />
        </div>
        <p className="text-[10px] text-orange-800 font-black leading-relaxed uppercase tracking-widest">
          Note : Les prix ne changeront à la pompe qu'après la validation physique (seconde commande) par le contrôleur de la station.
        </p>
      </div>
    </div>
  );
}
