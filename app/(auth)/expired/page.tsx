"use client";

import { useSearchParams } from "next/navigation";
import { AlertTriangle, Phone, ArrowLeft, ShieldAlert } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Suspense, useEffect, useState } from "react";

function ExpiredContent() {
  const searchParams = useSearchParams();
  const [companyName, setCompanyName] = useState("Votre entreprise");
  const [reason, setReason] = useState<string | null>(null);

  useEffect(() => {
    const name = searchParams.get("company") || localStorage.getItem("expired_company_name");
    const r = searchParams.get("reason");
    if (name) setCompanyName(name);
    if (r) setReason(r);
  }, [searchParams]);

  const isSuspended = reason === "SUSPENDED";

  return (
    <div className="min-h-screen w-full flex bg-[#050505] text-white overflow-hidden relative items-center justify-center p-6">
      {/* Background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[60vw] h-[60vw] bg-brand-orange/10 rounded-full blur-[120px] pointer-events-none opacity-50" />
      <div className="absolute bottom-[-5%] right-[-5%] w-[40vw] h-[40vw] bg-red-900/10 rounded-full blur-[100px] pointer-events-none opacity-30" />

      <div className="w-full max-w-[500px] relative z-10 text-center">
        <div className="relative w-32 h-16 mx-auto mb-8">
           <Image
            src="/img/logo.png"
            alt="ASIKA-PRO"
            fill
            className="object-contain"
          />
        </div>

        <div className="bg-[#0D0D0D]/80 backdrop-blur-3xl border border-white/10 rounded-[35px] p-10 shadow-2xl">
          <div className="flex justify-center mb-6">
            {isSuspended ? (
              <div className="h-20 w-20 rounded-full bg-red-500/20 flex items-center justify-center border border-red-500/30">
                <ShieldAlert className="h-10 w-10 text-red-500" />
              </div>
            ) : (
              <div className="h-20 w-20 rounded-full bg-orange-500/20 flex items-center justify-center border border-orange-500/30">
                <AlertTriangle className="h-10 w-10 text-orange-500" />
              </div>
            )}
          </div>

          <h1 className="text-2xl font-black mb-4 uppercase tracking-tighter">
            {isSuspended ? "Accès Suspendu" : "Abonnement Expiré"}
          </h1>

          <div className="w-12 h-1 bg-brand-orange mx-auto mb-6 rounded-full" />

          <p className="text-white/60 text-sm leading-relaxed mb-8">
            {isSuspended ? (
              <>
                L'accès pour l'entreprise <span className="text-white font-bold">{companyName}</span> a été suspendu par l'administration. Veuillez contacter notre service client pour régulariser votre situation.
              </>
            ) : (
              <>
                L'abonnement de <span className="text-white font-bold">{companyName}</span> est arrivé à son terme. Pour continuer à profiter de nos services, veuillez procéder au renouvellement.
              </>
            )}
          </p>

          <div className="bg-white/5 rounded-2xl p-6 border border-white/5 mb-8">
            <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-3">Service Client ASIKA</p>
            <div className="flex items-center justify-center gap-3 text-xl font-black text-brand-orange">
              <Phone className="h-5 w-5" />
              <a href="tel:+22383221696" className="hover:underline">+223 83 22 16 96</a>
            </div>
          </div>

          <Link
            href="/login"
            className="flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            Retour à la connexion
          </Link>
        </div>

        <p className="mt-10 text-[9px] text-white/20 font-black uppercase tracking-[0.5em]">
          Technologie de pointe &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}

export default function ExpiredPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050505] flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-brand-orange"></div></div>}>
      <ExpiredContent />
    </Suspense>
  );
}
