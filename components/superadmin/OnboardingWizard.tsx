"use client";

import { useState } from "react";
import {
  Building2,
  MapPin,
  User,
  Mail,
  Phone,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Loader2,
  X,
  Plus
} from "lucide-react";
import { onboardCompany } from "@/app/actions/superadmin";
import { Button } from "@/components/ui/button";

interface OnboardingWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function OnboardingWizard({ isOpen, onClose, onSuccess }: OnboardingWizardProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    company: { name: "", email: "", phone: "", address: "", nif: "" },
    station: { name: "", location: "" },
    admin: { name: "", email: "", phone: "" },
  });

  if (!isOpen) return null;

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  async function handleSubmit() {
    setLoading(true);
    try {
      const result = await onboardCompany(formData);
      if (result.success) {
        onSuccess();
        onClose();
      } else {
        alert(result.error);
      }
    } catch (error) {
      alert("Erreur lors de l'onboarding");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-8 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
          <div>
            <h2 className="text-2xl font-black text-neutral-900 tracking-tight">Onboarding Client</h2>
            <p className="text-neutral-500 text-xs font-bold uppercase mt-1 tracking-widest">Étape {step} sur 3</p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white rounded-2xl transition-colors shadow-sm">
            <X className="h-5 w-5 text-neutral-400" />
          </button>
        </div>

        <div className="p-8">
          {/* Progress Bar */}
          <div className="flex gap-2 mb-10">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-1.5 flex-1 rounded-full transition-all ${
                  s <= step ? "bg-orange-600" : "bg-neutral-100"
                }`}
              />
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-10 w-10 rounded-xl bg-orange-600 flex items-center justify-center text-white">
                  <Building2 className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-black text-neutral-900">Informations Entreprise</h3>
              </div>
              <div className="space-y-4">
                <input
                  placeholder="Nom de l'Entreprise"
                  className="w-full px-6 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold"
                  value={formData.company.name}
                  onChange={(e) => setFormData({ ...formData, company: { ...formData.company, name: e.target.value } })}
                />
                <div className="grid grid-cols-2 gap-4">
                  <input
                    placeholder="Email Contact"
                    className="px-6 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold"
                    value={formData.company.email}
                    onChange={(e) => setFormData({ ...formData, company: { ...formData.company, email: e.target.value } })}
                  />
                  <input
                    placeholder="Téléphone"
                    className="px-6 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold"
                    value={formData.company.phone}
                    onChange={(e) => setFormData({ ...formData, company: { ...formData.company, phone: e.target.value } })}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-10 w-10 rounded-xl bg-orange-600 flex items-center justify-center text-white">
                  <MapPin className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-black text-neutral-900">Première Station</h3>
              </div>
              <div className="space-y-4">
                <input
                  placeholder="Nom de la Station"
                  className="w-full px-6 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold"
                  value={formData.station.name}
                  onChange={(e) => setFormData({ ...formData, station: { ...formData.station, name: e.target.value } })}
                />
                <input
                  placeholder="Localisation (Ville, Quartier)"
                  className="w-full px-6 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold"
                  value={formData.station.location}
                  onChange={(e) => setFormData({ ...formData, station: { ...formData.station, location: e.target.value } })}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-10 w-10 rounded-xl bg-orange-600 flex items-center justify-center text-white">
                  <User className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-black text-neutral-900">Administrateur (PDG)</h3>
              </div>
              <div className="space-y-4">
                <input
                  placeholder="Nom Complet"
                  className="w-full px-6 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold"
                  value={formData.admin.name}
                  onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, name: e.target.value } })}
                />
                <div className="grid grid-cols-2 gap-4">
                  <input
                    placeholder="Email"
                    className="px-6 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold"
                    value={formData.admin.email}
                    onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, email: e.target.value } })}
                  />
                  <input
                    placeholder="Téléphone"
                    className="px-6 py-4 bg-neutral-50 border-2 border-neutral-50 rounded-2xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-bold"
                    value={formData.admin.phone}
                    onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, phone: e.target.value } })}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-4 mt-12">
            {step > 1 ? (
              <button
                onClick={prevStep}
                className="flex-1 py-4 px-6 border-2 border-neutral-100 rounded-2xl text-[10px] font-black text-neutral-400 hover:bg-neutral-50 transition-all uppercase tracking-widest flex items-center justify-center gap-2"
              >
                <ChevronLeft className="h-4 w-4" /> Retour
              </button>
            ) : (
              <button
                onClick={onClose}
                className="flex-1 py-4 px-6 border-2 border-neutral-100 rounded-2xl text-[10px] font-black text-neutral-400 hover:bg-neutral-50 transition-all uppercase tracking-widest"
              >
                Annuler
              </button>
            )}

            {step < 3 ? (
              <button
                onClick={nextStep}
                className="flex-[2] py-4 px-6 bg-[#171717] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-orange-600 transition-all shadow-xl shadow-neutral-900/10 flex items-center justify-center gap-2"
              >
                Suivant <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-[2] py-4 px-6 bg-orange-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-orange-700 transition-all shadow-xl shadow-orange-900/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><CheckCircle2 className="h-4 w-4" /> Finaliser l'Onboarding</>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
