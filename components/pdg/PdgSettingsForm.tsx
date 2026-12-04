"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Save, ShieldCheck } from "lucide-react";
import { updatePdgCompanySettings } from "@/app/actions/pdg";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PdgCompanySettings = {
  name: string;
  nif: string | null;
  address: string | null;
  currency: string;
  expenseApprovalThreshold: string;
  cashGapAlertThreshold: string;
};

type PdgSettingsFormProps = {
  initialSettings: PdgCompanySettings;
};

export default function PdgSettingsForm({ initialSettings }: PdgSettingsFormProps) {
  const router = useRouter();
  const [settings, setSettings] = useState({
    name: initialSettings.name,
    nif: initialSettings.nif || "",
    address: initialSettings.address || "",
    currency: initialSettings.currency,
    expenseApprovalThreshold: initialSettings.expenseApprovalThreshold,
    cashGapAlertThreshold: initialSettings.cashGapAlertThreshold,
  });
  const [savedSettings, setSavedSettings] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateField(field: keyof typeof settings, value: string) {
    setSettings((current) => ({ ...current, [field]: value }));
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const result = await updatePdgCompanySettings(settings);
      if (!result.success) {
        setError(result.error);
        return;
      }

      const nextSettings = {
        ...result.settings,
        nif: result.settings.nif || "",
        address: result.settings.address || "",
      };
      setSettings(nextSettings);
      setSavedSettings(nextSettings);
      setSuccess("Les paramètres de votre entreprise ont été enregistrés.");
      router.refresh();
    } catch (submitError) {
      console.error("Failed to save company settings", submitError);
      setError(submitError instanceof Error ? submitError.message : "Impossible d'enregistrer les paramètres.");
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setSettings(savedSettings);
    setError("");
    setSuccess("");
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <nav aria-label="Sections des paramètres" className="space-y-3">
        <a
          href="#general"
          className="flex items-center gap-3 rounded-2xl border-l-4 border-brand-orange bg-white p-4 text-sm font-bold text-brand-orange shadow-sm"
        >
          <Building2 className="h-5 w-5" />
          Informations générales
        </a>
        <a
          href="#thresholds"
          className="flex items-center gap-3 rounded-2xl border-l-4 border-brand-orange bg-white p-4 text-sm font-bold text-brand-orange shadow-sm"
        >
          <ShieldCheck className="h-5 w-5" />
          Sécurité et seuils
        </a>
      </nav>

      <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-2">
        {error && (
          <p role="alert" className="rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm font-bold text-rose-700">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
            {success}
          </p>
        )}

        <Card id="general" className="scroll-mt-6 overflow-hidden rounded-[2rem] border-none shadow-xl">
          <CardHeader className="bg-brand-black p-6 text-white">
            <CardTitle className="text-lg font-black uppercase tracking-tight">Identité de l'entreprise</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-6 p-8 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="company-name" className="px-1 text-[10px] font-black uppercase tracking-widest text-gray-400">
                Nom commercial
              </Label>
              <Input
                id="company-name"
                required
                maxLength={120}
                value={settings.name}
                onChange={(event) => updateField("name", event.target.value)}
                className="h-11 rounded-2xl border-gray-100 bg-gray-50 font-bold focus:ring-brand-orange"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company-nif" className="px-1 text-[10px] font-black uppercase tracking-widest text-gray-400">
                NIF (fiscal)
              </Label>
              <Input
                id="company-nif"
                maxLength={80}
                value={settings.nif}
                onChange={(event) => updateField("nif", event.target.value)}
                className="h-11 rounded-2xl border-gray-100 bg-gray-50 font-bold focus:ring-brand-orange"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company-address" className="px-1 text-[10px] font-black uppercase tracking-widest text-gray-400">
                Siège social
              </Label>
              <Input
                id="company-address"
                maxLength={300}
                value={settings.address}
                onChange={(event) => updateField("address", event.target.value)}
                className="h-11 rounded-2xl border-gray-100 bg-gray-50 font-bold focus:ring-brand-orange"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company-currency" className="px-1 text-[10px] font-black uppercase tracking-widest text-gray-400">
                Devise par défaut
              </Label>
              <select
                id="company-currency"
                value="FCFA"
                disabled
                className="h-11 w-full rounded-2xl border border-gray-100 bg-gray-50 px-4 text-sm font-bold outline-none"
              >
                <option value="FCFA">Franc CFA (XOF)</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card id="thresholds" className="scroll-mt-6 overflow-hidden rounded-[2rem] border-none shadow-xl">
          <CardHeader className="bg-brand-black p-6 text-white">
            <CardTitle className="text-lg font-black uppercase tracking-tight">Seuils de gouvernance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 p-8">
            <div className="flex flex-col gap-4 rounded-3xl border border-orange-100 bg-orange-50/50 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Label htmlFor="expense-approval-threshold" className="text-sm font-black text-brand-black">
                  Approbation PDG des dépenses
                </Label>
                <p className="mt-1 text-xs font-medium text-gray-500">
                  Une dépense atteignant ce montant sera envoyée au PDG et enregistrée après approbation.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Input
                  id="expense-approval-threshold"
                  type="number"
                  min={0}
                  max={999999999999999}
                  step="0.01"
                  required
                  value={settings.expenseApprovalThreshold}
                  onChange={(event) => updateField("expenseApprovalThreshold", event.target.value)}
                  className="w-36 rounded-xl border-orange-200 bg-white text-right font-black text-brand-orange"
                />
                <span className="text-xs font-black text-brand-orange">{settings.currency}</span>
              </div>
            </div>

            <div className="flex flex-col gap-4 rounded-3xl border border-gray-100 bg-gray-50 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Label htmlFor="cash-gap-alert-threshold" className="text-sm font-black text-brand-black">
                  Alerte d'écart de caisse
                </Label>
                <p className="mt-1 text-xs font-medium text-gray-500">
                  Une alerte PDG sera créée lorsque l'écart de caisse atteint ce montant.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Input
                  id="cash-gap-alert-threshold"
                  type="number"
                  min={0}
                  max={999999999999999}
                  step="0.01"
                  required
                  value={settings.cashGapAlertThreshold}
                  onChange={(event) => updateField("cashGapAlertThreshold", event.target.value)}
                  className="w-36 rounded-xl border-gray-200 bg-white text-right font-black text-brand-black"
                />
                <span className="text-xs font-black text-gray-500">{settings.currency}</span>
              </div>
            </div>
          </CardContent>
        </Card>
        <p className="px-2 text-xs font-medium text-gray-500">
          Tous les montants de l'entreprise restent enregistrés et affichés en FCFA (XOF).
        </p>

        <div className="flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={handleReset}
            disabled={saving}
            className="font-bold text-gray-500 hover:text-brand-black"
          >
            Annuler les modifications
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="flex h-12 gap-2 rounded-2xl bg-brand-orange px-8 font-black text-white shadow-lg shadow-brand-orange/20 hover:bg-brand-orange/90"
          >
            <Save className="h-4 w-4" />
            {saving ? "Enregistrement..." : "Enregistrer les paramètres"}
          </Button>
        </div>
      </form>
    </div>
  );
}
