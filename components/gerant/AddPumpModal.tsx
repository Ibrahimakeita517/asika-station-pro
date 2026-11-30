"use client";

import { useState } from "react";
import { X, Fuel, Loader2, Plus } from "lucide-react";
import { createPump } from "@/app/actions/equipments";
import { toast } from "sonner";

interface AddPumpModalProps {
  isOpen: boolean;
  onClose: () => void;
  stationId: string;
}

export default function AddPumpModal({ isOpen, onClose, stationId }: AddPumpModalProps) {
  const [loading, setLoading] = useState(false);
  const [nozzleTypes, setNozzleTypes] = useState<string[]>(["ESSENCE"]);

  if (!isOpen) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    formData.append("stationId", stationId);
    nozzleTypes.forEach(type => formData.append("nozzleTypes", type));

    const result = await createPump(formData);

    if (result.success) {
      toast.success("Pompe ajoutée avec succès");
      onClose();
    } else {
      toast.error(result.error || "Une erreur est survenue");
    }
    setLoading(false);
  }

  const toggleNozzle = (type: string) => {
    setNozzleTypes(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h3 className="text-lg font-bold text-slate-900 flex items-center">
            <Fuel className="h-5 w-5 mr-2 text-blue-600" />
            Nouvelle Pompe
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="name" className="text-sm font-semibold text-slate-700">Nom / Numéro de la Pompe</label>
            <input
              type="text"
              id="name"
              name="name"
              required
              placeholder="Ex: Pompe 01"
              className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700">Pistolets Installés</label>
            <div className="grid grid-cols-1 gap-2">
              {["ESSENCE", "GASOIL", "AUTRE"].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleNozzle(type)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                    nozzleTypes.includes(type)
                      ? "bg-blue-50 border-blue-200 text-blue-700 font-bold"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  <span className="text-xs uppercase tracking-widest">{type}</span>
                  {nozzleTypes.includes(type) && <Plus className="h-4 w-4 rotate-45" />}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 italic">Sélectionnez les types de carburants distribués par cette pompe.</p>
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
              disabled={loading || nozzleTypes.length === 0}
              className="flex-[2] px-4 py-2 text-sm font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-md shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Créer la Pompe
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
