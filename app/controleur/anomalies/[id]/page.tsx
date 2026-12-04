import { getAnomalyById, updateAnomalyStatus, sendExplanationRequest } from "@/app/actions/audit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  MessageSquare,
  MoreHorizontal,
  Send,
  User,
  MapPin,
  AlertTriangle,
  History,
  FileText
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";

const SEVERITY_COLORS = {
  LOW: "bg-blue-100 text-blue-800 border-blue-200",
  MEDIUM: "bg-orange-100 text-orange-800 border-orange-200",
  HIGH: "bg-brand-orange/20 text-brand-orange border-brand-orange/30",
  CRITICAL: "bg-red-100 text-red-800 border-red-200",
};

const STATUS_LABELS: Record<string, string> = {
  NEW: "Nouveau",
  IN_ANALYSIS: "En analyse",
  EXPLANATION_REQUESTED: "Explication demandée",
  WAITING_RESPONSE: "En attente de réponse",
  RESOLVED: "Résolu",
  ESCALATED: "Escaladé",
  DISMISSED: "Classé sans suite",
};

export default async function AnomalyDetailPage({ params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user || !user.companyId || !["CONTROLEUR", "ADMIN", "PDG"].includes(user.role)) redirect("/login");
  const userId = user.id;

  const anomaly = await getAnomalyById(params.id);

  if (!anomaly) {
    notFound();
  }

  // Récupérer la liste des gérants pour la station ou la compagnie pour les demandes d'explication
  const managers = await db.query.users.findMany({
    where: and(
      eq(users.companyId, anomaly.companyId),
      eq(users.stationId, anomaly.stationId),
      eq(users.role, "GERANT"),
    ),
  });

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link href="/controleur/anomalies" className="text-sm text-gray-500 hover:text-brand-orange transition-colors">
              Registre des anomalies
            </Link>
            <span className="text-gray-300">/</span>
            <span className="text-sm font-medium">#{anomaly.id.slice(0, 8)}</span>
          </div>
          <h1 className="text-2xl font-black flex items-center gap-2 text-brand-black">
            Détail de l'anomalie
            <Badge className={`${SEVERITY_COLORS[anomaly.severity as keyof typeof SEVERITY_COLORS]} rounded-full px-3 py-0.5 text-[10px] font-black uppercase tracking-widest`}>
              {anomaly.severity}
            </Badge>
          </h1>
        </div>

        <div className="flex items-center gap-2">
           <form action={async () => {
             "use server";
             await updateAnomalyStatus(anomaly.id, "RESOLVED", "Résolu via l'interface de détail");
           }}>
             <Button variant="outline" className="rounded-2xl border-green-200 text-green-600 hover:bg-green-50 font-bold">
               <CheckCircle2 className="mr-2 h-4 w-4" /> Marquer comme résolu
             </Button>
           </form>
           <Button className="bg-brand-orange hover:bg-brand-orange/90 text-white rounded-2xl font-bold shadow-lg shadow-brand-orange/20">
             Actions <MoreHorizontal className="ml-2 h-4 w-4" />
           </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Colonne Principale */}
        <div className="md:col-span-2 space-y-6">
          <Card className="rounded-[2rem] border-gray-100 shadow-xl overflow-hidden">
            <CardHeader className="bg-brand-black text-white p-6">
              <CardTitle className="text-lg flex items-center gap-2 font-black uppercase tracking-tight">
                <FileText className="h-5 w-5 text-brand-orange" />
                Description & Contexte
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="bg-orange-50/50 p-4 rounded-2xl border border-orange-100">
                <p className="text-gray-800 leading-relaxed font-medium">
                  {anomaly.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-2">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <MapPin className="h-5 w-5 text-brand-orange" />
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Station</p>
                    <p className="text-sm font-bold text-brand-black">{anomaly.station.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <AlertTriangle className="h-5 w-5 text-brand-orange" />
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Catégorie / Type</p>
                    <p className="text-sm font-bold text-brand-black">{anomaly.category} - {anomaly.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <User className="h-5 w-5 text-brand-orange" />
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Détecté par</p>
                    <p className="text-sm font-bold text-brand-black">{anomaly.detectedBy.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <Calendar className="h-5 w-5 text-brand-orange" />
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">Date de détection</p>
                    <p className="text-sm font-bold text-brand-black">
                      {format(new Date(anomaly.detectedAt), "dd MMMM yyyy 'à' HH:mm", { locale: fr })}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Fil d'explications / Messagerie */}
          <Card className="rounded-[2rem] border-gray-100 shadow-xl overflow-hidden">
            <CardHeader className="bg-brand-black text-white p-6">
              <div className="flex flex-row items-center justify-between w-full">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2 font-black uppercase tracking-tight">
                    <MessageSquare className="h-5 w-5 text-brand-orange" />
                    Demandes d'explication
                  </CardTitle>
                  <CardDescription className="text-gray-400 font-medium">
                    Échanges avec les responsables opérationnels
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {anomaly.explanations.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-[2rem] bg-gray-50/50">
                  <MessageSquare className="h-12 w-12 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400 font-bold uppercase text-[10px] tracking-widest">Aucune demande d'explication envoyée.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {anomaly.explanations.map((exp: any) => (
                    <div key={exp.id} className="space-y-4">
                      {/* Message du contrôleur */}
                      <div className="flex flex-col items-start max-w-[85%]">
                        <div className="bg-orange-50 text-brand-black p-4 rounded-3xl rounded-tl-none border border-orange-100 shadow-sm">
                          <p className="text-[10px] font-black uppercase tracking-widest text-brand-orange mb-2">{exp.fromUser.name} (Contrôleur)</p>
                          <p className="text-sm font-medium">{exp.question}</p>
                          <p className="text-[9px] text-gray-400 mt-3 text-right font-bold">
                            {format(new Date(exp.createdAt), "dd/MM HH:mm")}
                          </p>
                        </div>
                      </div>

                      {/* Réponses */}
                      {exp.responses.map((resp: any) => (
                        <div key={resp.id} className="flex flex-col items-end w-full">
                          <div className="bg-brand-black text-white p-4 rounded-3xl rounded-tr-none max-w-[85%] shadow-lg">
                            <p className="text-[10px] font-black uppercase tracking-widest text-brand-orange mb-2">{resp.user.name}</p>
                            <p className="text-sm font-medium">{resp.response}</p>
                            <p className="text-[9px] text-gray-500 mt-3 font-bold">
                              {format(new Date(resp.createdAt), "dd/MM HH:mm")}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              <Separator className="bg-gray-100" />

              {/* Formulaire de nouvelle demande */}
              <div className="space-y-4 pt-2">
                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 px-2">Nouvelle demande d'explication</h4>
                <form action={async (formData: FormData) => {
                  "use server";
                  const question = formData.get("question") as string;
                  const toUserId = formData.get("toUserId") as string;
                  if (question && toUserId) {
                    await sendExplanationRequest({
                      anomalyId: anomaly.id,
                      fromUserId: userId,
                      toUserId,
                      question,
                    });
                  }
                }} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <select
                      name="toUserId"
                      className="flex h-11 w-full rounded-2xl border border-gray-100 bg-gray-50 px-4 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange font-bold text-brand-black"
                      required
                    >
                      <option value="">Destinataire...</option>
                      {managers.map(m => (
                        <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    name="question"
                    placeholder="Posez votre question ici..."
                    className="flex min-h-[100px] w-full rounded-2xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange font-medium"
                    required
                  />
                  <div className="flex justify-end">
                    <Button type="submit" className="bg-brand-black hover:bg-[#262626] text-white rounded-2xl px-6 font-bold shadow-xl">
                      <Send className="mr-2 h-4 w-4 text-brand-orange" /> Envoyer la demande
                    </Button>
                  </div>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Colonne Latérale */}
        <div className="space-y-6">
          <Card className="rounded-[2rem] border-gray-100 shadow-xl overflow-hidden">
            <CardHeader className="p-6 pb-2">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Statut actuel</CardTitle>
            </CardHeader>
            <CardContent className="p-6 pt-2 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-500">État</span>
                <Badge variant="outline" className="font-black border-brand-orange/30 text-brand-orange bg-orange-50 text-[10px] uppercase tracking-widest rounded-full px-3">
                  {STATUS_LABELS[anomaly.status] || anomaly.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-500">Criticité</span>
                <span className={`text-sm font-black uppercase tracking-tighter ${anomaly.severity === 'CRITICAL' ? 'text-red-600' : 'text-brand-orange'}`}>
                  {anomaly.severity}
                </span>
              </div>
              {anomaly.resolvedAt && (
                <div className="pt-4 border-t border-gray-100">
                  <p className="text-[9px] text-green-600 font-black uppercase tracking-widest mb-1">Résolu le :</p>
                  <p className="text-sm font-bold text-brand-black">
                    {format(new Date(anomaly.resolvedAt), "dd/MM/yyyy HH:mm")}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-[2rem] border-gray-100 shadow-xl overflow-hidden">
            <CardHeader className="p-6 pb-2">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
                <History className="h-4 w-4" />
                Historique
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 pt-2">
              <div className="space-y-6">
                <div className="flex gap-4 relative pb-2">
                  <div className="absolute left-2 top-6 bottom-0 w-0.5 bg-gray-50"></div>
                  <div className="h-4 w-4 rounded-full bg-brand-orange mt-1 z-10 shrink-0 shadow-lg shadow-brand-orange/30"></div>
                  <div>
                    <p className="text-xs font-black text-brand-black uppercase tracking-tight">Anomalie détectée</p>
                    <p className="text-[10px] text-gray-400 font-bold">
                      {format(new Date(anomaly.detectedAt), "dd/MM HH:mm")}
                    </p>
                  </div>
                </div>

                {anomaly.explanations.map((exp: any) => (
                  <div key={exp.id} className="flex gap-4 relative pb-2">
                    <div className="absolute left-2 top-6 bottom-0 w-0.5 bg-gray-50"></div>
                    <div className="h-4 w-4 rounded-full bg-blue-500 mt-1 z-10 shrink-0 shadow-lg shadow-blue-500/30"></div>
                    <div>
                      <p className="text-xs font-black text-brand-black uppercase tracking-tight">Demande d'explication envoyée</p>
                      <p className="text-[10px] text-gray-400 font-bold">
                        {format(new Date(exp.createdAt), "dd/MM HH:mm")}
                      </p>
                    </div>
                  </div>
                ))}

                {anomaly.status === "RESOLVED" && (
                  <div className="flex gap-4">
                    <div className="h-4 w-4 rounded-full bg-green-500 mt-1 z-10 shrink-0 shadow-lg shadow-green-500/30"></div>
                    <div>
                      <p className="text-xs font-black text-green-600 uppercase tracking-tight">Résolu</p>
                      <p className="text-[10px] text-gray-400 font-bold">
                        {anomaly.resolvedAt ? format(new Date(anomaly.resolvedAt), "dd/MM HH:mm") : "-"}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            <Button variant="outline" className="w-full justify-start text-xs font-bold rounded-2xl border-gray-100 hover:bg-orange-50 hover:text-brand-orange transition-colors">
              <AlertCircle className="mr-2 h-4 w-4 text-brand-orange" /> Escalader au PDG
            </Button>
            <Button variant="outline" className="w-full justify-start text-xs font-bold rounded-2xl border-gray-100 text-red-600 hover:bg-red-50 hover:text-red-700 transition-colors">
              <Clock className="mr-2 h-4 w-4" /> Classer sans suite
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
