"use client";

import { useEffect, useState } from "react";
import { Building2, Loader2, ShieldCheck, UserRound, X } from "lucide-react";
import {
  createCompanyPdgAccount,
  getCompanyPdgUsers,
} from "@/app/actions/superadmin";

type CompanyAccessModalProps = {
  company: { id: string; name: string };
  onClose: () => void;
};

type PdgUser = {
  id: string;
  name: string;
  phone: string | null;
  status: string;
};

export default function CompanyAccessModal({ company, onClose }: CompanyAccessModalProps) {
  const [pdgUsers, setPdgUsers] = useState<PdgUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState<{ phone: string; password: string } | null>(null);

  useEffect(() => {
    let active = true;
    getCompanyPdgUsers(company.id)
      .then((users) => {
        if (active) setPdgUsers(users);
      })
      .catch((loadError) => {
        console.error("Failed to load company PDG accounts", loadError);
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Impossible de charger les comptes PDG.");
        }
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });

    return () => {
      active = false;
    };
  }, [company.id]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const result = await createCompanyPdgAccount({
        companyId: company.id,
        name,
        phone,
        password,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }

      setPdgUsers((current) => [result.user, ...current]);
      setCreatedCredentials({ phone: result.user.phone, password });
      setName("");
      setPhone("");
      setPassword("");
    } catch (submitError) {
      console.error("Failed to create company PDG account", submitError);
      setError(submitError instanceof Error ? submitError.message : "Impossible de créer le compte PDG.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/60 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="company-access-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 id="company-access-title" className="text-lg font-black text-neutral-900">
                Accès de l'entreprise
              </h2>
              <p className="mt-1 text-xs font-medium text-neutral-500">{company.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-xl p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm font-bold text-rose-700">
              {error}
            </p>
          )}

          <section className="space-y-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-neutral-500">Comptes PDG existants</h3>
            {loadingUsers ? (
              <p className="flex items-center gap-2 text-sm text-neutral-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Chargement des comptes...
              </p>
            ) : pdgUsers.length > 0 ? (
              <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-100">
                {pdgUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <UserRound className="h-5 w-5 shrink-0 text-orange-600" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-neutral-900">{user.name}</p>
                        <p className="text-xs text-neutral-500">{user.phone || "Aucun téléphone"}</p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-neutral-100 px-2.5 py-1 text-[9px] font-black uppercase text-neutral-600">
                      {user.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-neutral-50 p-4 text-sm text-neutral-500">
                Aucun compte PDG n'est encore créé pour cette entreprise.
              </p>
            )}
          </section>

          {createdCredentials && (
            <div role="status" className="space-y-2 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="font-black">Compte PDG créé. Transmettez ces identifiants à la personne concernée :</p>
              <p><strong>Identifiant :</strong> {createdCredentials.phone}</p>
              <p><strong>Mot de passe temporaire :</strong> {createdCredentials.password}</p>
              <p className="text-xs">Le mot de passe ne sera plus affiché après la fermeture de cette fenêtre.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 border-t border-neutral-100 pt-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-orange-600" />
              <h3 className="font-black text-neutral-900">Créer un compte PDG</h3>
            </div>
            <label className="block space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Nom complet</span>
              <input
                required
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-xl border border-neutral-200 px-4 py-3 outline-none focus:border-orange-500"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Téléphone / identifiant</span>
              <input
                required
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full rounded-xl border border-neutral-200 px-4 py-3 outline-none focus:border-orange-500"
              />
            </label>
            <label className="block space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-500">Mot de passe (8 caractères minimum)</span>
              <input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-neutral-200 px-4 py-3 outline-none focus:border-orange-500"
              />
            </label>
            <p className="rounded-xl bg-orange-50 p-4 text-xs font-medium text-orange-900">
              Le compte sera rattaché à {company.name} et utilisera les droits PDG de cette entreprise.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="rounded-xl border border-neutral-200 px-5 py-3 text-sm font-bold text-neutral-600 hover:bg-neutral-50 disabled:opacity-50"
              >
                Fermer
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-black text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Créer le compte PDG
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
