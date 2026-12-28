"use client";

import { useState } from "react";
import { Mail, Shield, AlertTriangle, CheckCircle2, Loader2, X, QrCode } from "lucide-react";
import {
  changePasswordAction,
  generate2FASecretAction,
  verifyAndEnable2FAAction,
  disable2FAAction,
  rotate2FASecretAction
} from "@/app/actions/profile";
import { cn } from "@/lib/utils";

interface ProfileSecurityClientProps {
  is2FAEnabled: boolean;
}

export function ProfileSecurityClient({ is2FAEnabled }: ProfileSecurityClientProps) {
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isSettingUp2FA, setIsSettingUp2FA] = useState(false);
  const [isRotating2FA, setIsRotating2FA] = useState(false);
  const [twoFactorData, setTwoFactorData] = useState<{ secret: string; qrCodeUrl: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(e.currentTarget);
    const result = await changePasswordAction(formData);

    setIsLoading(false);
    if (result.error) {
      setMessage({ type: "error", text: result.error });
    } else {
      setMessage({ type: "success", text: "Mot de passe mis à jour avec succès !" });
      setIsChangingPassword(false);
    }
  };

  const handleStart2FASetup = async (isRotation = false) => {
    setIsLoading(true);
    setMessage(null);
    const result = await generate2FASecretAction();
    setIsLoading(false);

    if ("error" in result) {
      setMessage({ type: "error", text: result.error as string });
    } else {
      setTwoFactorData(result as { secret: string; qrCodeUrl: string });
      if (isRotation) {
        setIsRotating2FA(true);
      } else {
        setIsSettingUp2FA(true);
      }
    }
  };

  const handleVerify2FA = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(e.currentTarget);
    const result = await verifyAndEnable2FAAction(formData);

    setIsLoading(false);
    if (result.error) {
      setMessage({ type: "error", text: result.error });
    } else {
      setMessage({ type: "success", text: "Double authentification activée !" });
      setIsSettingUp2FA(false);
      setTwoFactorData(null);
    }
  };

  const handleRotate2FA = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    const formData = new FormData(e.currentTarget);
    const result = await rotate2FASecretAction(formData);

    setIsLoading(false);
    if (result.error) {
      setMessage({ type: "error", text: result.error });
    } else {
      setMessage({ type: "success", text: "Clé 2FA renouvelée avec succès !" });
      setIsRotating2FA(false);
      setTwoFactorData(null);
    }
  };

  const handleDisable2FA = async () => {
    if (!confirm("Êtes-vous sûr de vouloir désactiver la 2FA ? Cela réduit la sécurité de votre compte.")) return;

    setIsLoading(true);
    setMessage(null);
    const result = await disable2FAAction();
    setIsLoading(false);

    if (result.error) {
      setMessage({ type: "error", text: result.error });
    } else {
      setMessage({ type: "success", text: "Double authentification désactivée." });
    }
  };

  return (
    <div className="bg-white !text-slate-900 rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-8 py-6 border-b border-slate-50 bg-slate-50/50">
        <h3 className="font-black !text-slate-900 flex items-center gap-2">
          <Shield className="h-5 w-5 text-brand-orange" />
          Sécurité & Accès
        </h3>
      </div>
      <div className="p-8 space-y-6">
        {message && (
          <div className={cn(
            "p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2",
            message.type === "success" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-rose-50 text-rose-700 border border-rose-100"
          )}>
            {message.type === "success" ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <AlertTriangle className="h-5 w-5 shrink-0" />}
            <p className="text-sm font-bold">{message.text}</p>
            <button onClick={() => setMessage(null)} className="ml-auto p-1 hover:bg-black/5 rounded-lg transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Mot de Passe Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 hover:border-brand-orange/20 transition-colors group">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 bg-slate-100 rounded-xl flex items-center justify-center group-hover:bg-brand-orange/10 transition-colors">
                <Mail className="h-5 w-5 text-slate-500 group-hover:text-brand-orange" />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold !text-slate-900">Mot de passe</p>
                <p className="text-xs !text-slate-500 font-medium">Dernière modification il y a 3 mois</p>
              </div>
            </div>
            {!isChangingPassword && (
              <button
                onClick={() => setIsChangingPassword(true)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-brand-orange transition-colors"
              >
                Changer
              </button>
            )}
          </div>

          {isChangingPassword && (
            <form onSubmit={handleChangePassword} className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-4 animate-in zoom-in-95 duration-200">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest !text-slate-600 block">
                    Mot de passe actuel
                  </label>
                  <input
                    name="currentPassword"
                    type="password"
                    required
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold !text-slate-900 focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest !text-slate-600 block">
                    Nouveau mot de passe
                  </label>
                  <input
                    name="newPassword"
                    type="password"
                    required
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold !text-slate-900 focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest !text-slate-600 block">
                    Confirmer
                  </label>
                  <input
                    name="confirmPassword"
                    type="password"
                    required
                    className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold !text-slate-900 focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsChangingPassword(false)}
                  className="px-4 py-2 text-xs font-bold !text-slate-500 hover:!text-slate-900 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-6 py-2 bg-brand-orange text-white rounded-xl text-xs font-black shadow-lg shadow-brand-orange/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
                >
                  {isLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                  Mettre à jour
                </button>
              </div>
            </form>
          )}
        </div>

        {/* 2FA Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 hover:border-brand-orange/20 transition-colors group">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 bg-slate-100 rounded-xl flex items-center justify-center group-hover:bg-brand-orange/10 transition-colors">
                <Shield className="h-5 w-5 text-slate-500 group-hover:text-brand-orange" />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold !text-slate-900">Double Authentification (2FA)</p>
                <p className={cn(
                  "text-xs font-medium",
                  is2FAEnabled ? "!text-emerald-500" : "!text-rose-500"
                )}>
                  {is2FAEnabled ? "Activée" : "Non activée"}
                </p>
              </div>
            </div>
            {!isSettingUp2FA && !isRotating2FA && (
              <div className="flex items-center gap-2">
                {is2FAEnabled && (
                  <button
                    onClick={() => handleStart2FASetup(true)}
                    disabled={isLoading}
                    className="px-4 py-2 border border-slate-200 !text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors"
                  >
                    Renouveler la clé
                  </button>
                )}
                <button
                  onClick={is2FAEnabled ? handleDisable2FA : handleStart2FASetup}
                  disabled={isLoading}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2",
                    is2FAEnabled
                      ? "border border-slate-200 !text-slate-900 hover:bg-rose-50 hover:!text-rose-600 hover:border-rose-100"
                      : "bg-slate-900 text-white hover:bg-brand-orange"
                  )}
                >
                  {isLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                  {is2FAEnabled ? "Désactiver" : "Activer"}
                </button>
              </div>
            )}
          </div>

          {isRotating2FA && twoFactorData && (
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-6 animate-in zoom-in-95 duration-200">
              <div className="flex flex-col md:flex-row gap-6 items-center">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <img src={twoFactorData.qrCodeUrl} alt="QR Code 2FA" className="w-32 h-32" />
                </div>
                <div className="flex-1 space-y-2">
                  <h4 className="text-sm font-black !text-slate-900 flex items-center gap-2 text-rose-600">
                    <QrCode className="h-4 w-4" />
                    Renouvellement de clé 2FA
                  </h4>
                  <p className="text-xs !text-slate-500 leading-relaxed">
                    Scannez ce nouveau code QR. La clé précédente sera invalidée dès que vous aurez confirmé avec un nouveau code.
                  </p>
                  <code className="block p-2 bg-white border border-slate-200 rounded-lg text-[10px] font-mono font-bold !text-brand-orange text-center">
                    {twoFactorData.secret}
                  </code>
                </div>
              </div>

              <form onSubmit={handleRotate2FA} className="space-y-4 border-t border-slate-200 pt-6">
                <input type="hidden" name="newSecret" value={twoFactorData.secret} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 text-center">
                    <label className="text-[10px] font-black uppercase tracking-widest !text-slate-600 block">
                      Code ACTUEL
                    </label>
                    <input
                      name="currentCode"
                      type="text"
                      required
                      placeholder="000000"
                      maxLength={6}
                      className="w-full max-w-[160px] mx-auto block px-4 py-2 bg-white border border-slate-300 rounded-xl text-center text-lg tracking-[0.3em] font-black !text-slate-900 outline-none"
                    />
                  </div>
                  <div className="space-y-2 text-center">
                    <label className="text-[10px] font-black uppercase tracking-widest !text-brand-orange block font-black">
                      NOUVEAU Code
                    </label>
                    <input
                      name="code"
                      type="text"
                      required
                      placeholder="000000"
                      maxLength={6}
                      className="w-full max-w-[160px] mx-auto block px-4 py-2 bg-white border border-brand-orange/30 rounded-xl text-center text-lg tracking-[0.3em] font-black !text-slate-900 outline-none"
                    />
                  </div>
                </div>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => { setIsRotating2FA(false); setTwoFactorData(null); }}
                    className="px-4 py-2 text-xs font-bold !text-slate-500 hover:!text-slate-900 transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-6 py-2 bg-brand-orange text-white rounded-xl text-xs font-black shadow-lg shadow-brand-orange/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
                  >
                    {isLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                    Confirmer le changement
                  </button>
                </div>
              </form>
            </div>
          )}

          {isSettingUp2FA && twoFactorData && (
            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-6 animate-in zoom-in-95 duration-200">
              <div className="flex flex-col md:flex-row gap-6 items-center">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <img src={twoFactorData.qrCodeUrl} alt="QR Code 2FA" className="w-32 h-32" />
                </div>
                <div className="flex-1 space-y-2">
                  <h4 className="text-sm font-black !text-slate-900 flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-brand-orange" />
                    Configuration de l'authentificateur
                  </h4>
                  <p className="text-xs !text-slate-500 leading-relaxed">
                    Scannez ce code QR avec votre application d'authentification (Google Authenticator, Authy, etc.).
                    Si vous ne pouvez pas scanner le code, utilisez la clé suivante :
                  </p>
                  <code className="block p-2 bg-white border border-slate-200 rounded-lg text-[10px] font-mono font-bold !text-brand-orange text-center">
                    {twoFactorData.secret}
                  </code>
                </div>
              </div>

              <form onSubmit={handleVerify2FA} className="space-y-4 border-t border-slate-200 pt-6">
                <input type="hidden" name="secret" value={twoFactorData.secret} />
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest !text-slate-600 block text-center">
                    Entrez le code à 6 chiffres
                  </label>
                  <input
                    name="code"
                    type="text"
                    required
                    placeholder="000000"
                    maxLength={6}
                    className="w-full max-w-[200px] mx-auto block px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-center text-xl tracking-[0.5em] font-black !text-slate-900 focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none transition-all"
                  />
                </div>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => { setIsSettingUp2FA(false); setTwoFactorData(null); }}
                    className="px-4 py-2 text-xs font-bold !text-slate-500 hover:!text-slate-900 transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-6 py-2 bg-brand-orange text-white rounded-xl text-xs font-black shadow-lg shadow-brand-orange/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center gap-2"
                  >
                    {isLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                    Vérifier et Activer
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
