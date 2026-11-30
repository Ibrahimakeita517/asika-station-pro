import { getExplanationRequests } from "@/app/actions/audit";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  User,
  MapPin,
  Calendar
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import Link from "next/link";

export default async function ExplanationsPage() {
  const requests = await getExplanationRequests();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Demandes d'explication</h1>
        <p className="text-muted-foreground">Suivi des échanges avec les gérants et pompistes</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {requests.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="h-12 w-12 text-muted-foreground/20 mb-4" />
              <p className="text-muted-foreground">Aucune demande d'explication en cours.</p>
            </CardContent>
          </Card>
        ) : (
          requests.map((req: any) => (
            <Card key={req.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                        Anomalie #{req.anomaly.id.slice(0, 8)}
                      </Badge>
                      <Badge className={req.responses.length > 0 ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}>
                        {req.responses.length > 0 ? "Répondu" : "En attente"}
                      </Badge>
                    </div>
                    <CardTitle className="text-lg pt-2">{req.question}</CardTitle>
                  </div>
                  <Link href={`/controleur/anomalies/${req.anomalyId}`}>
                    <Button variant="ghost" size="sm">
                      Voir l'anomalie <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {req.anomaly.station.name}
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    Destinataire: {req.toUserId} {/* Idéalement le nom via relation */}
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Envoyé le {format(new Date(req.createdAt), "dd MMM yyyy", { locale: fr })}
                  </div>
                  {req.deadline && (
                    <div className="flex items-center gap-1 text-red-600 font-medium">
                      <Clock className="h-4 w-4" />
                      Échéance: {format(new Date(req.deadline), "dd MMM", { locale: fr })}
                    </div>
                  )}
                </div>

                {req.responses.length > 0 && (
                  <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <p className="text-xs font-bold uppercase text-slate-500 mb-1">Dernière réponse :</p>
                    <p className="text-sm italic text-slate-700">"{req.responses[req.responses.length - 1].response}"</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
