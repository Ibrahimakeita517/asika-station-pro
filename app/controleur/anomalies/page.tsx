import { getAnomalies } from "@/app/actions/audit";
import {
  AlertOctagon,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Clock,
  User,
  ArrowRight,
  MoreVertical,
  ShieldAlert
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";

export default async function AnomaliesPage() {
  const anomaliesList = await getAnomalies();

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-rose-500 text-white border-none';
      case 'HIGH': return 'bg-brand-orange text-white border-none';
      case 'MEDIUM': return 'bg-amber-100 text-amber-700 border-none';
      default: return 'bg-slate-100 text-slate-600 border-none';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'NEW': return { label: 'Nouveau', color: 'bg-brand-orange' };
      case 'IN_ANALYSIS': return { label: 'En Analyse', color: 'bg-indigo-500' };
      case 'EXPLANATION_REQUESTED': return { label: 'Attente Expl.', color: 'bg-purple-500' };
      case 'WAITING_RESPONSE': return { label: 'Réponse Reçue', color: 'bg-amber-500' };
      case 'RESOLVED': return { label: 'Résolu', color: 'bg-emerald-500' };
      case 'ESCALATED': return { label: 'Transmis DG', color: 'bg-rose-600' };
      case 'DISMISSED': return { label: 'Classé', color: 'bg-slate-400' };
      default: return { label: status, color: 'bg-slate-500' };
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-brand-orange text-xs font-black uppercase tracking-[0.3em] mb-2">Audit & Conformité</p>
          <h1 className="text-4xl font-black text-brand-black tracking-tighter flex items-center gap-4">
            Registre des <span className="text-slate-400">Anomalies</span>
          </h1>
        </div>

        <div className="flex items-center gap-3">
           <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher..."
                className="pl-12 pr-4 h-12 bg-white border border-slate-100 rounded-2xl text-xs font-black uppercase tracking-widest focus:outline-none focus:ring-4 focus:ring-brand-orange/10 w-64 shadow-sm"
              />
           </div>
           <button className="h-12 w-12 flex items-center justify-center bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all text-brand-black shadow-sm">
              <Filter className="h-5 w-5" />
           </button>
        </div>
      </div>

      {/* Stats Quick View */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {[
            { label: "Total", val: anomaliesList.length, bg: "bg-white", text: "text-brand-black" },
            { label: "Critiques", val: anomaliesList.filter(a => a.severity === 'CRITICAL').length, bg: "bg-brand-black", text: "text-brand-orange" },
            { label: "En cours", val: anomaliesList.filter(a => ['NEW', 'IN_ANALYSIS', 'EXPLANATION_REQUESTED', 'WAITING_RESPONSE'].includes(a.status)).length, bg: "bg-white", text: "text-brand-black" },
            { label: "Résolues", val: anomaliesList.filter(a => a.status === 'RESOLVED').length, bg: "bg-white", text: "text-emerald-600" }
        ].map((s, i) => (
            <div key={i} className={`${s.bg} p-6 rounded-[2rem] border border-slate-50 shadow-2xl shadow-slate-200/50 text-center`}>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{s.label}</p>
                <p className={`text-3xl font-black ${s.text} tracking-tighter`}>{s.val}</p>
            </div>
        ))}
      </div>

      {/* Anomalies List */}
      <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Détection</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Catégorie & Type</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Station</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Gravité</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Statut</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {anomaliesList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-24 text-center">
                    <div className="flex flex-col items-center">
                      <ShieldCheck className="h-16 w-16 mb-4 text-emerald-100" />
                      <p className="font-black text-slate-400 uppercase text-xs tracking-[0.2em]">Conformité parfaite détectée</p>
                    </div>
                  </td>
                </tr>
              ) : (
                anomaliesList.map((anomaly) => {
                  const statusInfo = getStatusLabel(anomaly.status);

                  return (
                    <tr key={anomaly.id} className="hover:bg-slate-50 transition-all group">
                      <td className="px-8 py-6 whitespace-nowrap">
                        <div className="flex items-center gap-4">
                            <div className="bg-slate-100 p-3 rounded-xl group-hover:scale-110 transition-transform">
                                <Clock className="h-4 w-4 text-brand-black" />
                            </div>
                            <div>
                                <p className="text-sm font-black text-brand-black uppercase tracking-tighter">
                                    {format(new Date(anomaly.detectedAt), 'dd/MM/yyyy')}
                                </p>
                                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{format(new Date(anomaly.detectedAt), 'HH:mm')}</p>
                            </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="space-y-1">
                            <span className="text-[9px] font-black px-2 py-0.5 rounded bg-brand-orange text-white uppercase tracking-widest">
                                {anomaly.category}
                            </span>
                            <p className="text-sm font-black text-brand-black tracking-tighter uppercase">{anomaly.type}</p>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        {anomaly.station?.name}
                      </td>
                      <td className="px-8 py-6 text-center">
                        <span className={cn(
                          "text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest",
                          getSeverityColor(anomaly.severity)
                        )}>
                          {anomaly.severity}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-3">
                            <div className={cn("h-2.5 w-2.5 rounded-full ring-4 ring-offset-2",
                                statusInfo.color === 'bg-brand-orange' ? 'bg-brand-orange ring-orange-100' :
                                statusInfo.color === 'bg-emerald-500' ? 'bg-emerald-500 ring-emerald-100' :
                                `${statusInfo.color} ring-slate-100`
                            )}></div>
                            <span className="text-[10px] font-black text-brand-black uppercase tracking-widest">{statusInfo.label}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <Link
                            href={`/controleur/anomalies/${anomaly.id}`}
                            className="inline-flex items-center gap-2 text-[10px] font-black text-white uppercase bg-brand-black px-6 py-3 rounded-2xl hover:bg-slate-800 transition-all shadow-xl shadow-brand-black/10"
                        >
                            Traiter <ArrowRight className="h-4 w-4 text-brand-orange" />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Audit Policy */}
      <div className="bg-brand-black p-10 rounded-[3rem] text-white relative overflow-hidden shadow-2xl shadow-brand-black/20">
        <div className="relative z-10 flex flex-col lg:flex-row gap-10 items-center">
            <div className="p-6 bg-brand-orange rounded-[2rem] shadow-xl shadow-brand-orange/20">
                <ShieldAlert className="h-10 w-10 text-white" />
            </div>
            <div>
                <h3 className="text-2xl font-black mb-3 tracking-tighter uppercase text-brand-orange">Protocole d'Audit ASIKA</h3>
                <p className="text-slate-400 text-sm leading-relaxed max-w-3xl font-medium">
                    Toute anomalie de niveau <b className="text-white">CRITIQUE</b> doit être documentée avec des preuves tangibles. La demande d'explication est l'étape obligatoire avant toute clôture d'anomalie financière. Les anomalies de passation (<b className="text-brand-orange">MEDIUM</b>) sont automatiquement notifiées au gérant de station.
                </p>
            </div>
            <div className="lg:ml-auto">
                <button className="whitespace-nowrap bg-white/5 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-[0.2em] px-8 py-4 rounded-2xl transition-all border border-white/10">
                    Manuel de Procédures →
                </button>
            </div>
        </div>
        <div className="absolute top-0 right-0 -mt-20 -mr-20 h-96 w-96 bg-brand-orange/10 rounded-full blur-[100px]"></div>
      </div>
    </div>

  );
}
