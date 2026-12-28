"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { saveSubscriptionAction } from "@/app/actions/notifications";
import { Loader2, ShieldCheck, Bell } from "lucide-react";

// Utilisation de la clé publique que vous avez générée
const VAPID_PUBLIC_KEY = "BMcP16gsCKCtoKiuTVKpCK4nvRRsZ3LBbQv4UhNL7MIOAw16EzCQT5eGv7glp7Oon8SMxq__VVpYvWGiUWcbEGY";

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

export function PushSubscriptionManager() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      navigator.serviceWorker.ready
        .then((registration) => {
          return registration.pushManager.getSubscription();
        })
        .then((sub) => {
          setIsSubscribed(!!sub);
          setLoading(false);
        })
        .catch((err) => {
          if (err.name === "AbortError") {
            console.log("Push subscription check aborted (likely browser restriction).");
          } else {
            console.error("Push subscription check failed:", err);
          }
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const subscribe = async () => {
    setLoading(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });

      const result = await saveSubscriptionAction(JSON.stringify(sub));

      if (result.success) {
        setIsSubscribed(true);
        toast.success("Alertes de sécurité activées sur ce téléphone");
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      if (error.name === "AbortError") {
        console.warn("Push subscription aborted by browser.");
        // No toast for user-initiated/browser-enforced abort to avoid spam
      } else {
        console.error("Échec abonnement push:", error);
        toast.error("Erreur : Vérifiez les permissions de notification");
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />;

  return (
    <button
      onClick={subscribe}
      disabled={isSubscribed}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
        isSubscribed
          ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 cursor-default"
          : "bg-brand-orange text-white hover:scale-105 active:scale-95 shadow-lg shadow-brand-orange/20"
      }`}
    >
      {isSubscribed ? (
        <>
          <ShieldCheck className="h-3 w-3" />
          Appareil Protégé
        </>
      ) : (
        <>
          <Bell className="h-3 w-3" />
          Activer Alertes Téléphone
        </>
      )}
    </button>
  );
}
