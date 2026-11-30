import { db } from "@/db";
import { auditMissions, stations, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, ClipboardList, Plus, MapPin, Search, Clock, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MissionsPage() {
  const missions = await db.query.auditMissions.findMany({
    with: {
        station: true
    },
    orderBy: [desc(auditMissions.scheduledAt)]
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-brand-black">Missions de Contrôle</h1>
          <p className="text-slate-500">Planification et suivi des audits terrain</p>
        </div>
        <Button className="bg-brand-orange hover:bg-orange-600 text-white font-bold rounded-xl shadow-lg shadow-brand-orange/20">
          <Plus className="mr-2 h-4 w-4" /> Nouvelle Mission
        </Button>
      </div>

      <div className="flex items-center gap-4 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            type="search"
            placeholder="Filtrer par station ou type..."
            className="pl-10 border-slate-100 bg-slate-50 focus:bg-white transition-all rounded-xl"
          />
        </div>
        <div className="flex gap-2">
            <Button variant="outline" size="sm" className="rounded-xl border-slate-200 font-bold">À venir</Button>
            <Button variant="outline" size="sm" className="rounded-xl border-slate-200 font-bold">Terminées</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {missions.length === 0 ? (
           <Card className="col-span-full py-20 border-none shadow-sm rounded-[2rem]">
             <CardContent className="flex flex-col items-center justify-center">
               <div className="bg-slate-50 p-6 rounded-full mb-4">
                 <ClipboardList className="h-12 w-12 text-slate-200" />
               </div>
               <p className="text-slate-400 font-bold uppercase text-sm tracking-widest">Aucune mission planifiée</p>
             </CardContent>
           </Card>
        ) : (
          missions.map((mission: any) => (
            <Card key={mission.id} className="relative overflow-hidden group hover:shadow-md transition-all border-none shadow-sm rounded-[2rem]">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-brand-orange"></div>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start mb-4">
                  <Badge variant="secondary" className="text-[10px] uppercase font-black bg-brand-orange/10 text-brand-orange border-none">{mission.type}</Badge>
                  <Badge className={cn("text-[10px] font-black uppercase border-none", mission.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-brand-orange text-white')}>
                    {mission.status}
                  </Badge>
                </div>
                <CardTitle className="text-xl font-black text-brand-black">{mission.station?.name}</CardTitle>
                <CardDescription className="flex items-center gap-1 font-bold text-slate-400">
                  <MapPin className="h-3 w-3 text-brand-orange" /> {mission.station?.location || "Localisation non précisée"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-4 text-sm bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-1.5 font-bold text-brand-black">
                    <Calendar className="h-4 w-4 text-brand-orange" />
                    {format(new Date(mission.scheduledAt), "dd MMM yyyy", { locale: fr })}
                  </div>
                  <div className="flex items-center gap-1.5 font-bold text-brand-black">
                    <Clock className="h-4 w-4 text-brand-orange" />
                    {format(new Date(mission.scheduledAt), "HH:mm")}
                  </div>
                </div>

                {mission.notes && (
                    <p className="text-xs text-slate-500 font-medium italic line-clamp-2 px-1">
                        "{mission.notes}"
                    </p>
                )}

                <div className="pt-2 flex gap-3">
                  {mission.status === 'COMPLETED' ? (
                       <Button variant="outline" size="sm" className="flex-1 rounded-xl font-bold border-slate-200 text-brand-black hover:bg-slate-50">
                          <FileText className="mr-2 h-4 w-4 text-brand-orange" /> Rapport
                       </Button>
                  ) : (
                      <Button className="flex-1 bg-brand-black text-white font-bold rounded-xl hover:bg-slate-800 shadow-lg shadow-brand-black/10">
                          Démarrer Mission
                      </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
