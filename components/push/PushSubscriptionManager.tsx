"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!;

function urlBase64ToUint8Array(base64String: string) {
  try {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  } catch (e) {
    console.error("Erreur de formatage de la clé VAPID:", e);
    return new Uint8Array(0);
  }
}

export function PushSubscriptionManager() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      navigator.serviceWorker.ready.then((registration) => {
        registration.pushManager.getSubscription().then((sub) => {
          setSubscription(sub);
          setIsSubscribed(!!sub);
          setLoading(false);
        });
      });
    } else {
      setLoading(false);
    }
  }, []);

  const subscribe = async () => {
    try {
      if (!VAPID_PUBLIC_KEY || VAPID_PUBLIC_KEY === "undefined") {
        console.error("Clé VAPID manquante. Ajoutez NEXT_PUBLIC_VAPID_PUBLIC_KEY dans .env.local");
        toast.error("Notifications indisponibles : Configuration VAPID manquante");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);

      if (applicationServerKey.length === 0) {
        throw new Error("Clé VAPID invalide ou mal formatée");
      }

      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });

      await fetch("/api/push", {
        method: "POST",
        body: JSON.stringify({ subscription: sub }),
        headers: { "Content-Type": "application/json" },
      });

      setSubscription(sub);
      setIsSubscribed(true);
      toast.success("Notifications activées");
    } catch (error) {
      console.error("Failed to subscribe", error);
      toast.error("Erreur lors de l'activation des notifications");
    }
  };

  const unsubscribe = async () => {
    try {
      if (subscription) {
        await subscription.unsubscribe();
      }
      setSubscription(null);
      setIsSubscribed(false);
      toast.info("Notifications désactivées");
    } catch (error) {
      console.error("Failed to unsubscribe", error);
    }
  };

  if (loading) return null;

  return (
    <button
      onClick={isSubscribed ? unsubscribe : subscribe}
      className={`text-[10px] font-black uppercase tracking-[0.15em] transition-all ${
        isSubscribed
          ? "text-emerald-500 hover:text-emerald-600"
          : "text-slate-400 hover:text-brand-orange"
      }`}
    >
      {isSubscribed ? "Alertes Directes : Actif" : "Activer Alertes Directes"}
    </button>
  );
}
