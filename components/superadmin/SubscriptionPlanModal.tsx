"use client";

import { useState, useEffect } from "react";
import { X, ShieldCheck, DollarSign, Calendar, Landmark, Users, List, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { createSubscriptionPlan, updateSubscriptionPlan } from "@/app/actions/superadmin";

interface SubscriptionPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  plan?: any; // If provided, we're in edit mode
}

export function SubscriptionPlanModal({ isOpen, onClose, onSuccess, plan }: SubscriptionPlanModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: 0,
    durationDays: 30,
    maxStations: 1,
    maxUsers: 5,
    features: "",
    status: "ACTIVE" as "ACTIVE" | "INACTIVE",
  });

  useEffect(() => {
    if (plan) {
      setFormData({
        name: plan.name || "",
        description: plan.description || "",
        price: Number(plan.price) || 0,
        durationDays: plan.durationDays || 30,
        maxStations: plan.maxStations || 1,
        maxUsers: plan.maxUsers || 5,
        features: plan.features || "",
        status: plan.status || "ACTIVE",
      });
    } else {
      setFormData({
        name: "",
        description: "",
        price: 0,
        durationDays: 30,
        maxStations: 1,
        maxUsers: 5,
        features: "",
        status: "ACTIVE",
      });
    }
  }, [plan, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (plan?.id) {
        await updateSubscriptionPlan(plan.id, formData);
      } else {
        await createSubscriptionPlan(formData);
      }
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error("Error saving plan:", error);
      alert(error.message || "Erreur lors de l'enregistrement de la formule");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 max-h-[90vh] flex flex-col">
        <div className="p-8 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
          <div>
            <h2 className="text-2xl font-black text-neutral-900 tracking-tight">
              {plan ? "Modifier la Formule" : "Nouvelle Formule"}
            </h2>
            <p className="text-neutral-500 text-xs font-bold uppercase mt-1 tracking-widest">Configuration de l'offre commerciale</p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white rounded-2xl transition-colors shadow-sm">
            <X className="h-5 w-5 text-neutral-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto">
          <div className="space-y-4">
            {/* Plan Name */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Nom de la Formule</label>
              <div className="relative">
                <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-orange-600" />
                <input
                  required
                  type="text"
                  placeholder="Ex: Business Pro, Multi-Station..."
                  className="w-full pl-12 pr-4 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold text-neutral-900"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Description courte</label>
              <textarea
                placeholder="Décrivez brièvement les avantages de cette formule..."
                rows={2}
                className="w-full px-4 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold text-neutral-900 resize-none"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            {/* Price & Duration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Tarif (FCFA)</label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                  <input
                    required
                    type="number"
                    min="0"
                    className="w-full pl-12 pr-4 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold text-neutral-900"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Durée (Jours)</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                  <input
                    required
                    type="number"
                    min="1"
                    className="w-full pl-12 pr-4 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold text-neutral-900"
                    value={formData.durationDays}
                    onChange={(e) => setFormData({ ...formData, durationDays: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>

            {/* Limits */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Max Stations</label>
                <div className="relative">
                  <Landmark className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                  <input
                    required
                    type="number"
                    min="1"
                    className="w-full pl-12 pr-4 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold text-neutral-900"
                    value={formData.maxStations}
                    onChange={(e) => setFormData({ ...formData, maxStations: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Max Utilisateurs / Station</label>
                <div className="relative">
                  <Users className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
                  <input
                    required
                    type="number"
                    min="1"
                    className="w-full pl-12 pr-4 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold text-neutral-900"
                    value={formData.maxUsers}
                    onChange={(e) => setFormData({ ...formData, maxUsers: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>

            {/* Features List */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Fonctionnalités (une par ligne)</label>
              <div className="relative">
                <List className="absolute left-4 top-6 h-4 w-4 text-neutral-400" />
                <textarea
                  placeholder="Support 24/7&#10;Alertes SMS illimitées&#10;Audit avancé..."
                  rows={4}
                  className="w-full pl-12 pr-4 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold text-neutral-900 resize-none"
                  value={formData.features}
                  onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                />
              </div>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Statut de l'offre</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, status: "ACTIVE" })}
                  className={`flex items-center justify-center gap-2 py-4 rounded-2xl border-2 transition-all font-bold ${
                    formData.status === "ACTIVE"
                      ? "bg-orange-50 border-orange-500 text-orange-600"
                      : "bg-neutral-50 border-neutral-50 text-neutral-400 hover:bg-neutral-100"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Active
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, status: "INACTIVE" })}
                  className={`flex items-center justify-center gap-2 py-4 rounded-2xl border-2 transition-all font-bold ${
                    formData.status === "INACTIVE"
                      ? "bg-red-50 border-red-500 text-red-600"
                      : "bg-neutral-50 border-neutral-50 text-neutral-400 hover:bg-neutral-100"
                  }`}
                >
                  <AlertCircle className="h-4 w-4" />
                  Inactive
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-4 sticky bottom-0 bg-white pb-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-4 px-6 border-2 border-neutral-100 rounded-2xl text-[10px] font-black text-neutral-400 hover:bg-neutral-50 transition-all uppercase tracking-widest"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-[2] py-4 px-6 bg-[#171717] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-orange-600 transition-all shadow-xl shadow-neutral-900/10 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : plan ? "Mettre à jour" : "Créer la Formule"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
