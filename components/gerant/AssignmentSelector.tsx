"use client";

import { useState } from "react";
import { updatePompisteAssignment } from "@/app/actions/gerant";
import { toast } from "sonner";
import {
  Check,
  ChevronDown,
  XCircle,
  Loader2
} from "lucide-react";

interface AssignmentSelectorProps {
  pompisteId: string;
  pumps: any[];
  currentPumpId: string | null;
}

export default function AssignmentSelector({ pompisteId, pumps, currentPumpId }: AssignmentSelectorProps) {
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleAssign = async (pumpId: string | null) => {
    setLoading(true);
    setIsOpen(false);
    try {
      const res = await updatePompisteAssignment(pompisteId, pumpId);
      if (res.success) {
        toast.success(pumpId ? "Pompe assignée avec succès" : "Assignation retirée");
      } else {
        toast.error(res.error || "Erreur lors de l'assignation");
      }
    } catch (err) {
      toast.error("Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative inline-block text-left">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <>
            Modifier <ChevronDown className="h-3 w-3" />
          </>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)}></div>
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
            <div className="px-4 py-2 border-b border-slate-50 mb-1">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Choisir une pompe</p>
            </div>

            <button
              onClick={() => handleAssign(null)}
              className="w-full px-4 py-2 text-left text-[11px] font-bold text-rose-500 hover:bg-rose-50 flex items-center justify-between transition-colors"
            >
              Retirer l'assignation
              {!currentPumpId && <Check className="h-3 w-3" />}
            </button>

            <hr className="my-1 border-slate-50" />

            {pumps.map((pump) => (
              <button
                key={pump.id}
                onClick={() => handleAssign(pump.id)}
                className={`w-full px-4 py-2 text-left text-[11px] font-bold flex items-center justify-between transition-colors ${
                  currentPumpId === pump.id ? "bg-brand-orange/5 text-brand-orange" : "text-brand-black hover:bg-slate-50"
                }`}
              >
                {pump.name}
                {currentPumpId === pump.id && <Check className="h-3 w-3" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
