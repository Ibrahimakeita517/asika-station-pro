import {
  Building2,
  MapPin,
  ArrowLeft,
  Calendar,
  TrendingUp,
  Droplets,
  Users,
  AlertTriangle,
  Banknote,
  Clock
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { getStationDetailsForPdg } from "@/app/actions/pdg";
import { getSessionUser } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export const dynamic = "force-dynamic";

export default async function PdgStationDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || user.role !== 'PDG') {
    redirect('/login');
  }

  const { id } = await params;

  if (!id) {
    notFound();
  }

  const data = await getStationDetailsForPdg(id);

  // Si on ne trouve pas de données, on affiche une page d'erreur propre au lieu d'un 404 brut
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="h-20 w-20 bg-orange-50 rounded-full flex items-center justify-center">
          <AlertTriangle className="h-10 w-10 text-brand-orange" />
        </div>
        <h2 className="text-2xl font-black text-brand-black">Station introuvable</h2>
        <p className="text-slate-500 font-medium">L'ID {id} ne correspond à aucune station active.</p>
        <Link href="/pdg/stations">
          <Button className="bg-brand-black hover:bg-brand-orange text-white font-bold rounded-xl">
            Retour à la liste
          </Button>
        </Link>
      </div>
    );
  }

  const { station, stats, tanks, staff, activities } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/pdg/stations">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-white shadow-sm">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">{station.name}</h1>
          <div className="flex items-center text-slate-500 font-bold mt-1 text-sm">
            <MapPin className="h-4 w-4 mr-1 text-brand-orange" />
            {station.location || "Localisation non définie"} • ID: {id.slice(0, 8)}
          </div>
        </div>
        <div className="ml-auto flex gap-2">
           <Button variant="outline" className="border-slate-200 text-slate-600 font-bold rounded-xl bg-white shadow-sm">
             <Calendar className="h-4 w-4 mr-2" />
             Période
           </Button>
           <Button className="bg-brand-black hover:bg-brand-orange text-white font-bold rounded-xl shadow-lg shadow-slate-900/10 transition-colors">
             Gérer la Station
           </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-none shadow-sm rounded-[2rem] bg-white">
           <CardContent className="p-6">
             <div className="flex justify-between items-start">
                <div className="bg-orange-50 p-3 rounded-2xl text-brand-orange">
                  <Banknote className="h-6 w-6" />
                </div>
                <div className="bg-emerald-50 text-emerald-600 text-[10px] font-black px-2 py-1 rounded-full">+0%</div>
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-4">Chiffre d'Affaires</p>
             <p className="text-2xl font-black text-slate-900 mt-1"><CurrencyAmount amount={stats.totalCA} /></p>
           </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-[2rem] bg-white">
           <CardContent className="p-6">
             <div className="flex justify-between items-start">
                <div className="bg-slate-50 p-3 rounded-2xl text-brand-black">
                  <Droplets className="h-6 w-6" />
                </div>
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-4">Volume Total Vendu</p>
             <p className="text-2xl font-black text-slate-900 mt-1">{stats.totalVolume.toLocaleString()} L</p>
           </CardContent>
        </Card>

        <Card className="border-none shadow-sm border-l-4 border-brand-orange rounded-[2rem] bg-white">
           <CardContent className="p-6">
             <div className="flex justify-between items-start">
                <div className="bg-orange-50 p-3 rounded-2xl text-brand-orange">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                {stats.unresolvedAnomalies > 0 && (
                  <div className="bg-rose-50 text-rose-600 text-[10px] font-black px-2 py-1 rounded-full uppercase">Action requise</div>
                )}
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-4">Anomalies actives</p>
             <p className="text-2xl font-black text-slate-900 mt-1">{stats.unresolvedAnomalies.toString().padStart(2, '0')}</p>
           </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-[2rem] bg-white">
           <CardContent className="p-6">
             <div className="flex justify-between items-start">
                <div className="bg-emerald-50 p-3 rounded-2xl text-emerald-600">
                  <Users className="h-6 w-6" />
                </div>
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-4">Effectif Total</p>
             <p className="text-2xl font-black text-slate-900 mt-1">{stats.staffCount} Agents</p>
           </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-none shadow-sm overflow-hidden rounded-[2.5rem] bg-white">
          <CardHeader className="border-b border-slate-50 flex flex-row items-center justify-between p-8">
            <CardTitle className="text-lg font-black text-slate-900 flex items-center gap-3 uppercase tracking-tighter">
              <div className="h-2 w-8 bg-brand-orange rounded-full"></div>
              Performance Ventes
            </CardTitle>
          </CardHeader>
          <CardContent className="p-8 h-[350px] flex flex-col items-center justify-center text-slate-400 font-medium italic">
            <TrendingUp className="h-12 w-12 mb-4 text-slate-100" />
            <p className="text-sm font-bold uppercase tracking-widest text-slate-300">Graphique d'évolution (30 Jours)</p>
            <p className="text-[10px] mt-2 not-italic font-black text-slate-200 uppercase">Données réelles extraites</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-[2.5rem] bg-white">
          <CardHeader className="border-b border-slate-50 p-8">
             <CardTitle className="text-lg font-black text-slate-900 uppercase tracking-tighter">État des Cuves</CardTitle>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
             {tanks.length > 0 ? tanks.map((tank, i) => {
               const current = parseFloat(tank.currentStock);
               const cap = parseFloat(tank.capacity);
               const percentage = cap > 0 ? (current / cap) * 100 : 0;
               const isLow = percentage < 20;
               return (
                 <div key={i} className="space-y-2">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                      <span className="text-slate-700">{tank.name} ({tank.fuelType})</span>
                      <span className={isLow ? "text-brand-orange" : "text-slate-400"}>
                        {current.toLocaleString()} L / {cap.toLocaleString()} L
                      </span>
                    </div>
                    <div className="h-3 w-full bg-slate-50 rounded-full overflow-hidden p-0.5 border border-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${isLow ? 'bg-brand-orange' : 'bg-brand-black'}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                 </div>
               );
             }) : (
               <p className="text-center text-slate-400 text-sm font-bold py-10 uppercase tracking-widest">Aucune cuve configurée</p>
             )}
             <Button variant="outline" className="w-full rounded-xl border-slate-200 text-brand-black font-black text-[10px] uppercase tracking-widest mt-4 py-6">
                Inventaire Complet
             </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-10">
         <Card className="border-none shadow-sm rounded-[2.5rem] bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-50 p-8 flex flex-row items-center justify-between">
               <CardTitle className="text-lg font-black text-slate-900 uppercase tracking-tighter">Équipe & Gérance</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
               {staff.length > 0 ? (
                 <div className="divide-y divide-slate-50">
                    {staff
                      .sort((a, b) => {
                        if (a.role === 'GERANT' && b.role !== 'GERANT') return -1;
                        if (a.role !== 'GERANT' && b.role === 'GERANT') return 1;
                        return 0;
                      })
                      .map((member, i) => (
                      <div key={i} className={`p-6 flex items-center justify-between hover:bg-slate-50 transition-colors ${member.role === 'GERANT' ? 'bg-orange-50/30' : ''}`}>
                         <div className="flex items-center gap-4">
                            <div className={`h-10 w-10 rounded-full flex items-center justify-center text-xs font-black ${
                              member.role === 'GERANT' ? 'bg-brand-orange text-white' : 'bg-slate-100 text-slate-400'
                            }`}>
                              {member.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                            </div>
                            <div>
                               <p className="text-sm font-black text-slate-900 flex items-center gap-2">
                                 {member.name}
                                 {member.role === 'GERANT' && (
                                   <span className="bg-brand-orange/10 text-brand-orange text-[8px] px-1.5 py-0.5 rounded-md uppercase">Principal</span>
                                 )}
                               </p>
                               <p className="text-[10px] text-brand-orange font-black uppercase tracking-widest">{member.role}</p>
                            </div>
                         </div>
                         <div className="text-right">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{member.status}</p>
                            <p className="text-[9px] text-slate-300 font-bold uppercase mt-1">Depuis {format(new Date(member.createdAt), 'MMM yyyy', { locale: fr })}</p>
                         </div>
                      </div>
                    ))}
                 </div>
               ) : (
                 <div className="p-16 text-center">
                    <Users className="h-10 w-10 text-slate-100 mx-auto mb-4" />
                    <p className="text-slate-400 font-black uppercase text-xs tracking-widest">Aucun personnel enregistré</p>
                 </div>
               )}
            </CardContent>
         </Card>

         <Card className="border-none shadow-sm rounded-[2.5rem] bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-50 p-8">
               <CardTitle className="text-lg font-black text-slate-900 uppercase tracking-tighter">Journal d'Activité</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
               {activities.length > 0 ? (
                 <div className="divide-y divide-slate-50">
                    {activities.map((act, i) => (
                      <div key={i} className="p-6 flex items-start gap-4 hover:bg-slate-50 transition-colors">
                         <div className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                           act.status === 'success' ? 'bg-emerald-500' :
                           act.status === 'warning' ? 'bg-brand-orange' :
                           'bg-brand-black'
                         }`} />
                         <div className="flex-1">
                            <div className="flex justify-between items-center">
                               <p className="text-sm font-black text-slate-900">{act.title}</p>
                               <div className="flex items-center gap-1 text-[9px] text-slate-400 font-black uppercase tracking-tighter">
                                 <Clock className="h-3 w-3" />
                                 {act.time ? format(new Date(act.time), 'HH:mm', { locale: fr }) : '--:--'}
                               </div>
                            </div>
                            <p className="text-xs text-slate-400 mt-1 font-bold uppercase tracking-tight">{act.detail}</p>
                         </div>
                      </div>
                    ))}
                 </div>
               ) : (
                 <div className="p-16 text-center">
                    <Clock className="h-10 w-10 text-slate-100 mx-auto mb-4" />
                    <p className="text-slate-400 font-black uppercase text-xs tracking-widest">Aucune activité récente</p>
                 </div>
               )}
            </CardContent>
         </Card>
      </div>
    </div>
  );
}
