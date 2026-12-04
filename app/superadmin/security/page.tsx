import Link from "next/link";
import { getAuditLogs, getPlatformHealth } from "@/app/actions/superadmin";
import { Activity, Database, History, Lock, Shield } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default async function SecurityPage() {
  const [health, auditLogs] = await Promise.all([
    getPlatformHealth(),
    getAuditLogs(),
  ]);
  const recentEvents = auditLogs.slice(0, 8);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">SÉCURITÉ & ACCÈS</h1>
        <p className="text-neutral-500 font-medium mt-1">
          État réel des connexions et événements enregistrés par la plateforme
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                Échecs de connexion
              </p>
              <p className="text-sm font-black text-neutral-900 uppercase">Dernières 24 heures</p>
            </div>
          </div>
          <div className="border-t border-neutral-50 pt-4 text-2xl font-black text-rose-600">
            {health.blockedLoginsLast24Hours}
          </div>
          <p className="mt-1 text-[10px] font-medium text-neutral-400">
            Tentatives refusées et enregistrées par l’application
          </p>
        </div>

        <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                Base de données
              </p>
              <p className="text-sm font-black text-neutral-900 uppercase">Connexion vérifiée</p>
            </div>
          </div>
          <div className="border-t border-neutral-50 pt-4 text-2xl font-black text-emerald-600">
            {health.databaseLatencyMs} ms
          </div>
          <p className="mt-1 text-[10px] font-medium text-neutral-400">Temps de réponse du test effectué à l’ouverture</p>
        </div>

        <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Certificat SSL / TLS</p>
              <p className="text-sm font-black text-neutral-900 uppercase">Non vérifié ici</p>
            </div>
          </div>
          <p className="border-t border-neutral-50 pt-4 text-[10px] font-medium leading-relaxed text-neutral-500">
            La validité et l’expiration du certificat dépendent de l’hébergeur et ne sont pas contrôlées par cette application.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-neutral-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xs font-black text-neutral-900 uppercase tracking-[0.2em] flex items-center gap-2">
              <History className="h-4 w-4 text-orange-600" />
              Événements de sécurité et journal d’audit
            </h2>
            <p className="mt-1 text-[10px] font-medium text-neutral-400">
              Affichage des événements réellement enregistrés; les autres activités ne sont pas suivies ici.
            </p>
          </div>
          <Link
            href="/superadmin/audit"
            className="shrink-0 text-[10px] font-black text-orange-600 uppercase tracking-widest hover:underline"
          >
            Voir le journal
          </Link>
        </div>

        <div className="divide-y divide-neutral-50">
          {recentEvents.length ? recentEvents.map((event) => {
            const blockedLogin = event.action === "LOGIN_BLOCKED";
            return (
              <div key={`${event.entityType}-${event.id}`} className="px-8 py-5 flex items-center justify-between gap-6 hover:bg-neutral-50 transition-colors">
                <div className="flex min-w-0 items-center gap-4">
                  <div className={`h-9 w-9 shrink-0 rounded-xl flex items-center justify-center ${
                    blockedLogin ? "bg-rose-50 text-rose-600" : "bg-neutral-50 text-neutral-500"
                  }`}>
                    {blockedLogin ? <Shield className="h-4 w-4" /> : <Activity className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-neutral-900 uppercase">
                      {blockedLogin ? "Échec de connexion (bloqué)" : event.action}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] font-bold text-neutral-400">
                      {event.user?.name || "Utilisateur non renseigné"} · {event.ipAddress || "IP non enregistrée"}
                    </p>
                  </div>
                </div>
                <time className="shrink-0 text-[10px] font-black text-neutral-400">
                  {format(new Date(event.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                </time>
              </div>
            );
          }) : (
            <div className="px-8 py-12 text-center">
              <History className="mx-auto h-8 w-8 text-neutral-300" />
              <p className="mt-3 text-xs font-bold text-neutral-500">Aucun événement enregistré pour le moment.</p>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-[2rem] border border-amber-100 bg-amber-50 p-6">
        <h2 className="text-[10px] font-black uppercase tracking-widest text-amber-900">Limites de cette page</h2>
        <p className="mt-2 text-xs font-medium leading-relaxed text-amber-800">
          Cette page ne mesure pas un pare-feu, ne vérifie pas le certificat SSL et ne gère aucune clé API.
          Elle montre uniquement les tentatives de connexion bloquées et les actions présentes dans le journal d’audit.
        </p>
      </div>
    </div>
  );
}
