import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { anomalies, users } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, MessageSquare, Clock } from "lucide-react";
import AnomalyResolutionCell from "@/components/gerant/AnomalyResolutionCell";

export default async function GerantAnomaliesPage() {
  const user = await getSessionUser();

  if (!user || user.role !== 'GERANT' || !user.companyId) {
    redirect('/login');
  }

  const stationId = user.stationId;
  if (!stationId) return <div>Station non assignée</div>;

  // Récupération des anomalies de la station
  const stationAnomalies = await db.query.anomalies.findMany({
    where: and(
      eq(anomalies.companyId, user.companyId),
      eq(anomalies.stationId, stationId),
    ),
    with: {
      detectedBy: true,
      relatedUser: true,
    },
    orderBy: [desc(anomalies.detectedAt)],
  });

  const pendingCount = stationAnomalies.filter(a => a.status === 'NEW' || a.status === 'IN_ANALYSIS').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-black tracking-tight uppercase">Centre d'Anomalies</h1>
          <p className="text-slate-500 font-medium italic">Surveillance des écarts et incidents de service</p>
        </div>
        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm">
           <span className="text-[10px] font-black uppercase text-slate-400">En attente :</span>
           <span className="bg-brand-orange text-white text-xs font-black px-2.5 py-1 rounded-lg animate-pulse">
             {pendingCount}
           </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {stationAnomalies.length === 0 ? (
          <div className="bg-white rounded-[2rem] p-12 text-center border-2 border-dashed border-slate-100">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-4 opacity-20" />
            <p className="text-slate-400 font-bold italic">Aucune anomalie détectée sur cette station.</p>
          </div>
        ) : (
          stationAnomalies.map((anomaly) => (
            <Card key={anomaly.id} className={`rounded-[2rem] overflow-hidden border-none shadow-sm hover:shadow-md transition-all ${anomaly.status === 'RESOLVED' ? 'opacity-75 bg-slate-50' : 'bg-white border-l-4 border-l-brand-orange'}`}>
              <CardContent className="p-0">
                <div className="flex flex-col lg:flex-row">
                  {/* Badge & Type */}
                  <div className="p-6 lg:w-64 bg-slate-50/50 flex flex-col justify-between border-r border-slate-100">
                    <div>
                      <Badge className={`mb-3 text-[9px] font-black uppercase tracking-widest ${
                        anomaly.severity === 'CRITICAL' ? 'bg-rose-500' :
                        anomaly.severity === 'HIGH' ? 'bg-orange-500' : 'bg-slate-500'
                      }`}>
                        {anomaly.severity}
                      </Badge>
                      <h3 className="text-sm font-black text-brand-black uppercase tracking-tighter">
                        {anomaly.category}
                      </h3>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">
                        {anomaly.type}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center gap-2 text-[10px] font-bold text-slate-400">
                      <Clock className="h-3 w-3" />
                      {new Date(anomaly.detectedAt).toLocaleString('fr-FR')}
                    </div>
                  </div>

                  {/* Description & Action */}
                  <div className="p-8 flex-1 flex flex-col justify-between">
                    <div className="mb-6">
                      <div className="flex items-start gap-3 mb-4">
                        <div className="p-2 bg-rose-50 rounded-xl">
                          <AlertTriangle className="h-5 w-5 text-rose-500" />
                        </div>
                        <p className="text-sm font-medium text-slate-600 leading-relaxed italic">
                          "{anomaly.description}"
                        </p>
                      </div>
                      <div className="flex items-center gap-4 text-[11px] font-bold">
                        <span className="text-slate-400">Détecté par : <b className="text-brand-black">{anomaly.detectedBy?.name}</b></span>
                        {anomaly.relatedUser && (
                          <span className="text-slate-400">Concerné : <b className="text-brand-orange">{anomaly.relatedUser?.name}</b></span>
                        )}
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${anomaly.status === 'RESOLVED' ? 'bg-emerald-500' : 'bg-brand-orange'}`} />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                          Statut: {anomaly.status}
                        </span>
                      </div>

                      {anomaly.status !== 'RESOLVED' ? (
                        <AnomalyResolutionCell anomalyId={anomaly.id} />
                      ) : (
                        <div className="bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-100">
                           <p className="text-[10px] font-bold text-emerald-700 italic">
                             Résolu : {anomaly.resolutionNote}
                           </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
