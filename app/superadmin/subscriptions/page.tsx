"use client";

import { useEffect, useState } from "react";
import {
  CreditCard,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Package,
  Layers,
  ArrowRight
} from "lucide-react";
import { getSubscriptionPlans } from "@/app/actions/superadmin";

export default function SubscriptionsPage() {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlans();
  }, []);

  async function loadPlans() {
    try {
      setLoading(true);
      const data = await getSubscriptionPlans();
      setPlans(data);
    } catch (error) {
      console.error("Failed to load plans", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight">FORMULES D'ABONNEMENT</h1>
          <p className="text-neutral-500 font-medium mt-1">Gérez les offres et les tarifs de la plateforme</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-4 text-xs font-black text-white bg-orange-600 rounded-2xl hover:bg-orange-700 transition-all shadow-lg shadow-orange-900/20 uppercase tracking-widest">
          <Plus className="h-4 w-4" />
          Créer une Formule
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-80 bg-white rounded-[2.5rem] animate-pulse border border-neutral-100 shadow-sm"></div>
          ))}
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
                    plan.status === 'ACTIVE' ? 'bg-orange-600 text-white border-orange-600' : 'bg-neutral-100 text-neutral-400 border-neutral-200'
                  }`}>
                    {plan.status}
                  </span>
                </div>
                <h3 className="text-xl font-black text-neutral-900 uppercase tracking-tight">{plan.name}</h3>
                <p className="text-[10px] text-neutral-400 font-bold mt-2 uppercase tracking-wider line-clamp-2">{plan.description}</p>
              </div>

              <div className="p-8 flex-1 space-y-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-neutral-900">{parseFloat(plan.price).toLocaleString()}</span>
                  <span className="text-neutral-400 font-black text-[10px] uppercase tracking-widest">FCFA / {plan.durationDays}j</span>
                </div>

                <ul className="space-y-4">
                  <li className="flex items-center gap-3 text-xs font-black text-neutral-600 uppercase tracking-tight">
                    <Layers className="h-4 w-4 text-orange-600" />
                    Max {plan.maxStations} Stations
                  </li>
                  <li className="flex items-center gap-3 text-xs font-black text-neutral-600 uppercase tracking-tight">
                    <Layers className="h-4 w-4 text-orange-600" />
                    Max {plan.maxUsers} Utilisateurs
                  </li>
                  {plan.features?.split(',').map((feature: string, idx: number) => (
                    <li key={idx} className="flex items-center gap-3 text-xs font-black text-neutral-600 uppercase tracking-tight">
                      <CheckCircle2 className="h-4 w-4 text-orange-600" />
                      {feature.trim()}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 bg-neutral-50 flex items-center gap-3">
                <button className="flex-1 flex items-center justify-center gap-2 py-4 px-6 bg-white border border-neutral-200 rounded-2xl text-[10px] font-black text-neutral-900 hover:bg-[#171717] hover:text-white hover:border-[#171717] transition-all uppercase tracking-widest">
                  <Edit2 className="h-4 w-4" />
                  Modifier
                </button>
                <button className="p-4 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all border border-transparent hover:border-red-100">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          <button className="border-4 border-dashed border-neutral-100 rounded-[2.5rem] p-8 flex flex-col items-center justify-center gap-6 text-neutral-300 hover:text-orange-600 hover:border-orange-100 hover:bg-orange-50/30 transition-all group min-h-[400px]">
            <div className="p-6 bg-neutral-50 rounded-full group-hover:bg-orange-100 transition-colors shadow-inner">
              <Plus className="h-10 w-10" />
            </div>
            <span className="text-sm font-black uppercase tracking-[0.2em]">Nouvelle formule</span>
          </button>
        </div>
      )}
    </div>
  );
}
