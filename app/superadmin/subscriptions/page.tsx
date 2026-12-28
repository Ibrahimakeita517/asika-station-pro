"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit2,
  Layers,
  Loader2,
  Package,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createSubscriptionPlan,
  deleteSubscriptionPlan,
  getSubscriptionPlans,
  updateSubscriptionPlan,
} from "@/app/actions/superadmin";
import { toast } from "sonner";

type SubscriptionPlan = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  durationDays: number;
  maxStations: number;
  maxUsers: number;
  features: string | null;
  status: "ACTIVE" | "INACTIVE";
};

type SubscriptionPlanInput = {
  name: string;
  description: string;
  price: number;
  durationDays: number;
  maxStations: number;
  maxUsers: number;
  features: string;
  status: "ACTIVE" | "INACTIVE";
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Une erreur est survenue.";
}

export default function SubscriptionsPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);

  useEffect(() => {
    void loadPlans();
  }, []);

  async function loadPlans() {
    try {
      setLoading(true);
      setPlans(await getSubscriptionPlans());
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function openCreateForm() {
    setEditingPlan(null);
    setFormOpen(true);
  }

  function openEditForm(plan: SubscriptionPlan) {
    setEditingPlan(plan);
    setFormOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);

    const formData = new FormData(event.currentTarget);
    const status = formData.get("status");
    if (status !== "ACTIVE" && status !== "INACTIVE") {
      toast.error("Le statut sélectionné est invalide.");
      setSaving(false);
      return;
    }

    const data: SubscriptionPlanInput = {
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
      price: Number(formData.get("price")),
      durationDays: Number(formData.get("durationDays")),
      maxStations: Number(formData.get("maxStations")),
      maxUsers: Number(formData.get("maxUsers")),
      features: String(formData.get("features") ?? ""),
      status: status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
    };

    try {
      if (editingPlan) {
        await updateSubscriptionPlan(editingPlan.id, data);
        toast.success("Formule modifiée avec succès.");
      } else {
        await createSubscriptionPlan(data);
        toast.success("Formule créée avec succès.");
      }

      setFormOpen(false);
      setEditingPlan(null);
      await loadPlans();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(plan: SubscriptionPlan) {
    if (!window.confirm(`Supprimer la formule « ${plan.name} » ?`)) return;

    setDeletingPlanId(plan.id);
    try {
      await deleteSubscriptionPlan(plan.id);
      toast.success("Formule supprimée avec succès.");
      await loadPlans();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeletingPlanId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight">FORMULES D&apos;ABONNEMENT</h1>
          <p className="text-neutral-500 font-medium mt-1">Gérez les offres et les tarifs de la plateforme</p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="flex items-center gap-2 px-6 py-4 text-xs font-black text-white bg-orange-600 rounded-2xl hover:bg-orange-700 transition-all shadow-lg shadow-orange-900/20 uppercase tracking-widest"
        >
          <Plus className="h-4 w-4" />
          Créer une Formule
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map((index) => (
            <div key={index} className="h-80 bg-white rounded-[2.5rem] animate-pulse border border-neutral-100 shadow-sm" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-3xl border border-neutral-100 bg-white p-12 text-center text-sm font-bold text-neutral-500">
          Aucune formule disponible. Créez votre première formule.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {plans.map((plan) => (
            <div key={plan.id} className="bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden flex flex-col group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="p-8 border-b border-neutral-50">
                <div className="flex justify-between items-start mb-6">
                  <div className="p-4 bg-orange-50 rounded-2xl text-orange-600 shadow-sm">
                    <Package className="h-6 w-6" />
                  </div>
                  <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
                    plan.status === "ACTIVE" ? "bg-orange-600 text-white border-orange-600" : "bg-neutral-100 text-neutral-400 border-neutral-200"
                  }`}>
                    {plan.status === "ACTIVE" ? "Active" : "Inactive"}
                  </span>
                </div>
                <h3 className="text-xl font-black text-neutral-900 uppercase tracking-tight">{plan.name}</h3>
                <p className="text-[10px] text-neutral-400 font-bold mt-2 uppercase tracking-wider line-clamp-2">{plan.description}</p>
              </div>

              <div className="p-8 flex-1 space-y-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-neutral-900">{Number(plan.price).toLocaleString("fr-FR")}</span>
                  <span className="text-neutral-400 font-black text-[10px] uppercase tracking-widest">FCFA / {plan.durationDays}j</span>
                </div>

                <ul className="space-y-4">
                  <li className="flex items-center gap-3 text-xs font-black text-neutral-600 uppercase tracking-tight">
                    <Layers className="h-4 w-4 text-orange-600" />
                    Max {plan.maxStations} stations
                  </li>
                  <li className="flex items-center gap-3 text-xs font-black text-neutral-600 uppercase tracking-tight">
                    <Layers className="h-4 w-4 text-orange-600" />
                    Max {plan.maxUsers} utilisateurs
                  </li>
                  {plan.features?.split(",").filter((feature) => feature.trim()).map((feature, index) => (
                    <li key={index} className="flex items-center gap-3 text-xs font-black text-neutral-600 uppercase tracking-tight">
                      <CheckCircle2 className="h-4 w-4 text-orange-600" />
                      {feature.trim()}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 bg-neutral-50 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => openEditForm(plan)}
                  className="flex-1 flex items-center justify-center gap-2 py-4 px-6 bg-white border border-neutral-200 rounded-2xl text-[10px] font-black text-neutral-900 hover:bg-[#171717] hover:text-white hover:border-[#171717] transition-all uppercase tracking-widest"
                >
                  <Edit2 className="h-4 w-4" />
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(plan)}
                  disabled={deletingPlanId === plan.id}
                  aria-label={`Supprimer la formule ${plan.name}`}
                  className="p-4 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all border border-transparent hover:border-red-100 disabled:opacity-50"
                >
                  {deletingPlanId === plan.id
                    ? <Loader2 className="h-4 w-4 animate-spin" />
                    : <Trash2 className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={openCreateForm}
            className="border-4 border-dashed border-neutral-100 rounded-[2.5rem] p-8 flex flex-col items-center justify-center gap-6 text-neutral-300 hover:text-orange-600 hover:border-orange-100 hover:bg-orange-50/30 transition-all group min-h-[400px]"
          >
            <div className="p-6 bg-neutral-50 rounded-full group-hover:bg-orange-100 transition-colors shadow-inner">
              <Plus className="h-10 w-10" />
            </div>
            <span className="text-sm font-black uppercase tracking-[0.2em]">Nouvelle formule</span>
          </button>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="subscription-plan-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-5">
              <h2 id="subscription-plan-title" className="text-lg font-black text-neutral-900">
                {editingPlan ? "Modifier la formule" : "Créer une formule"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={saving}
                aria-label="Fermer"
                className="rounded-xl p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form key={editingPlan?.id ?? "new-plan"} onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label htmlFor="plan-name" className="mb-1.5 block text-sm font-bold text-neutral-700">Nom de la formule</label>
                <input
                  id="plan-name"
                  name="name"
                  required
                  maxLength={120}
                  defaultValue={editingPlan?.name ?? ""}
                  placeholder="Ex. Professionnelle"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label htmlFor="plan-description" className="mb-1.5 block text-sm font-bold text-neutral-700">Description</label>
                <textarea
                  id="plan-description"
                  name="description"
                  maxLength={1000}
                  rows={2}
                  defaultValue={editingPlan?.description ?? ""}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="plan-price" className="mb-1.5 block text-sm font-bold text-neutral-700">Prix (FCFA)</label>
                  <input
                    id="plan-price"
                    name="price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    defaultValue={editingPlan?.price ?? ""}
                    className="w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="plan-duration" className="mb-1.5 block text-sm font-bold text-neutral-700">Durée (jours)</label>
                  <input
                    id="plan-duration"
                    name="durationDays"
                    type="number"
                    min="1"
                    step="1"
                    required
                    defaultValue={editingPlan?.durationDays ?? ""}
                    className="w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="plan-stations" className="mb-1.5 block text-sm font-bold text-neutral-700">Nombre maximum de stations</label>
                  <input
                    id="plan-stations"
                    name="maxStations"
                    type="number"
                    min="1"
                    step="1"
                    required
                    defaultValue={editingPlan?.maxStations ?? ""}
                    className="w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="plan-users" className="mb-1.5 block text-sm font-bold text-neutral-700">Nombre maximum d&apos;utilisateurs</label>
                  <input
                    id="plan-users"
                    name="maxUsers"
                    type="number"
                    min="1"
                    step="1"
                    required
                    defaultValue={editingPlan?.maxUsers ?? ""}
                    className="w-full rounded-xl border border-neutral-200 px-4 py-3 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="plan-features" className="mb-1.5 block text-sm font-bold text-neutral-700">Fonctionnalités (séparées par des virgules)</label>
                <textarea
                  id="plan-features"
                  name="features"
                  maxLength={1000}
                  rows={2}
                  defaultValue={editingPlan?.features ?? ""}
                  placeholder="Rapports avancés, Support prioritaire"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label htmlFor="plan-status" className="mb-1.5 block text-sm font-bold text-neutral-700">Statut</label>
                <select
                  id="plan-status"
                  name="status"
                  defaultValue={editingPlan?.status ?? "ACTIVE"}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 border-t border-neutral-100 pt-5">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-neutral-200 px-5 py-3 text-sm font-bold text-neutral-600 hover:bg-neutral-50 disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingPlan ? "Enregistrer" : "Créer la formule"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
