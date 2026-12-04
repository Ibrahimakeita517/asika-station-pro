"use client";

import { useState } from "react";
import { X, Truck, Loader2, Droplets, Banknote } from "lucide-react";
import { recordDelivery } from "@/app/actions/finance";
import { CurrencyCode } from "@/components/currency/TenantCurrencyProvider";

interface AddDeliveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  stationId: string;
  userId: string;
  tanks: { id: string; name: string; fuelType: string }[];
  suppliers: { id: string; name: string }[];
}

export default function AddDeliveryModal({ isOpen, onClose, stationId, userId, tanks, suppliers }: AddDeliveryModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(event.currentTarget);
    formData.append("stationId", stationId);
    formData.append("receivedById", userId);

    const result = await recordDelivery(formData);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || "Une erreur est survenue");
    }
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171717]/80 backdrop-blur-md">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200 border border-neutral-100">
        <div className="px-8 py-6 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
          <h3 className="text-xl font-black text-neutral-900 flex items-center uppercase tracking-tighter">
            <Truck className="h-6 w-6 mr-3 text-orange-600" />
            Nouvelle Livraison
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="supplierId" className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Fournisseur</label>
              <select
                id="supplierId"
                name="supplierId"
                required
                className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm font-bold text-neutral-900"
              >
                <option value="">Sélectionner</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label htmlFor="tankId" className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Cuve de destination</label>
              <select
                id="tankId"
                name="tankId"
                required
                className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm font-bold text-neutral-900"
              >
                <option value="">Sélectionner</option>
                {tanks.map(t => <option key={t.id} value={t.id}>{t.name} ({t.fuelType})</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="quantityReceived" className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Quantité Reçue (L)</label>
              <input
                type="number"
                id="quantityReceived"
                name="quantityReceived"
                required
                placeholder="Ex: 5000"
                className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm font-bold"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="unitPrice" className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Prix Unitaire (<CurrencyCode />/L)</label>
              <input
                type="number"
                step="0.01"
                id="unitPrice"
                name="unitPrice"
                required
                placeholder="Ex: 850"
                className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="deliveryNoteRef" className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Référence Bon de Livraison</label>
            <input
              type="text"
              id="deliveryNoteRef"
              name="deliveryNoteRef"
              required
              placeholder="Ex: BL-2023-001"
              className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm font-bold"
            />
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
              Enregistrer la Livraison
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
