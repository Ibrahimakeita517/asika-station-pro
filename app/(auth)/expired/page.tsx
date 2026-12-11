"use client";

import { Phone, AlertTriangle, ArrowLeft, MessageSquare } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function ExpiredPage() {
  const [companyName, setCompanyName] = useState<string | null>(null);

  useEffect(() => {
    // Tenter de récupérer le nom de l'entreprise depuis le localStorage ou un paramètre URL
    const name = new URLSearchParams(window.location.search).get("company") || localStorage.getItem("expired_company_name");
    if (name) setCompanyName(name);
  }, []);

  const supportNumber = "83221696";
  const whatsappUrl = `https://wa.me/223${supportNumber}?text=Bonjour, mon abonnement ASIKA STATIONS est expiré. Je souhaite le renouveler.`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-gray p-4 font-sans">
      <div className="w-full max-w-xl p-8 md:p-12 bg-white rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-slate-100 text-center relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-2 bg-brand-orange"></div>

        <div className="mb-8 flex justify-center">
          <div className="h-24 w-24 rounded-3xl bg-rose-50 flex items-center justify-center text-rose-500 ring-8 ring-rose-50/50">
            <AlertTriangle className="h-12 w-12" />
          </div>
        </div>

        <h1 className="text-3xl font-black text-slate-900 mb-2 uppercase tracking-tighter">
          VOTRE ABONNEMENT A EXPIRÉ
        </h1>

        {companyName && (
          <p className="text-brand-orange font-black text-sm uppercase tracking-[0.2em] mb-6">
            {companyName}
          </p>
        )}

        <div className="bg-slate-50 rounded-[2rem] p-8 mb-8 border border-slate-100">
          <p className="text-slate-600 text-base font-medium leading-relaxed italic">
            "Votre abonnement est arrivé à expiration. L'accès à votre espace de gestion est temporairement suspendu.
            Veuillez contacter notre service commercial pour renouveler votre abonnement et retrouver l'accès à votre logiciel."
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
          <a
            href={`tel:${supportNumber}`}
            className="flex items-center justify-center gap-3 bg-brand-black text-white p-5 rounded-2xl font-black uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95 shadow-lg"
          >
            <Phone className="h-5 w-5" />
            Appeler le Support
          </a>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-3 bg-emerald-500 text-white p-5 rounded-2xl font-black uppercase tracking-widest hover:bg-emerald-600 transition-all active:scale-95 shadow-lg"
          >
            <MessageSquare className="h-5 w-5" />
            WhatsApp
          </a>
        </div>

        <div className="flex flex-col items-center gap-6">
          <div className="flex flex-col items-center">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Service Commercial</p>
            <span className="text-2xl font-black text-slate-900 tracking-tighter">+223 {supportNumber}</span>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-slate-400 hover:text-brand-orange text-xs font-bold uppercase tracking-widest transition-all group"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
            Retour à la connexion
          </Link>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-50">
          <p className="text-[9px] text-slate-300 font-black uppercase tracking-[0.4em]">
            ASIKA STATIONS · GESTION INTELLIGENTE
          </p>
        </div>
      </div>
    </div>
  );
}
