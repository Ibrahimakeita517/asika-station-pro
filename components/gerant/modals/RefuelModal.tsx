"use client";

import { useState } from "react";
import { X, Droplets, Loader2, Zap } from "lucide-react";
import { performRefuel } from "@/app/actions/finance";
import { toast } from "sonner";

interface RefuelModalProps {
  isOpen: boolean;
  onClose: () => void;
  tank: { id: string; name: string; fuelType: string; currentStock: string };
}

export default function RefuelModal({ isOpen, onClose, tank }: RefuelModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(event.currentTarget);
    formData.append("tankId", tank.id);

    const result = await performRefuel(formData);

    if (result.success) {
      toast.success("Ravitaillement effectué avec succès");
      onClose();
    } else {
      setError(result.error || "Une erreur est survenue");
    }
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171717]/80 backdrop-blur-md">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200 border border-neutral-100">
        <div className="px-8 py-6 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
          <h3 className="text-xl font-black text-neutral-900 flex items-center uppercase tracking-tighter">
            <Zap className="h-6 w-6 mr-3 text-orange-600" />
            Ravitaillement Rapide
          </h3>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-900 transition-colors p-2 hover:bg-neutral-100 rounded-full">
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="bg-orange-50 p-4 rounded-2xl flex items-center gap-4 border border-orange-100">
             <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                <Droplets className="h-5 w-5 text-orange-600" />
             </div>
             <div>
                <p className="text-sm font-bold text-orange-900">{tank.name}</p>
                <p className="text-[10px] text-orange-600 font-black uppercase tracking-widest">{tank.fuelType} - Stock Actuel: {Number(tank.currentStock).toLocaleString()}L</p>
             </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 text-red-700 text-xs font-black uppercase tracking-widest rounded-2xl border border-red-100">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="amountToAdd" className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">
              Quantité à ajouter (Litres)
            </label>
            <input
              type="number"
              id="amountToAdd"
              name="amountToAdd"
              required
              placeholder="Ex: 1000"
              className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-lg font-black"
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
              className="flex-[2] px-6 py-4 text-xs font-black uppercase tracking-widest text-white bg-orange-600 rounded-2xl hover:bg-orange-700 transition-all shadow-xl shadow-orange-200 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Confirmer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
