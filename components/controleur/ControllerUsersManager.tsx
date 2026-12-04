"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Loader2, Plus, UserPlus, Users } from "lucide-react";
import { createCompanyUser } from "@/app/actions/users";
import { createControllerStation } from "@/app/actions/stations";

type ControllerUsersManagerProps = {
  plan: { name: string; maxUsers: number; maxStations: number } | null;
  usedUsers: number;
  stations: { id: string; name: string }[];
  users: {
    id: string;
    name: string;
    phone: string | null;
    role: string;
    status: string;
    createdAt: Date;
  }[];
};

const roles = [
  { value: "GERANT", label: "Gérant" },
  { value: "POMPISTE", label: "Pompiste" },
];

const stationCreationPlans = ["STANDARD", "PREMIUM"];

export default function ControllerUsersManager({ plan, usedUsers, stations, users }: ControllerUsersManagerProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("POMPISTE");
  const [stationId, setStationId] = useState(stations[0]?.id || "");
  const [showStationForm, setShowStationForm] = useState(false);
  const [stationName, setStationName] = useState("");
  const [stationLocation, setStationLocation] = useState("");
  const [loading, setLoading] = useState(false);
  const [creatingStation, setCreatingStation] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const remainingUsers = plan ? Math.max(plan.maxUsers - usedUsers, 0) : 0;
  const canCreateStation = plan
    && stationCreationPlans.includes(plan.name.trim().toUpperCase())
    && stations.length < plan.maxStations;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const result = await createCompanyUser({ name, phone, password, role, stationId });
      if (!result.success) {
        setError(result.error || "Erreur lors de la création du compte.");
        return;
      }

      setName("");
      setPhone("");
      setPassword("");
      setSuccess("Compte créé. La connexion se fait avec le numéro de téléphone et le mot de passe.");
      router.refresh();
    } catch (submitError) {
      console.error("Failed to create company user", submitError);
      setError(submitError instanceof Error ? submitError.message : "Erreur lors de la création du compte.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateStation() {
    setError("");
    setSuccess("");
    setCreatingStation(true);
    try {
      const result = await createControllerStation({ name: stationName, location: stationLocation });
      if (!result.success) {
        setError(result.error || "Erreur lors de la création de la station.");
        return;
      }

      setStationId(result.stationId);
      setStationName("");
      setStationLocation("");
      setShowStationForm(false);
      setSuccess("Station créée et sélectionnée pour le compte.");
      router.refresh();
    } catch (submitError) {
      console.error("Failed to create controller station", submitError);
      setError(submitError instanceof Error ? submitError.message : "Erreur lors de la création de la station.");
    } finally {
      setCreatingStation(false);
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-black tracking-tight text-neutral-900">Gestion des comptes</h1>
        <p className="mt-1 font-medium text-neutral-500">Créez les accès gérant et pompiste de votre entreprise.</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <form onSubmit={handleSubmit} className="space-y-5 rounded-[2rem] border border-neutral-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-orange-50 p-3 text-orange-600"><UserPlus className="h-5 w-5" /></div>
            <div>
              <h2 className="font-black text-neutral-900">Créer un compte</h2>
              <p className="text-xs text-neutral-500">L’identifiant de connexion est le numéro de téléphone.</p>
            </div>
          </div>

          {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm font-bold text-rose-700">{error}</p>}
          {success && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700">{success}</p>}

          <label className="block space-y-2">
            <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Nom complet</span>
            <input required value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-neutral-200 px-4 py-3 outline-none focus:border-orange-500" />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Téléphone / identifiant</span>
              <input required type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="w-full rounded-xl border border-neutral-200 px-4 py-3 outline-none focus:border-orange-500" />
            </label>
            <label className="block space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Rôle</span>
              <select value={role} onChange={(event) => setRole(event.target.value)} className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 outline-none focus:border-orange-500">
                {roles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
          </div>

          {role !== "PDG" && (
            <label className="block space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Station</span>
              <select required value={stationId} onChange={(event) => setStationId(event.target.value)} className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 outline-none focus:border-orange-500">
                {stations.map((station) => <option key={station.id} value={station.id}>{station.name}</option>)}
              </select>
            </label>
          )}

          {canCreateStation && (
            <div className="space-y-3 rounded-2xl border border-orange-100 bg-orange-50/50 p-4">
              {!showStationForm ? (
                <button
                  type="button"
                  onClick={() => setShowStationForm(true)}
                  className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-orange-700 hover:text-orange-800"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter une station
                </button>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-sm font-black text-neutral-900">
                    <Building2 className="h-4 w-4 text-orange-600" />
                    Nouvelle station
                  </div>
                  <label className="block space-y-2">
                    <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Nom de la station</span>
                    <input value={stationName} onChange={(event) => setStationName(event.target.value)} className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 outline-none focus:border-orange-500" />
                  </label>
                  <label className="block space-y-2">
                    <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Adresse / localisation (facultatif)</span>
                    <input value={stationLocation} onChange={(event) => setStationLocation(event.target.value)} className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 outline-none focus:border-orange-500" />
                  </label>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleCreateStation}
                      disabled={creatingStation || !stationName.trim()}
                      className="flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {creatingStation ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      Créer la station
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowStationForm(false)}
                      disabled={creatingStation}
                      className="rounded-xl border border-neutral-200 bg-white px-4 py-3 text-xs font-black uppercase tracking-wider text-neutral-600"
                    >
                      Annuler
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          <label className="block space-y-2">
            <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Mot de passe (8 caractères minimum)</span>
            <input required type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-neutral-200 px-4 py-3 outline-none focus:border-orange-500" />
          </label>

          <button
            type="submit"
            disabled={loading || !plan || remainingUsers === 0 || (role !== "PDG" && stations.length === 0)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-5 py-4 text-xs font-black uppercase tracking-widest text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Créer le compte
          </button>
        </form>

        <aside className="space-y-5">
          <div className="rounded-[2rem] bg-neutral-900 p-7 text-white">
            <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Forfait actuel</p>
            <p className="mt-2 text-xl font-black">{plan?.name || "Aucun abonnement valide"}</p>
            {plan && (
              <>
                <p className="mt-5 text-sm font-bold">{usedUsers} / {plan.maxUsers} comptes utilisés</p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-orange-500" style={{ width: `${Math.min(usedUsers / plan.maxUsers * 100, 100)}%` }} />
                </div>
                <p className="mt-3 text-xs text-neutral-400">{remainingUsers} compte{remainingUsers === 1 ? "" : "s"} restant{remainingUsers === 1 ? "" : "s"}. Le contrôleur est inclus dans la limite.</p>
                <p className="mt-2 text-xs text-neutral-400">{stations.length} / {plan.maxStations} stations utilisées.</p>
              </>
            )}
          </div>

          <div className="overflow-hidden rounded-[2rem] border border-neutral-100 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-neutral-100 p-5">
              <Users className="h-5 w-5 text-orange-600" />
              <h2 className="font-black text-neutral-900">Comptes de l'entreprise</h2>
            </div>
            <div className="divide-y divide-neutral-100">
              {users.map((account) => (
                <div key={account.id} className="flex items-center justify-between gap-3 p-5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-neutral-900">{account.name}</p>
                    <p className="mt-1 text-xs text-neutral-500">{account.phone || "Pas de téléphone"}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-neutral-100 px-2.5 py-1 text-[9px] font-black uppercase text-neutral-600">{account.role}</span>
                </div>
              ))}
              {users.length === 0 && <p className="p-6 text-center text-sm text-neutral-400">Aucun compte enregistré.</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
