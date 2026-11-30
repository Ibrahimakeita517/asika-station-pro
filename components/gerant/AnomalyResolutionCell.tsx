"use client";

import { useState } from "react";
import { resolveAnomaly } from "@/app/actions/gerant";
import { toast } from "sonner";
import { CheckCircle, XCircle, Loader2, MessageSquare } from "lucide-react";

interface AnomalyResolutionCellProps {
  anomalyId: string;
}

export default function AnomalyResolutionCell({ anomalyId }: AnomalyResolutionCellProps) {
  const [loading, setLoading] = useState(false);
  const [showInput, setShowInput] = useState(false);
  const [note, setNote] = useState("");

  const handleResolve = async (status: "RESOLVED" | "DISMISSED") => {
    if (!note.trim()) {
      toast.error("Veuillez saisir une note de résolution");
      return;
    }

    setLoading(true);
    try {
      const res = await resolveAnomaly(anomalyId, note, status);
      if (res.success) {
        toast.success(status === "RESOLVED" ? "Anomalie résolue" : "Anomalie classée sans suite");
        setShowInput(false);
      } else {
        toast.error(res.error || "Une erreur est survenue");
      }
    } catch (err) {
      toast.error("Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  if (!showInput) {
    return (
      <button
        onClick={() => setShowInput(true)}
        className="flex items-center gap-2 bg-brand-black text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-slate-800 transition-all active:scale-95"
      >
        <MessageSquare className="h-3.5 w-3.5" />
        Traiter l'anomalie
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3 w-full sm:w-auto min-w-[300px] animate-in slide-in-from-bottom-2 duration-300">
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note de résolution ou explication..."
        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-brand-orange outline-none transition-all min-h-[80px]"
      />
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleResolve("RESOLVED")}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-emerald-700 transition-all disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle className="h-3.5 w-3.5" />}
          Résoudre
        </button>
        <button
          onClick={() => handleResolve("DISMISSED")}
          disabled={loading}
          className="flex-1 flex items-center justify-center gap-2 bg-slate-200 text-slate-600 px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-slate-300 transition-all disabled:opacity-50"
        >
          Ignorer
        </button>
        <button
          onClick={() => setShowInput(false)}
          className="p-2.5 text-slate-400 hover:text-rose-500 transition-colors"
        >
          <XCircle className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
