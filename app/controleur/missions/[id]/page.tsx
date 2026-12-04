import { getMissionById, updateMissionChecklist } from "@/app/actions/audit";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  MapPin,
  Calendar,
  CheckCircle2,
  Save,
  ArrowLeft
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface MissionPageProps {
  params: Promise<{
    id: string;
  }>;
}

function getSavedProgress(notes: string | null) {
  if (!notes) return { checkedItems: [] as string[], observations: "" };

  try {
    const parsed: unknown = JSON.parse(notes);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      const progress = parsed as { checkedItems?: unknown; observations?: unknown };
      return {
        checkedItems: Array.isArray(progress.checkedItems)
          ? progress.checkedItems.filter((item): item is string => typeof item === "string")
          : [],
        observations: typeof progress.observations === "string" ? progress.observations : notes,
      };
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }

  return { checkedItems: [] as string[], observations: notes };
}

export default async function MissionExecutionPage({ params }: MissionPageProps) {
  const { id } = await params;
  const mission = await getMissionById(id);

  if (!mission) {
    notFound();
  }
  const savedProgress = getSavedProgress(mission.notes);
  const isCompleted = mission.status === "COMPLETED";

  // Structure par défaut de la checklist si non présente
  const checklistSections = [
    {
      title: "Vérification des Index",
      items: [
        "Vérifier la cohérence des index affichés sur les pompes",
        "Comparer les index physiques avec les derniers relevés système",
        "Rechercher des signes de manipulation sur les compteurs"
      ]
    },
    {
      title: "Gestion des Stocks",
      items: [
        "Effectuer un jaugeage manuel (dip reading) des cuves",
        "Vérifier la présence d'eau dans les cuves",
        "Contrôler les registres de réception des livraisons"
      ]
    },
    {
      title: "Hygiène, Sécurité et Environnement (HSE)",
      items: [
        "Vérifier l'état et la validité des extincteurs",
        "Contrôler le port des EPI par le personnel",
        "Inspecter l'état de propreté des pistes et des sanitaires",
        "Vérifier le bon fonctionnement des séparateurs d'hydrocarbures"
      ]
    },
    {
      title: "Service Client et Opérations",
      items: [
        "Vérifier l'affichage obligatoire des prix",
        "Contrôler la propreté des uniformes",
        "Tester l'accueil et la courtoisie du personnel"
      ]
    }
  ];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/controleur/missions">
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-brand-black">Exécution de Mission</h1>
          <p className="text-slate-500">Audit terrain - {mission.station?.name}</p>
        </div>
        <div className="ml-auto flex gap-2">
            <Badge className="bg-brand-orange text-white border-none px-3 py-1 uppercase font-black text-[10px]">
                {mission.status}
            </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <form action={updateMissionChecklist.bind(null, mission.id)} className="md:col-span-2 space-y-6">
          {isCompleted && (
            <div className="rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
              Mission terminée — cette fiche est maintenant en lecture seule.
            </div>
          )}
          {checklistSections.map((section, sIdx) => (
            <Card key={sIdx} className="border-none shadow-sm rounded-[2rem] overflow-hidden">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                <CardTitle className="text-lg font-black flex items-center gap-2">
                  <div className="h-8 w-8 rounded-xl bg-brand-orange/10 flex items-center justify-center text-brand-orange">
                    {sIdx + 1}
                  </div>
                  {section.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-100">
                  {section.items.map((item, iIdx) => (
                    <div key={iIdx} className="p-4 flex items-start gap-4 hover:bg-slate-50/30 transition-colors group">
                      <div className="mt-1">
                        <input
                          type="checkbox"
                          name="checkedItems"
                          value={`${sIdx}-${iIdx}`}
                          defaultChecked={savedProgress.checkedItems.includes(`${sIdx}-${iIdx}`)}
                          disabled={isCompleted}
                          className="h-5 w-5 rounded-md border-slate-300 text-brand-orange focus:ring-brand-orange cursor-pointer"
                        />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-slate-700 leading-relaxed">{item}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}

          <Card className="border-none shadow-sm rounded-[2rem]">
            <CardHeader>
                <CardTitle className="text-lg font-black">Observations Générales</CardTitle>
            </CardHeader>
            <CardContent>
                <textarea
                    name="observations"
                    defaultValue={savedProgress.observations}
                    readOnly={isCompleted}
                    className="w-full min-h-[150px] rounded-2xl border-slate-100 bg-slate-50 p-4 text-sm focus:bg-white focus:ring-2 focus:ring-brand-orange/20 transition-all outline-none"
                    placeholder="Saisissez vos observations globales sur cette mission..."
                ></textarea>
            </CardContent>
          </Card>

          {!isCompleted && (
            <div className="flex justify-end gap-4 pb-10">
              <Button type="submit" name="intent" value="save" variant="outline" className="rounded-xl font-bold border-slate-200">
                  <Save className="mr-2 h-4 w-4" /> Enregistrer Brouillon
              </Button>
              <Button type="submit" name="intent" value="complete" className="bg-brand-orange hover:bg-orange-600 text-white font-bold rounded-xl px-8 shadow-lg shadow-brand-orange/20">
                  <CheckCircle2 className="mr-2 h-4 w-4" /> Terminer la Mission
              </Button>
            </div>
          )}
        </form>

        <div className="space-y-6">
           <Card className="border-none shadow-sm rounded-[2rem] bg-brand-black text-white">
              <CardHeader>
                <CardTitle className="text-white">Détails Mission</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-brand-orange mt-0.5" />
                    <div>
                        <p className="text-xs text-slate-400 font-bold uppercase">Station</p>
                        <p className="text-sm font-bold">{mission.station?.name}</p>
                        <p className="text-xs text-slate-500">{mission.station?.location}</p>
                    </div>
                </div>
                <div className="flex items-start gap-3">
                    <Calendar className="h-5 w-5 text-brand-orange mt-0.5" />
                    <div>
                        <p className="text-xs text-slate-400 font-bold uppercase">Planifiée le</p>
                        <p className="text-sm font-bold">
                            {format(new Date(mission.scheduledAt), "dd MMMM yyyy", { locale: fr })}
                        </p>
                        <p className="text-xs text-slate-500">à {format(new Date(mission.scheduledAt), "HH:mm")}</p>
                    </div>
                </div>
                <div className="flex items-start gap-3">
                    <ClipboardList className="h-5 w-5 text-brand-orange mt-0.5" />
                    <div>
                        <p className="text-xs text-slate-400 font-bold uppercase">Type d'Audit</p>
                        <p className="text-sm font-bold">{mission.type}</p>
                    </div>
                </div>
              </CardContent>
           </Card>

           <Card className="border-none shadow-sm rounded-[2rem]">
                <CardHeader>
                    <CardTitle className="text-lg font-black">Aide-Mémoire</CardTitle>
                    <CardDescription>Points critiques à ne pas oublier</CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-slate-600 space-y-3">
                    <div className="flex gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-brand-orange mt-1.5 flex-shrink-0"></div>
                        <p>Toujours porter votre badge de contrôleur visible.</p>
                    </div>
                    <div className="flex gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-brand-orange mt-1.5 flex-shrink-0"></div>
                        <p>Prendre des photos nettes de chaque anomalie détectée.</p>
                    </div>
                    <div className="flex gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-brand-orange mt-1.5 flex-shrink-0"></div>
                        <p>Ne pas interférer avec le service client en cours.</p>
                    </div>
                </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}
