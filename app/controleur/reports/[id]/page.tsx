import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, FileText, MapPin } from "lucide-react";
import { getAuditReportById } from "@/app/actions/audit";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default async function AuditReportDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getAuditReportById(id);
  if (!report) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <Button asChild variant="ghost" className="-ml-3">
        <Link href="/controleur/reports">
          <ArrowLeft className="h-4 w-4" /> Retour aux rapports
        </Link>
      </Button>

      <Card className="rounded-3xl border-slate-100 shadow-sm">
        <CardHeader>
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <FileText className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-black">{report.title}</CardTitle>
          <CardDescription>Rapport d’audit enregistré le {format(new Date(report.createdAt), "dd MMMM yyyy", { locale: fr })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-amber-600" />
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Station</p>
                <p className="font-bold text-slate-900">{report.station.name}</p>
                {report.station.location && <p className="text-sm text-slate-500">{report.station.location}</p>}
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 text-amber-600" />
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Période auditée</p>
                <p className="font-bold text-slate-900">
                  {format(new Date(report.periodStart), "dd MMM yyyy", { locale: fr })} – {format(new Date(report.periodEnd), "dd MMM yyyy", { locale: fr })}
                </p>
              </div>
            </div>
          </div>

          <section>
            <h2 className="mb-2 text-sm font-black uppercase tracking-wide text-slate-500">Synthèse et conclusions</h2>
            <p className="whitespace-pre-wrap rounded-2xl border border-slate-100 p-5 text-sm leading-relaxed text-slate-700">
              {report.summary || "Aucune synthèse n’a été ajoutée à ce rapport."}
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
