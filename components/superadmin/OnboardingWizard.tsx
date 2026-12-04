"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { getActiveSubscriptionPlans, onboardCompany } from "@/app/actions/superadmin";

type SubscriptionPlan = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  durationDays: number;
  maxStations: number;
  maxUsers: number;
  features: string | null;
};

const billingIntervals = [
  { months: 1, label: "Chaque mois" },
  { months: 5, label: "Chaque 5 mois" },
  { months: 12, label: "Chaque année" },
];

export function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [createdLogin, setCreatedLogin] = useState("");
  const [formData, setFormData] = useState({
    company: { name: "", phone: "", address: "", nif: "" },
    planId: "",
    billingIntervalMonths: 1,
    controller: { name: "", phone: "", password: "" },
  });

  useEffect(() => {
    getActiveSubscriptionPlans()
      .then((availablePlans) => {
        setPlans(availablePlans);
        if (availablePlans[0]) {
          setFormData((current) => ({ ...current, planId: availablePlans[0].id }));
        }
      })
      .catch((loadError) => {
        console.error("Failed to load subscription plans", loadError);
        setError("Impossible de charger les formules d'abonnement.");
      })
      .finally(() => setLoadingPlans(false));
  }, []);

  const selectedPlan = plans.find((plan) => plan.id === formData.planId);
  const monthlyPrice = selectedPlan
    ? Number(selectedPlan.price) * 30 / selectedPlan.durationDays
    : 0;
  const totalPrice = useMemo(
    () => Math.round(monthlyPrice * formData.billingIntervalMonths),
    [monthlyPrice, formData.billingIntervalMonths],
  );

  function goToNextStep() {
    setError("");
    if (step === 1 && (!formData.company.name.trim() || !formData.company.phone.trim() || !formData.company.address.trim() || !formData.company.nif.trim())) {
      setError("Renseignez le nom, le téléphone, l'adresse et le numéro IFU/NIF de l'entreprise.");
      return;
    }
    if (step === 2 && !selectedPlan) {
      setError("Sélectionnez une formule d'abonnement active.");
      return;
    }
    setStep((current) => current + 1);
  }

  async function submitOnboarding() {
    setError("");
    if (!formData.controller.name.trim() || !formData.controller.phone.trim() || !formData.controller.password) {
      setError("Renseignez le nom, le numéro et le mot de passe du contrôleur.");
      return;
    }
    if (formData.controller.password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (!selectedPlan) {
      setError("La formule sélectionnée n'est plus disponible.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await onboardCompany(formData);
      if (!result.success || !result.controllerPhone) {
        setError(result.error || "Erreur lors de l'enregistrement de l'entreprise.");
        return;
      }

      setCreatedLogin(result.controllerPhone);
      setStep(4);
      router.refresh();
    } catch (submitError) {
      console.error("Company onboarding failed", submitError);
      setError(submitError instanceof Error ? submitError.message : "Erreur lors de l'enregistrement de l'entreprise.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <button
        type="button"
        onClick={() => router.push("/superadmin/companies")}
        className="flex items-center gap-2 text-sm font-bold text-neutral-500 hover:text-neutral-900"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux entreprises
      </button>

      <section className="overflow-hidden rounded-[2.5rem] border border-neutral-100 bg-white shadow-sm">
        <header className="border-b border-neutral-100 bg-neutral-50/50 p-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-neutral-900">Nouvelle entreprise</h1>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-neutral-500">
                {step < 4 ? `Étape ${step} sur 3` : "Inscription terminée"}
              </p>
            </div>
            {step < 4 && (
              <div className="hidden items-center gap-2 sm:flex">
                {[1, 2, 3].map((currentStep) => (
                  <span
                    key={currentStep}
                    className={`h-2 w-12 rounded-full ${currentStep <= step ? "bg-orange-600" : "bg-neutral-200"}`}
                  />
                ))}
              </div>
            )}
          </div>
        </header>

        <div className="space-y-8 p-6 sm:p-8">
          {error && (
            <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-700">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-orange-600 p-3 text-white"><Building2 className="h-5 w-5" /></div>
                <div>
                  <h2 className="font-black text-neutral-900">Informations de l'entreprise</h2>
                  <p className="text-sm text-neutral-500">Coordonnées du siège social et identification fiscale.</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 sm:col-span-2">
                  <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Nom de l'entreprise</span>
                  <input
                    required
                    value={formData.company.name}
                    onChange={(event) => setFormData((current) => ({ ...current, company: { ...current.company, name: event.target.value } }))}
                    placeholder="Nom légal de l'entreprise"
                    className="w-full rounded-2xl border-2 border-neutral-100 bg-neutral-50 px-5 py-4 font-bold outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-2">
                  <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Numéro de téléphone</span>
                  <span className="relative block">
                    <Phone className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                    <input
                      required
                      type="tel"
                      value={formData.company.phone}
                      onChange={(event) => setFormData((current) => ({ ...current, company: { ...current.company, phone: event.target.value } }))}
                      placeholder="+223 ..."
                      className="w-full rounded-2xl border-2 border-neutral-100 bg-neutral-50 py-4 pl-11 pr-4 font-bold outline-none focus:border-orange-500"
                    />
                  </span>
                </label>
                <label className="space-y-2">
                  <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Numéro IFU / NIF</span>
                  <input
                    required
                    value={formData.company.nif}
                    onChange={(event) => setFormData((current) => ({ ...current, company: { ...current.company, nif: event.target.value } }))}
                    placeholder="Identifiant fiscal"
                    className="w-full rounded-2xl border-2 border-neutral-100 bg-neutral-50 px-5 py-4 font-bold outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-2 sm:col-span-2">
                  <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Adresse du siège social</span>
                  <span className="relative block">
                    <MapPin className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                    <input
                      required
                      value={formData.company.address}
                      onChange={(event) => setFormData((current) => ({ ...current, company: { ...current.company, address: event.target.value } }))}
                      placeholder="Ville, quartier, rue..."
                      className="w-full rounded-2xl border-2 border-neutral-100 bg-neutral-50 py-4 pl-11 pr-4 font-bold outline-none focus:border-orange-500"
                    />
                  </span>
                </label>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-orange-600 p-3 text-white"><CreditCard className="h-5 w-5" /></div>
                <div>
                  <h2 className="font-black text-neutral-900">Formule et facturation</h2>
                  <p className="text-sm text-neutral-500">Choisissez une offre puis sa fréquence de paiement.</p>
                </div>
              </div>

              {loadingPlans ? (
                <div className="flex items-center justify-center gap-3 py-12 text-sm font-bold text-neutral-400">
                  <Loader2 className="h-5 w-5 animate-spin" /> Chargement des formules...
                </div>
              ) : plans.length === 0 ? (
                <p className="rounded-2xl bg-amber-50 p-5 text-sm font-bold text-amber-700">Aucune formule active n'est disponible.</p>
              ) : (
                <>
                  <div className="grid gap-4 md:grid-cols-3">
                    {plans.map((plan) => (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setFormData((current) => ({ ...current, planId: plan.id }))}
                        className={`rounded-2xl border-2 p-5 text-left transition-colors ${formData.planId === plan.id ? "border-orange-500 bg-orange-50/50" : "border-neutral-100 hover:border-neutral-300"}`}
                      >
                        <span className="text-xs font-black uppercase tracking-widest text-neutral-500">{plan.name}</span>
                        <span className="mt-3 block text-xl font-black text-neutral-900">
                          {Number(plan.price).toLocaleString("fr-FR")} <span className="text-xs">FCFA</span>
                        </span>
                        <span className="mt-1 block text-[10px] font-bold uppercase text-neutral-400">
                          par {plan.durationDays} jours
                        </span>
                        <span className="mt-4 block text-xs font-bold text-neutral-600">
                          Jusqu'à {plan.maxStations} station{plan.maxStations === 1 ? "" : "s"} · {plan.maxUsers} utilisateurs
                        </span>
                        {plan.description && <span className="mt-2 block text-xs text-neutral-500">{plan.description}</span>}
                      </button>
                    ))}
                  </div>

                  <fieldset className="space-y-3">
                    <legend className="text-xs font-black uppercase tracking-widest text-neutral-500">Périodicité de paiement</legend>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {billingIntervals.map((interval) => (
                        <label
                          key={interval.months}
                          className={`cursor-pointer rounded-2xl border-2 p-4 ${formData.billingIntervalMonths === interval.months ? "border-orange-500 bg-orange-50/50" : "border-neutral-100"}`}
                        >
                          <input
                            type="radio"
                            name="billingInterval"
                            value={interval.months}
                            checked={formData.billingIntervalMonths === interval.months}
                            onChange={() => setFormData((current) => ({ ...current, billingIntervalMonths: interval.months }))}
                            className="sr-only"
                          />
                          <span className="block text-sm font-black text-neutral-900">{interval.label}</span>
                          <span className="mt-1 block text-xs font-bold text-neutral-500">
                            {selectedPlan ? `${totalPrice.toLocaleString("fr-FR")} FCFA par échéance` : "Choisissez une formule"}
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {selectedPlan && (
                    <div className="rounded-2xl bg-neutral-900 p-5 text-white">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Montant de la première échéance</p>
                          <p className="mt-1 text-xs text-neutral-300">
                            {selectedPlan.name} · {formData.billingIntervalMonths} mois · {selectedPlan.maxUsers} comptes maximum
                          </p>
                        </div>
                        <p className="whitespace-nowrap text-xl font-black text-orange-400">{totalPrice.toLocaleString("fr-FR")} FCFA</p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-orange-600 p-3 text-white"><UserRound className="h-5 w-5" /></div>
                <div>
                  <h2 className="font-black text-neutral-900">Compte du contrôleur</h2>
                  <p className="text-sm text-neutral-500">Ces identifiants seront remis au contrôleur de l'entreprise.</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 sm:col-span-2">
                  <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Nom complet</span>
                  <input
                    required
                    value={formData.controller.name}
                    onChange={(event) => setFormData((current) => ({ ...current, controller: { ...current.controller, name: event.target.value } }))}
                    placeholder="Nom et prénom"
                    className="w-full rounded-2xl border-2 border-neutral-100 bg-neutral-50 px-5 py-4 font-bold outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-2">
                  <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Numéro de téléphone / identifiant</span>
                  <input
                    required
                    type="tel"
                    value={formData.controller.phone}
                    onChange={(event) => setFormData((current) => ({ ...current, controller: { ...current.controller, phone: event.target.value } }))}
                    placeholder="+223 ..."
                    className="w-full rounded-2xl border-2 border-neutral-100 bg-neutral-50 px-5 py-4 font-bold outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-2">
                  <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Mot de passe (8 caractères minimum)</span>
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={formData.controller.password}
                    onChange={(event) => setFormData((current) => ({ ...current, controller: { ...current.controller, password: event.target.value } }))}
                    placeholder="Créer un mot de passe"
                    className="w-full rounded-2xl border-2 border-neutral-100 bg-neutral-50 px-5 py-4 font-bold outline-none focus:border-orange-500"
                  />
                </label>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-orange-50 p-5 text-sm text-orange-900">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
                <p>
                  Le contrôleur se connectera avec son numéro et ce mot de passe. Le compte du contrôleur est inclus dans la limite de{" "}
                  <strong>{selectedPlan?.maxUsers ?? 0} utilisateurs</strong> du forfait.
                </p>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="mx-auto max-w-xl space-y-6 py-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-neutral-900">Entreprise enregistrée</h2>
                <p className="mt-2 text-sm text-neutral-500">Transmettez ces identifiants au contrôleur. Le mot de passe ne sera plus affiché après fermeture.</p>
              </div>
              <div className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-left">
                <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Identifiant de connexion</p>
                <p className="text-lg font-black text-neutral-900">{createdLogin}</p>
                <p className="pt-2 text-xs font-black uppercase tracking-widest text-neutral-400">Mot de passe temporaire</p>
                <p className="break-all font-mono text-lg font-bold text-neutral-900">{formData.controller.password}</p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/superadmin/companies")}
                className="w-full rounded-2xl bg-neutral-900 px-6 py-4 text-xs font-black uppercase tracking-widest text-white hover:bg-orange-600"
              >
                Retour aux entreprises
              </button>
            </div>
          )}

          {step < 4 && (
            <div className="flex gap-3 border-t border-neutral-100 pt-6">
              <button
                type="button"
                onClick={() => step === 1 ? router.push("/superadmin/companies") : setStep((current) => current - 1)}
                className="flex-1 rounded-2xl border-2 border-neutral-100 px-5 py-4 text-xs font-black uppercase tracking-widest text-neutral-500 hover:bg-neutral-50"
              >
                {step === 1 ? "Annuler" : <><ChevronLeft className="mr-1 inline h-4 w-4" /> Retour</>}
              </button>
              {step < 3 ? (
                <button
                  type="button"
                  disabled={step === 2 && (loadingPlans || plans.length === 0)}
                  onClick={goToNextStep}
                  className="flex-[2] rounded-2xl bg-neutral-900 px-5 py-4 text-xs font-black uppercase tracking-widest text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  Suivant <ChevronRight className="ml-1 inline h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={submitOnboarding}
                  disabled={submitting}
                  className="flex-[2] rounded-2xl bg-orange-600 px-5 py-4 text-xs font-black uppercase tracking-widest text-white hover:bg-orange-700 disabled:opacity-50"
                >
                  {submitting ? <><Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> Enregistrement...</> : "Enregistrer l'entreprise"}
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
