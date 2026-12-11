"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Loader2, AlertCircle } from "lucide-react";
import { loginAction } from "@/app/actions/auth";

export default function LoginForm() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(loginAction, null);

  useEffect(() => {
    // Redirection si le compte est expiré (Pas de session créée côté serveur)
    if (state?.expired) {
      if (state.companyName) {
        localStorage.setItem("expired_company_name", state.companyName);
        router.push(`/expired?company=${encodeURIComponent(state.companyName)}`);
      } else {
        router.push("/expired");
      }
      return;
    }

    // Redirection en cas de succès (Session créée côté serveur)
    if (state?.success && state?.redirectTo) {
      router.push(state.redirectTo);
      // On force un rafraîchissement pour que les layouts serveur prennent en compte la nouvelle session
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className="w-full max-w-md p-8 bg-brand-black rounded-3xl shadow-2xl border border-white/5">
      <div className="text-center mb-8">
        <div className="mb-8 -mx-8 -mt-8 flex justify-center items-center overflow-hidden rounded-t-3xl bg-brand-black h-[250px] border-b border-white/10 p-6">
          <img
            src="/img/logo.png"
            alt="ASIKA STATIONS"
            className="w-full h-full object-contain pointer-events-none select-none"
          />
        </div>
        <p className="text-white/50 font-medium italic text-sm">Connexion à votre espace sécurisé</p>
      </div>

      {state?.error && (
        <div className="mb-6 p-4 bg-brand-orange/10 border-l-4 border-brand-orange text-brand-orange flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="text-xs font-bold uppercase">{state.error}</p>
        </div>
      )}

      <form action={formAction} className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-xs font-black text-white/40 uppercase tracking-widest ml-1">Téléphone ou adresse e-mail</label>
          <div className="relative">
            <Mail className="absolute left-4 top-4 h-5 w-5 text-white/20" />
            <input
              name="email"
              type="text"
              required
              className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-orange focus:bg-white/10 transition-all text-white font-medium placeholder:text-white/20"
              placeholder="Téléphone ou adresse e-mail"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-black text-white/40 uppercase tracking-widest ml-1">Mot de passe</label>
          <div className="relative">
            <Lock className="absolute left-4 top-4 h-5 w-5 text-white/20" />
            <input
              name="password"
              type="password"
              required
              className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-brand-orange focus:bg-white/10 transition-all text-white font-medium placeholder:text-white/20"
              placeholder="••••••••"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-4 bg-brand-orange hover:bg-brand-orange/90 text-white font-bold rounded-2xl shadow-xl shadow-brand-orange/20 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-70"
        >
          {isPending ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Identification...
            </>
          ) : (
            "Se connecter"
          )}
        </button>
      </form>

      <div className="mt-10 pt-6 border-t border-white/5 text-center">
        <p className="text-[10px] text-white/30 font-black uppercase tracking-[0.2em]">
          Système de Gestion ASIKA
        </p>
      </div>
    </div>
  );
}
