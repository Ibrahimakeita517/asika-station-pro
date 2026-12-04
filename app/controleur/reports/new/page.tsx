import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft, FileText } from "lucide-react";
import { createAuditReport } from "@/app/actions/audit";
import { db } from "@/db";
import { stations as stationTable } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default async function NewAuditReportPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !user.companyId || !["CONTROLEUR", "ADMIN", "PDG"].includes(user.role)) {
    redirect("/login");
  }

  const [{ error }, companyStations] = await Promise.all([
    searchParams,
    db.query.stations.findMany({
      where: eq(stationTable.companyId, user.companyId),
      orderBy: [asc(stationTable.name)],
      columns: { id: true, name: true, location: true },
    }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <Button asChild variant="ghost" className="-ml-3">
        <Link href="/controleur/reports">
          <ArrowLeft className="h-4 w-4" /> Retour aux rapports
        </Link>
      </Button>

      <div>
        <h1 className="text-2xl font-black text-brand-black">Générer un rapport d’audit</h1>
        <p className="mt-1 text-slate-500">Créez une synthèse datée pour une station de votre entreprise.</p>
      </div>

      <Card className="rounded-3xl border-slate-100 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-amber-600" />
            Informations du rapport
          </CardTitle>
          <CardDescription>
            Le rapport sera enregistré dans l’historique de votre entreprise.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error === "invalid" && (
            <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">
              Vérifiez le titre, la station et la période du rapport.
            </p>
          )}
          {error === "save" && (
            <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">
              Le rapport n’a pas pu être enregistré. Réessayez.
            </p>
          )}

          {companyStations.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-600">
              Aucune station n’est rattachée à votre entreprise. Ajoutez une station avant de créer un rapport.
            </div>
          ) : (
            <form action={createAuditReport} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="title" className="text-sm font-bold text-slate-700">Titre du rapport</label>
                <Input
                  id="title"
                  name="title"
                  required
                  maxLength={200}
                  placeholder="Ex. Audit mensuel des stocks"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="stationId" className="text-sm font-bold text-slate-700">Station</label>
                <select
                  id="stationId"
                  name="stationId"
                  required
                  defaultValue=""
                  className="h-12 w-full rounded-2xl border border-brand-black/10 bg-white px-4 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                >
                  <option value="" disabled>Choisir une station</option>
                  {companyStations.map((station) => (
                    <option key={station.id} value={station.id}>
                      {station.name}{station.location ? ` — ${station.location}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="periodStart" className="text-sm font-bold text-slate-700">Début de période</label>
                  <Input id="periodStart" name="periodStart" type="date" required />
                </div>
                <div className="space-y-2">
                  <label htmlFor="periodEnd" className="text-sm font-bold text-slate-700">Fin de période</label>
                  <Input id="periodEnd" name="periodEnd" type="date" required />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="summary" className="text-sm font-bold text-slate-700">Synthèse et conclusions</label>
                <textarea
                  id="summary"
                  name="summary"
                  maxLength={5000}
                  rows={6}
                  placeholder="Résumez les vérifications, écarts et recommandations..."
                  className="w-full rounded-2xl border border-brand-black/10 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>

              <Button type="submit" className="w-full rounded-2xl bg-amber-600 font-bold hover:bg-amber-700">
                Enregistrer le rapport
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
