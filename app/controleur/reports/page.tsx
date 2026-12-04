import { db } from "@/db";
import { auditReports } from "@/db/schema";
import { desc } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Download, Eye, Plus, Calendar, MapPin, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function ReportsPage() {
  const user = await getSessionUser();
  if (!user || !user.companyId || !["CONTROLEUR", "ADMIN", "PDG"].includes(user.role)) redirect("/login");
  const companyId = user.companyId;

  const reports = await db.query.auditReports.findMany({
    where: (auditReports, { eq }) => eq(auditReports.companyId, companyId),
    with: {
        station: true
    },
    orderBy: [desc(auditReports.createdAt)]
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Rapports d'Audit</h1>
          <p className="text-muted-foreground">Historique des synthèses et conclusions d'audit</p>
        </div>
        <Button asChild className="bg-amber-600 hover:bg-amber-700 text-white">
          <Link href="/controleur/reports/new">
            <Plus className="mr-2 h-4 w-4" /> Générer un Rapport
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-slate-900 text-white border-none">
          <CardHeader className="pb-2">
            <CardDescription className="text-slate-400">Total Rapports</CardDescription>
            <CardTitle className="text-3xl">{reports.length}</CardTitle>
          </CardHeader>
        </Card>
        {/* Autres stats ici */}
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="p-4 border-b bg-slate-50/50 flex items-center gap-4">
            <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    type="search"
                    placeholder="Rechercher par titre ou station..."
                    className="pl-8 bg-white"
                />
            </div>
        </div>

        <div className="divide-y">
            {reports.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-3 opacity-20" />
                    <p>Aucun rapport généré pour le moment.</p>
                </div>
            ) : (
                reports.map((report: any) => (
                    <div key={report.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-amber-100 rounded-lg text-amber-700">
                                <FileText className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="font-bold text-slate-900">{report.title}</h3>
                                <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                        <MapPin className="h-3 w-3" /> {report.station?.name}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Calendar className="h-3 w-3" /> {format(new Date(report.createdAt), "dd/MM/yyyy")}
                                    </span>
                                    <Badge variant="outline" className="text-[10px]">
                                        Période: {format(new Date(report.periodStart), "dd MMM")} - {format(new Date(report.periodEnd), "dd MMM")}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button asChild variant="ghost" size="sm">
                                <Link href={`/controleur/reports/${report.id}`}>
                                  <Eye className="h-4 w-4 mr-2" /> Ouvrir
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" disabled title="La génération PDF n’est pas encore disponible" className="text-amber-600 border-amber-200">
                                <Download className="h-4 w-4 mr-2" /> PDF indisponible
                            </Button>
                        </div>
                    </div>
                ))
            )}
        </div>
      </div>
    </div>
  );
}
