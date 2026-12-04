"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2, MapPin, Plus } from "lucide-react";
import { createControllerStation } from "@/app/actions/stations";

type ControllerStationsManagerProps = {
  plan: { name: string; maxStations: number } | null;
  stations: { id: string; name: string; location: string | null }[];
};

const stationCreationPlans = ["STANDARD", "PREMIUM"];

export default function ControllerStationsManager({ plan, stations }: ControllerStationsManagerProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const hasEligiblePlan = plan && stationCreationPlans.includes(plan.name.trim().toUpperCase());
  const canCreateStation = hasEligiblePlan && stations.length < plan.maxStations;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const result = await createControllerStation({ name, location });
      if (!result.success) {
        setError(result.error || "Erreur lors de la création de la station.");
        return;
      }

      setName("");
      setLocation("");
      setSuccess("Station créée avec succès.");
      router.refresh();
    } catch (submitError) {
      console.error("Failed to create controller station", submitError);
      setError(submitError instanceof Error ? submitError.message : "Erreur lors de la création de la station.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-black tracking-tight text-neutral-900">Stations de l'entreprise</h1>
        <p className="mt-1 font-medium text-neutral-500">Gérez les stations selon la capacité de votre forfait.</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,0.9fr)]">
        <section className="space-y-5 rounded-[2rem] border border-neutral-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-orange-50 p-3 text-orange-600"><Plus className="h-5 w-5" /></div>
            <div>
              <h2 className="font-black text-neutral-900">Créer une station</h2>
              <p className="text-xs text-neutral-500">Disponible avec les forfaits STANDARD et PREMIUM.</p>
            </div>
          </div>

          {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm font-bold text-rose-700">{error}</p>}
          {success && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{success}</p>}

          {!hasEligiblePlan ? (
            <p className="rounded-xl bg-amber-50 p-4 text-sm font-bold text-amber-800">
              Votre forfait actuel ne permet pas de créer des stations supplémentaires.
            </p>
          ) : !canCreateStation ? (
            <p className="rounded-xl bg-amber-50 p-4 text-sm font-bold text-amber-800">
              La limite de {plan.maxStations} stations de votre forfait est atteinte.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <label className="block space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Nom de la station</span>
                <input required value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-neutral-200 px-4 py-3 outline-none focus:border-orange-500" />
              </label>

              <label className="block space-y-2">
                <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Adresse / localisation</span>
                <input value={location} onChange={(event) => setLocation(event.target.value)} className="w-full rounded-xl border border-neutral-200 px-4 py-3 outline-none focus:border-orange-500" />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-5 py-4 text-xs font-black uppercase tracking-widest text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Créer la station
              </button>
            </form>
          )}
        </section>

        <aside className="space-y-5">
          <div className="rounded-[2rem] bg-neutral-900 p-7 text-white">
            <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Forfait actuel</p>
            <p className="mt-2 text-xl font-black">{plan?.name || "Aucun abonnement valide"}</p>
            {plan && (
              <>
                <p className="mt-5 text-sm font-bold">{stations.length} / {plan.maxStations} stations utilisées</p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-orange-500" style={{ width: `${Math.min(stations.length / plan.maxStations * 100, 100)}%` }} />
                </div>
              </>
            )}
          </div>

          <div className="overflow-hidden rounded-[2rem] border border-neutral-100 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-neutral-100 p-5">
              <Building2 className="h-5 w-5 text-orange-600" />
              <h2 className="font-black text-neutral-900">Stations enregistrées</h2>
            </div>
            <div className="divide-y divide-neutral-100">
              {stations.map((station) => (
                <div key={station.id} className="flex items-start gap-3 p-5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-neutral-900">{station.name}</p>
                    <p className="mt-1 text-xs text-neutral-500">{station.location || "Adresse non renseignée"}</p>
                  </div>
                </div>
              ))}
              {stations.length === 0 && <p className="p-6 text-center text-sm text-neutral-400">Aucune station enregistrée.</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
