"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Loader2, AlertCircle, Eye, EyeOff, ArrowRight } from "lucide-react";
import { loginAction } from "@/app/actions/auth";

export default function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction, isPending] = useActionState(loginAction, null);

  useEffect(() => {
    console.log("LoginForm state changed:", state);
    if (state?.expired) {
      const name = state.companyName || "";
      const reason = state.reason || "EXPIRED";
      console.log(`Subscription ${reason}, redirecting to /expired for:`, name);
      localStorage.setItem("expired_company_name", name);
      router.push(`/expired?company=${encodeURIComponent(name)}&reason=${reason}`);
      return;
    }
    if (state?.success && state?.redirectTo) {
      console.log("Login successful, redirecting to:", state.redirectTo);
      router.push(state.redirectTo);
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className="w-full space-y-8">
      {/* Affichage des erreurs avec un style "Glass Alert" */}
      {state?.error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 backdrop-blur-md rounded-2xl flex items-center gap-3 animate-in slide-in-from-top-4 duration-500">
          <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
          <p className="text-xs font-bold text-red-200 uppercase tracking-widest leading-tight">
            {state.error === "Identifiant ou mot de passe incorrect." ? "Accès refusé : Identifiants invalides" : state.error}
          </p>
        </div>
      )}

      <form action={formAction} className="space-y-6">
        {state?.requires2FA ? (
          <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <div className="relative group text-center">
              <label className="block text-[10px] font-black text-brand-orange uppercase tracking-[0.3em] mb-4">
                Code de vérification 2FA
              </label>
              <div className="relative">
                <input
                  name="twoFactorCode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  autoFocus
                  className="w-full bg-transparent border-b border-white/10 py-4 text-center outline-none focus:border-brand-orange !text-white text-3xl tracking-[0.5em] font-black placeholder:text-white/5 transition-all"
                  placeholder="000000"
                />
                <div className="absolute bottom-0 left-0 w-0 h-px bg-brand-orange group-focus-within:w-full transition-all duration-700" />
              </div>
              <p className="mt-4 text-[10px] text-white/40 font-medium uppercase tracking-widest">
                Entrez le code généré par votre application
              </p>
            </div>

            {/* Hidden fields to preserve credentials */}
            <input type="hidden" name="email" value={state.email || ""} />
            <input type="hidden" name="password" value={state.password || ""} />
          </div>
        ) : (
          <>
            {/* Champ Email / Tel avec ligne d'accentuation */}
            <div className="relative group">
              <label className="block text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mb-2 ml-1 group-focus-within:text-brand-orange transition-colors">
                Identifiant Unique
              </label>
              <div className="relative">
                <Mail className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-5 text-white/10 group-focus-within:text-brand-orange transition-all duration-500" />
                <input
                  name="email"
                  type="text"
                  inputMode="email"
                  required
                  autoCapitalize="none"
                  autoComplete="username"
                  spellCheck="false"
                  suppressHydrationWarning
                  className="w-full bg-transparent border-b border-white/10 py-4 pl-10 pr-4 outline-none focus:border-brand-orange !text-white text-lg placeholder:text-white/5 transition-all"
                  placeholder="Email ou Téléphone"
                />
                {/* Ligne d'animation sous le champ */}
                <div className="absolute bottom-0 left-0 w-0 h-px bg-brand-orange group-focus-within:w-full transition-all duration-700" />
              </div>
            </div>

            {/* Champ Mot de passe */}
            <div className="relative group">
              <div className="flex justify-between items-end mb-2">
                <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] ml-1 group-focus-within:text-brand-orange transition-colors">
                  Clé d'accès
                </label>
                <button type="button" className="text-[9px] font-bold text-white/30 hover:text-brand-orange uppercase tracking-widest transition-colors">
                  Oubli ?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-5 text-white/10 group-focus-within:text-brand-orange transition-all duration-500" />
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  className="w-full bg-transparent border-b border-white/10 py-4 pl-10 pr-12 outline-none focus:border-brand-orange !text-white text-lg placeholder:text-white/5 transition-all"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-white/10 hover:text-brand-orange transition-colors p-2"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <div className="absolute bottom-0 left-0 w-0 h-px bg-brand-orange group-focus-within:w-full transition-all duration-700" />
              </div>
            </div>
          </>
        )}

        {/* Bouton de soumission "Hyper-Action" */}
        <button
          type="submit"
          disabled={isPending}
          className="relative w-full group overflow-hidden mt-8"
        >
          <div className="absolute inset-0 bg-brand-orange translate-y-[101%] group-hover:translate-y-0 transition-transform duration-500 ease-out" />
          <div className="relative w-full h-[64px] border border-brand-orange flex items-center justify-center gap-4 text-brand-orange group-hover:text-white transition-colors duration-500">
            {isPending ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <>
                <span className="font-black uppercase tracking-[0.3em] text-sm">
                  {state?.requires2FA ? "Vérifier le code" : "Initialiser la session"}
                </span>
                <ArrowRight className="h-5 w-5 group-hover:translate-x-2 transition-transform" />
              </>
            )}
          </div>
        </button>

        {state?.requires2FA && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full text-center text-[10px] font-black text-white/20 uppercase tracking-[0.2em] hover:text-white/60 transition-colors"
          >
            Retour à la connexion
          </button>
        )}
      </form>
    </div>
  );
}
