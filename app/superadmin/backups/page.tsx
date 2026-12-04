"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Database,
  LoaderCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  getBackupDashboard,
  restoreBackupToIsolatedDatabase,
  runBackupNow,
} from "@/app/actions/backups";

type BackupDashboard = Awaited<ReturnType<typeof getBackupDashboard>>;

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Bamako",
  }).format(new Date(value));
}

function formatBytes(value: string | null) {
  if (!value) return "—";
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} octets`;
  const units = ["Ko", "Mo", "Go", "To"];
  let size = bytes / 1024;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

function statusLabel(status: string) {
  switch (status) {
    case "succeeded":
      return "Réussie";
    case "failed":
      return "Échec";
    case "running":
      return "En cours";
    case "restoring":
      return "Restauration en cours";
    case "restored":
      return "Restauration terminée";
    case "restore_failed":
      return "Échec restauration";
    default:
      return status;
  }
}

export default function BackupsPage() {
  const [dashboard, setDashboard] = useState<BackupDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setError("");
    try {
      setDashboard(await getBackupDashboard());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Impossible de charger l’historique.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleManualBackup = async () => {
    if (!window.confirm(
      "Lancer une sauvegarde va lire la base principale en lecture seule et écrire l’archive dans le projet Neon secondaire. Continuer ?",
    )) return;

    setWorking(true);
    setError("");
    try {
      await runBackupNow();
      await refresh();
    } catch (runError) {
      await refresh();
      setError(runError instanceof Error ? runError.message : "La sauvegarde a échoué.");
    } finally {
      setWorking(false);
    }
  };

  const handleRestore = async (runId: string) => {
    const confirmation = window.prompt(
      "La restauration cible uniquement une base Neon isolée et vide. Pour confirmer, saisissez RESTORE_TO_EMPTY_ISOLATED_DATABASE.",
    );
    if (confirmation === null) return;

    setWorking(true);
    setError("");
    try {
      await restoreBackupToIsolatedDatabase(runId, confirmation);
      await refresh();
    } catch (restoreError) {
      await refresh();
      setError(restoreError instanceof Error ? restoreError.message : "La restauration a échoué.");
    } finally {
      setWorking(false);
    }
  };

  const runs = dashboard?.runs ?? [];
  const successfulBackups = runs.filter(
    (run) => run.run_type !== "restore" && run.status === "succeeded",
  ).length;
  const latestSuccessful = runs.find(
    (run) => run.run_type !== "restore" && run.status === "succeeded",
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-neutral-900">
            Sauvegardes système
          </h1>
          <p className="mt-1 font-medium text-neutral-500">
            Archives réelles sur un projet Neon indépendant
          </p>
        </div>
        <button
          onClick={handleManualBackup}
          disabled={!dashboard?.canRunBackup || working || loading}
          className="flex items-center justify-center gap-2 rounded-2xl bg-neutral-900 px-6 py-4 text-xs font-black uppercase tracking-widest text-white shadow-xl transition-all hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {working ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4 text-orange-500" />}
          Lancer une sauvegarde
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-3 rounded-3xl border border-neutral-200 bg-white p-8 text-neutral-500">
          <LoaderCircle className="h-5 w-5 animate-spin" />
          Chargement de l’état réel du système…
        </div>
      ) : !dashboard?.configured ? (
        <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="space-y-2">
              <h2 className="font-black">Sauvegardes non configurées</h2>
              <p className="text-sm">{dashboard?.message || "Aucune connexion secondaire n’est configurée."}</p>
              <p className="text-xs">
                Aucune sauvegarde n’a été inventée ni exécutée. Initialisez d’abord le projet Neon secondaire et configurez les variables dédiées.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-3">
            <div className="rounded-3xl border border-neutral-100 bg-white p-6 shadow-sm">
              <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Archives réussies affichées</p>
              <p className="mt-3 text-3xl font-black text-neutral-900">{successfulBackups}</p>
              <p className="mt-1 text-xs text-neutral-500">Sur les 100 dernières exécutions</p>
            </div>
            <div className="rounded-3xl border border-neutral-100 bg-white p-6 shadow-sm">
              <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Dernière sauvegarde réussie</p>
              <p className="mt-3 text-lg font-black text-neutral-900">
                {formatDate(latestSuccessful?.started_at ?? null)}
              </p>
            </div>
            <div className="rounded-3xl border border-neutral-100 bg-white p-6 shadow-sm">
              <p className="text-xs font-black uppercase tracking-widest text-neutral-400">Notifications d’échec</p>
              <p className="mt-3 flex items-center gap-2 text-sm font-black text-neutral-900">
                {dashboard.alertConfigured ? (
                  <><ShieldCheck className="h-4 w-4 text-emerald-600" /> Webhook configuré</>
                ) : (
                  <><AlertCircle className="h-4 w-4 text-amber-600" /> Webhook non configuré</>
                )}
              </p>
            </div>
          </section>

          {!dashboard.canRunBackup && (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Sauvegarde désactivée : {dashboard.backupRunReadinessMessage}
            </p>
          )}
          {!dashboard.canRestore && (
            <p className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">
              Restauration désactivée : {dashboard.restoreReadinessMessage}
            </p>
          )}

          <section className="overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-sm">
            <div className="border-b border-neutral-100 bg-neutral-50 px-6 py-5">
              <h2 className="text-sm font-black uppercase tracking-widest text-neutral-900">
                Historique réel des opérations
              </h2>
              <p className="mt-1 text-xs text-neutral-500">
                Heure Africa/Bamako · les restaurations visent uniquement une base isolée et vide
              </p>
            </div>
            {runs.length === 0 ? (
              <p className="p-8 text-center text-sm text-neutral-500">
                Aucune exécution n’est enregistrée dans la base secondaire.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="border-b border-neutral-100 bg-neutral-50/50 text-[10px] font-black uppercase tracking-widest text-neutral-400">
                    <tr>
                      <th className="px-6 py-4">Opération</th>
                      <th className="px-6 py-4">Date</th>
                      <th className="px-6 py-4">Taille</th>
                      <th className="px-6 py-4">Durée</th>
                      <th className="px-6 py-4">Statut</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-sm">
                    {runs.map((run) => (
                      <tr key={run.id} className="hover:bg-neutral-50">
                        <td className="px-6 py-4">
                          <div className="font-bold text-neutral-900">
                            {run.run_type === "restore"
                              ? "Restauration isolée"
                              : run.run_type === "scheduled"
                                ? "Sauvegarde automatique"
                                : "Sauvegarde manuelle"}
                          </div>
                          <div className="mt-1 font-mono text-[10px] text-neutral-400">{run.id}</div>
                          {run.failure_reason && (
                            <div className="mt-2 max-w-md text-xs text-rose-700">{run.failure_reason}</div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-neutral-600">
                          <span className="flex items-center gap-2"><Clock3 className="h-3.5 w-3.5" />{formatDate(run.started_at)}</span>
                        </td>
                        <td className="px-6 py-4 text-neutral-700">
                          {run.run_type === "restore" ? "—" : formatBytes(run.archive_bytes)}
                        </td>
                        <td className="px-6 py-4 text-neutral-700">
                          {run.duration_ms ? `${(Number(run.duration_ms) / 1000).toFixed(1)} s` : "—"}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-black uppercase ${
                            run.status === "succeeded" || run.status === "restored"
                              ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                              : run.status === "running" || run.status === "restoring"
                                ? "border-blue-100 bg-blue-50 text-blue-700"
                                : "border-rose-100 bg-rose-50 text-rose-700"
                          }`}>
                            {run.status === "succeeded" || run.status === "restored"
                              ? <CheckCircle2 className="h-3 w-3" />
                              : <AlertCircle className="h-3 w-3" />}
                            {statusLabel(run.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          {run.run_type !== "restore" && run.status === "succeeded" && (
                            <button
                              onClick={() => void handleRestore(run.id)}
                              disabled={!dashboard.canRestore || working}
                              title={dashboard.canRestore ? "Restaurer dans la base isolée vide" : "Configurez une base de restauration isolée"}
                              className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-bold text-neutral-700 hover:border-orange-300 hover:text-orange-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Restaurer en isolé
                            </button>
                          )}
                          {run.status === "succeeded" && run.run_type !== "restore" && run.sha256 && (
                            <span className="sr-only">SHA-256 : {run.sha256}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-xs leading-relaxed text-blue-900">
        <Database className="mt-0.5 h-4 w-4 shrink-0" />
        Les archives sont stockées dans la base Neon secondaire. Aucune suppression automatique n’est activée; la rétention devra être définie après vérification de la capacité et des coûts.
      </div>
    </div>
  );
}
