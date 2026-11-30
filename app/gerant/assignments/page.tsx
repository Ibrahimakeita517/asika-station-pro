import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getPompistesWithPumps, getStationPumps } from "@/app/actions/gerant";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import AssignmentSelector from "@/components/gerant/AssignmentSelector";
import { Users, Fuel } from "lucide-react";

export default async function AssignmentsPage() {
  const user = await getSessionUser();

  if (!user || user.role !== 'GERANT') {
    redirect('/login');
  }

  const stationId = user.stationId;
  if (!stationId) return <div>Station non trouvée</div>;

  const [pompistes, pumps] = await Promise.all([
    getPompistesWithPumps(stationId),
    getStationPumps(stationId)
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-brand-black tracking-tight">Assignations</h1>
        <p className="text-slate-500 font-medium">Gérez l'affectation des pompistes aux pompes actives</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Résumé rapide */}
        <Card className="lg:col-span-1 bg-brand-black text-white rounded-3xl overflow-hidden border-none shadow-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Fuel className="h-4 w-4 text-brand-orange" />
              État des Pompes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black mb-1">{pumps.length}</div>
            <p className="text-sm text-slate-400 font-medium">Pompes configurées sur la station</p>

            <div className="mt-6 pt-6 border-t border-white/10 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-400">Assignées</span>
                <span className="text-sm font-black text-emerald-400">
                  {pompistes.filter(p => p.assignedPumpId).length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-400">Libres</span>
                <span className="text-sm font-black text-brand-orange">
                  {pumps.length - pompistes.filter(p => p.assignedPumpId).length}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Liste des Pompistes */}
        <Card className="lg:col-span-3 rounded-3xl border-slate-100 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-50">
            <CardTitle className="text-sm font-black flex items-center gap-2 uppercase tracking-tight">
              <Users className="h-5 w-5 text-brand-orange" />
              Personnel & Affectations
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-slate-50">
                  <TableHead className="w-[300px] text-[10px] font-black uppercase tracking-widest pl-6">Pompiste</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest">Pompe Assignée</TableHead>
                  <TableHead className="text-right text-[10px] font-black uppercase tracking-widest pr-6">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pompistes.map((pompiste) => (
                  <TableRow key={pompiste.id} className="group border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <TableCell className="pl-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                          <AvatarFallback className="bg-brand-orange text-white font-bold text-xs">
                            {pompiste.name.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-black text-brand-black">{pompiste.name}</p>
                          <p className="text-[11px] text-slate-400 font-medium">{pompiste.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {pompiste.assignedPumpId ? (
                          <div className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-black flex items-center gap-1.5 border border-emerald-100">
                            <div className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse" />
                            {pumps.find(p => p.id === pompiste.assignedPumpId)?.name || "Pompe Inconnue"}
                          </div>
                        ) : (
                          <div className="px-3 py-1 bg-slate-100 text-slate-400 rounded-full text-[10px] font-black border border-slate-200">
                            NON ASSIGNÉ
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <AssignmentSelector
                        pompisteId={pompiste.id}
                        pumps={pumps}
                        currentPumpId={pompiste.assignedPumpId}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
