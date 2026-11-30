"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, CheckCircle2, Camera } from "lucide-react";
import { reportIncident } from "@/app/actions/incident";

interface Props {
  pompisteId: string;
  stationId: string;
  pumps: { id: string; name: string; nozzles: { id: string; fuelType: string }[] }[];
}

export default function IncidentForm({ pompisteId, stationId, pumps }: Props) {
  const [type, setType] = useState("PANNE_POMPE");
  const [pumpId, setPumpId] = useState("");
  const [nozzleId, setNozzleId] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const result = await reportIncident({
      reporterId: pompisteId,
      stationId,
      pumpId: pumpId || undefined,
      nozzleId: nozzleId || undefined,
      type,
      description,
    });

    if (result.success) {
      router.push("/incidents");
      router.refresh();
    } else {
      alert(result.error);
      setIsSubmitting(false);
    }
  };

  const selectedPump = pumps.find((p) => p.id === pumpId);

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto bg-white p-6 md:p-8 rounded-[2rem] shadow-2xl border border-neutral-100 space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <AlertTriangle className="h-6 w-6 text-orange-500" />
        <h2 className="text-xl font-black text-neutral-900 uppercase tracking-tight">Signaler une anomalie</h2>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-black text-neutral-500 mb-2 uppercase tracking-widest">Type d'incident</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full px-4 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-600 outline-none transition-all text-neutral-900 font-bold"
          >
            <option value="PANNE_POMPE">Pompe en panne</option>
            <option value="PISTOLET_DEFECTUEUX">Pistolet défectueux</option>
            <option value="ERREUR_INDEX">Anomalie d'index / Compteur</option>
            <option value="FUITE">Fuite de carburant</option>
            <option value="AUTRE">Autre incident</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-black text-neutral-500 mb-2 uppercase tracking-widest">Pompe concernée</label>
            <select
              value={pumpId}
              onChange={(e) => {
                setPumpId(e.target.value);
                setNozzleId("");
              }}
              className="w-full px-4 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-600 outline-none text-neutral-900 font-bold"
            >
              <option value="">-- Sélectionner une pompe --</option>
              {pumps.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-black text-neutral-500 mb-2 uppercase tracking-widest">Pistolet concerné</label>
            <select
              value={nozzleId}
              onChange={(e) => setNozzleId(e.target.value)}
              disabled={!pumpId}
              className="w-full px-4 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-600 outline-none disabled:opacity-50 text-neutral-900 font-bold"
            >
              <option value="">-- Sélectionner un pistolet --</option>
              {selectedPump?.nozzles.map((n) => (
                <option key={n.id} value={n.id}>{n.fuelType}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-black text-neutral-500 mb-2 uppercase tracking-widest">Description des faits</label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Décrivez précisément ce qu'il se passe..."
            className="w-full px-4 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-600 outline-none transition-all text-neutral-900 font-medium"
          ></textarea>
        </div>

        <div className="p-6 border-2 border-dashed border-neutral-200 rounded-2xl bg-neutral-50 flex flex-col items-center justify-center text-neutral-400 cursor-pointer hover:bg-neutral-100 transition-colors">
          <Camera className="h-8 w-8 mb-2" />
          <span className="text-xs font-black uppercase tracking-widest">Ajouter une photo</span>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-5 bg-[#171717] hover:bg-black text-white font-black rounded-2xl shadow-xl shadow-neutral-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 uppercase tracking-widest text-sm"
      >
        {isSubmitting ? (
          <Loader2 className="animate-spin h-5 w-5" />
        ) : (
          <>
            <CheckCircle2 className="h-5 w-5 text-orange-500" />
            ENVOYER LE SIGNALEMENT
          </>
        )}
      </button>
    </form>
  );
}
