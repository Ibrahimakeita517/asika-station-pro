import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { createAuditMission } from "@/app/actions/audit";
import { db } from "@/db";
import { stations as stationTable } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default async function NewMissionPage({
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
        <Link href="/controleur/missions">
          <ArrowLeft className="h-4 w-4" /> Retour aux missions
        </Link>
      </Button>

      <div>
        <h1 className="text-2xl font-black text-brand-black">Planifier une mission</h1>
        <p className="mt-1 text-slate-500">Choisissez une station, un type de contrôle et une date.</p>
      </div>

      <Card className="rounded-3xl border-slate-100 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-brand-orange" />
            Nouvelle mission de contrôle
          </CardTitle>
          <CardDescription>
            La mission sera liée à votre entreprise et attribuée à votre compte contrôleur.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error === "station" && (
            <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">
              La station choisie n’est pas disponible dans votre entreprise.
            </p>
          )}
          {error === "invalid" && (
            <p role="alert" className="mb-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">
              Vérifiez le type de mission et la date planifiée.
            </p>
          )}

          {companyStations.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-600">
              Aucune station n’est encore rattachée à votre entreprise. Ajoutez une station avant de planifier une mission.
            </div>
          ) : (
            <form action={createAuditMission} className="space-y-5">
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

              <div className="space-y-2">
                <label htmlFor="type" className="text-sm font-bold text-slate-700">Type de contrôle</label>
                <Input
                  id="type"
                  name="type"
                  required
                  maxLength={100}
                  placeholder="Ex. Audit général, contrôle des stocks..."
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="scheduledAt" className="text-sm font-bold text-slate-700">Date et heure</label>
                <Input id="scheduledAt" name="scheduledAt" type="datetime-local" required />
              </div>

              <div className="space-y-2">
                <label htmlFor="notes" className="text-sm font-bold text-slate-700">Objectif ou consignes (facultatif)</label>
                <textarea
                  id="notes"
                  name="notes"
                  maxLength={2000}
                  rows={4}
                  placeholder="Précisez les éléments à vérifier pendant cette mission..."
                  className="w-full rounded-2xl border border-brand-black/10 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>

              <Button type="submit" className="w-full rounded-2xl font-bold">
                Planifier la mission
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
