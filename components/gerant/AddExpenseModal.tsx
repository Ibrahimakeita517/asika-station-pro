"use client";

import { useEffect, useState } from "react";
import { X, Receipt, Loader2, Wallet } from "lucide-react";
import { recordExpense } from "@/app/actions/finance";
import { CurrencyCode } from "@/components/currency/TenantCurrencyProvider";

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  stationId: string;
  userId: string;
}

const CATEGORIES = [
  "PETITES_DEPENSES",
  "ENTRETIEN",
  "FOURNITURES",
  "CONSOMMABLES",
  "REPARATION_URGENTE",
  "AUTRE"
];

export default function AddExpenseModal({ isOpen, onClose, stationId, userId }: AddExpenseModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSuccessMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(event.currentTarget);
    formData.append("stationId", stationId);
    formData.append("recordedById", userId);

    try {
      const result = await recordExpense(formData);

      if (result.success) {
        if (result.pendingApproval) {
          setSuccessMessage(result.message || "La dépense a été envoyée au PDG pour approbation.");
          return;
        }
        onClose();
      } else {
        setError(result.error || "Une erreur est survenue");
      }
    } catch (submitError) {
      console.error("Failed to record expense", submitError);
      setError(submitError instanceof Error ? submitError.message : "Impossible d'enregistrer la dépense.");
    } finally {
      setLoading(false);
    }
  }

  if (successMessage) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171717]/80 backdrop-blur-md">
        <div className="w-full max-w-md space-y-5 rounded-[2.5rem] bg-white p-8 text-center shadow-2xl">
          <div role="status" className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-sm font-bold text-emerald-800">
            {successMessage}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-[#171717] px-6 py-4 text-xs font-black uppercase tracking-widest text-white hover:bg-black"
          >
            Fermer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171717]/80 backdrop-blur-md">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200 border border-neutral-100">
        <div className="px-8 py-6 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
          <h3 className="text-xl font-black text-neutral-900 flex items-center uppercase tracking-tighter">
            <Receipt className="h-6 w-6 mr-3 text-orange-600" />
            Nouvelle Dépense
          </h3>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-900 transition-colors p-2 hover:bg-neutral-100 rounded-full">
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="p-4 bg-orange-50 text-orange-700 text-xs font-black uppercase tracking-widest rounded-2xl border border-orange-100">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="category" className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Catégorie</label>
            <select
              id="category"
              name="category"
              required
              className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all text-sm font-bold text-neutral-900"
            >
              <option value="">Sélectionner une catégorie</option>
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat.replace('_', ' ')}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="amount" className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Montant (<CurrencyCode />)</label>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                id="amount"
                name="amount"
                required
                placeholder="0"
                className="w-full pl-5 pr-16 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all text-sm font-bold"
              />
              <CurrencyCode className="absolute right-5 top-1/2 -translate-y-1/2 text-[10px] font-black text-orange-600 uppercase tracking-widest" />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="description" className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Description / Justification</label>
            <textarea
              id="description"
              name="description"
              required
              rows={3}
              placeholder="Ex: Achat de produits d'entretien pour les bureaux"
              className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all resize-none text-sm font-medium"
            ></textarea>
          </div>

          <div className="pt-4 flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-4 text-xs font-black uppercase tracking-widest text-neutral-600 bg-neutral-100 rounded-2xl hover:bg-neutral-200 transition-all"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-[2] px-6 py-4 text-xs font-black uppercase tracking-widest text-white bg-[#171717] rounded-2xl hover:bg-black transition-all shadow-xl shadow-neutral-200 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
