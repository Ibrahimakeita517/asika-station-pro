import { Settings } from "lucide-react";
import { getPdgCompanySettings } from "@/app/actions/pdg";
import PdgSettingsForm from "@/components/pdg/PdgSettingsForm";

export const dynamic = "force-dynamic";

export default async function PdgSettingsPage() {
  const settings = await getPdgCompanySettings();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-3 text-3xl font-black tracking-tight text-brand-black">
          <Settings className="h-8 w-8 text-brand-orange" />
          Paramètres Entreprise
        </h1>
        <p className="mt-2 font-medium text-gray-500">
          Configurez les informations générales et les seuils de gestion de votre entreprise.
        </p>
      </div>
      <PdgSettingsForm initialSettings={settings} />
    </div>
  );
}
