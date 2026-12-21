"use client";

import { useState, useEffect } from "react";
import { Bell, BellOff, ShieldCheck, Loader2 } from "lucide-react";
import { saveSubscriptionAction } from "@/app/actions/notifications";
import { toast } from "sonner";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PushSubscriptionManager() {
  const [isSupported, setIsSupported] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      setIsSupported(true);
      checkSubscription();
    } else {
      setLoading(false);
    }
  }, []);

  async function checkSubscription() {
    try {
      const registration = await navigator.serviceWorker.ready;
      const sub = await registration.pushManager.getSubscription();
      setSubscription(sub);
    } catch (err) {
      console.error("Erreur check sub:", err);
    } finally {
      setLoading(false);
    }
  }

  async function subscribe() {
    setLoading(true);
    try {
      const registration = await navigator.serviceWorker.ready;

      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        toast.error("Clé VAPID manquante dans la configuration.");
        return;
      }

      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const result = await saveSubscriptionAction(JSON.stringify(sub));
      if (result.success) {
        setSubscription(sub);
        toast.success("Alertes de sécurité activées sur cet appareil !");
      } else {
        toast.error(result.error || "Erreur lors de l'enregistrement.");
      }
    } catch (err: any) {
      console.error("Erreur subscribe:", err);
      toast.error("Permission refusée ou erreur de configuration.");
    } finally {
      setLoading(false);
    }
  }

  if (!isSupported) return null;

  return (
    <div className="bg-orange-50 border border-orange-100 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
      <div className="flex items-center gap-4">
        <div className={`h-12 w-12 rounded-2xl flex items-center justify-center ${subscription ? "bg-emerald-500 text-white" : "bg-orange-600 text-white shadow-lg shadow-orange-200"}`}>
          {subscription ? <ShieldCheck className="h-6 w-6" /> : <Bell className="h-6 w-6" />}
        </div>
        <div>
          <h3 className="text-sm font-black text-neutral-900 uppercase tracking-tight">
            {subscription ? "Sécurité Active" : "Alertes de Connexion"}
          </h3>
          <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">
            {subscription
              ? "Cet appareil recevra une alerte en cas d'accès Admin."
              : "Activez les notifications pour protéger votre compte."}
          </p>
        </div>
      </div>

      <button
        onClick={subscribe}
        disabled={loading || !!subscription}
        className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all flex items-center gap-2 ${
          subscription
            ? "bg-emerald-50 text-emerald-600 border border-emerald-200 cursor-default"
            : "bg-neutral-900 text-white hover:bg-black shadow-xl active:scale-95 disabled:opacity-50"
        }`}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : subscription ? (
          "Appareil Protégé"
        ) : (
          "Activer les Alertes"
        )}
      </button>
    </div>
  );
}
