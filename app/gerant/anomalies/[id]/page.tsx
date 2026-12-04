import { getAnomalyById, submitExplanationResponse } from "@/app/actions/audit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  MessageSquare,
  Send,
  User,
  MapPin,
  AlertTriangle,
  History,
  FileText,
  ChevronLeft
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function ManagerAnomalyDetailPage({ params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user || user.role !== "GERANT" || !user.companyId || !user.stationId) redirect("/login");
  const userId = user.id;

  const anomaly = await getAnomalyById(params.id);

  if (!anomaly) {
    notFound();
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <Link href="/gerant/anomalies" className="flex items-center text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-brand-orange mb-4 transition-colors">
          <ChevronLeft className="mr-1 h-4 w-4" /> Retour aux anomalies
        </Link>
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-black text-brand-black tracking-tight flex items-center gap-3">
            Anomalie #{anomaly.id.slice(0, 8)}
            <Badge className={`${anomaly.severity === 'CRITICAL' ? 'bg-red-500' : 'bg-brand-orange'} text-white rounded-full px-3 py-0.5 text-[10px] font-black uppercase tracking-widest border-none shadow-lg shadow-brand-orange/20`}>
              {anomaly.severity}
            </Badge>
          </h1>
          <Badge className="bg-orange-50 text-brand-orange border-brand-orange/30 font-black uppercase tracking-widest text-[10px] px-3 py-1 rounded-full">{anomaly.status}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <Card className="rounded-[2rem] border-gray-100 shadow-xl overflow-hidden">
            <CardHeader className="bg-brand-black text-white p-6">
              <CardTitle className="text-lg font-black uppercase tracking-tight">Détails de l'incident</CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              <div className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                <p className="text-gray-800 font-medium leading-relaxed">{anomaly.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-8">
                <div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Catégorie</p>
                   <p className="font-bold text-brand-black text-sm">{anomaly.category}</p>
                </div>
                <div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Type</p>
                   <p className="font-bold text-brand-black text-sm">{anomaly.type}</p>
                </div>
                <div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Détecté le</p>
                   <p className="font-bold text-brand-black text-sm">{format(new Date(anomaly.detectedAt), "dd MMMM yyyy", { locale: fr })}</p>
                </div>
                <div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">Par</p>
                   <p className="font-bold text-brand-black text-sm">{anomaly.detectedBy.name}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-orange-100 shadow-xl overflow-hidden">
            <CardHeader className="bg-brand-black text-white p-6">
              <CardTitle className="text-lg flex items-center gap-2 font-black uppercase tracking-tight">
                <MessageSquare className="h-5 w-5 text-brand-orange" />
                Répondre au contrôleur
              </CardTitle>
              <CardDescription className="text-gray-400 font-medium">Fournissez une explication détaillée pour résoudre cette anomalie</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
               {anomaly.explanations.map((exp: any) => (
                 <div key={exp.id} className="space-y-6">
                    <div className="bg-orange-50/50 p-6 rounded-3xl border border-orange-100">
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-[10px] font-black text-brand-orange uppercase tracking-widest">Question du Contrôleur</span>
                            <span className="text-[10px] font-bold text-gray-400">{format(new Date(exp.createdAt), "dd/MM HH:mm")}</span>
                        </div>
                        <p className="text-sm font-bold text-brand-black leading-relaxed">{exp.question}</p>
                    </div>

                    {exp.responses.map((resp: any) => (
                        <div key={resp.id} className="flex justify-end">
                            <div className="bg-brand-black text-white p-6 rounded-3xl rounded-tr-none max-w-[90%] shadow-xl">
                                <p className="text-sm font-medium leading-relaxed">{resp.response}</p>
                                <p className="text-[9px] text-gray-500 mt-4 text-right font-black uppercase tracking-widest">Envoyé le {format(new Date(resp.createdAt), "dd/MM à HH:mm")}</p>
                            </div>
                        </div>
                    ))}

                    {exp.responses.length === 0 && (
                        <div className="pt-2">
                            <form action={async (formData: FormData) => {
                                "use server";
                                const response = formData.get("response") as string;
                                if (response) {
                                    await submitExplanationResponse({
                                        requestId: exp.id,
                                        userId: userId,
                                        response: response
                                    });
                                }
                            }} className="space-y-4">
                                <textarea
                                    name="response"
                                    placeholder="Saisissez votre explication ici..."
                                    className="flex min-h-[150px] w-full rounded-3xl border border-gray-100 bg-gray-50 px-6 py-4 text-sm shadow-inner focus:outline-none focus:ring-2 focus:ring-brand-orange font-medium"
                                    required
                                />
                                <div className="flex justify-end gap-3">
                                    <Button variant="outline" type="button" className="rounded-2xl font-bold border-gray-200 text-gray-500 px-6">Joindre un justificatif</Button>
                                    <Button type="submit" className="bg-brand-orange hover:bg-brand-orange/90 text-white rounded-2xl px-8 font-black shadow-lg shadow-brand-orange/20">
                                        <Send className="mr-2 h-4 w-4" /> Envoyer la réponse
                                    </Button>
                                </div>
                            </form>
                        </div>
                    )}
                 </div>
               ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
            <Card className="rounded-[2rem] border-gray-100 shadow-xl overflow-hidden">
                <CardHeader className="p-6 pb-2">
                    <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Importance</CardTitle>
                </CardHeader>
                <CardContent className="p-6 pt-2">
                    <p className="text-sm font-medium text-gray-500 mb-6 leading-relaxed">
                        Les anomalies non résolues impactent négativement le score de conformité de votre station.
                    </p>
                    <div className="flex flex-col gap-4">
                        <div className="flex justify-between items-center py-2 border-b border-gray-50">
                            <span className="text-xs font-bold text-gray-400">Statut</span>
                            <span className="text-sm font-black text-brand-black">{anomaly.status}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-gray-50">
                            <span className="text-xs font-bold text-gray-400">Criticité</span>
                            <span className={`text-sm font-black uppercase tracking-tighter ${anomaly.severity === 'CRITICAL' ? 'text-red-600' : 'text-brand-orange'}`}>{anomaly.severity}</span>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
