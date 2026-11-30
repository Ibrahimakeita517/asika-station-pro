"use client";

import { useState } from "react";
import { X, Droplets, Loader2 } from "lucide-react";
import { createTank } from "@/app/actions/equipments";
import { toast } from "sonner";

interface AddTankModalProps {
  isOpen: boolean;
  onClose: () => void;
  stationId: string;
}

export default function AddTankModal({ isOpen, onClose, stationId }: AddTankModalProps) {
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    formData.append("stationId", stationId);

    const result = await createTank(formData);

    if (result.success) {
      toast.success("Cuve ajoutée avec succès");
      onClose();
    } else {
      toast.error(result.error || "Une erreur est survenue");
    }
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="text-lg font-bold text-slate-900 flex items-center">
            <Droplets className="h-5 w-5 mr-2 text-blue-600" />
            Nouvelle Cuve
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="name" className="text-sm font-semibold text-slate-700">Nom de la Cuve</label>
            <input
              type="text"
              id="name"
              name="name"
              required
              placeholder="Ex: Cuve Essence A"
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fuelType" className="text-sm font-semibold text-slate-700">Type de Carburant</label>
            <select
              id="fuelType"
              name="fuelType"
              required
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all bg-white"
            >
              <option value="ESSENCE">ESSENCE</option>
              <option value="GASOIL">GASOIL</option>
              <option value="AUTRE">AUTRE</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="capacity" className="text-sm font-semibold text-slate-700">Capacité (L)</label>
              <input
                type="number"
                id="capacity"
                name="capacity"
                required
                placeholder="Ex: 20000"
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="currentStock" className="text-sm font-semibold text-slate-700">Stock Actuel (L)</label>
              <input
                type="number"
                id="currentStock"
                name="currentStock"
                defaultValue="0"
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="alertThreshold" className="text-sm font-semibold text-slate-700">Seuil d'Alerte (L)</label>
            <input
              type="number"
              id="alertThreshold"
              name="alertThreshold"
              defaultValue="500"
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm font-bold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-[2] px-4 py-2 text-sm font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-md shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Créer la Cuve
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
