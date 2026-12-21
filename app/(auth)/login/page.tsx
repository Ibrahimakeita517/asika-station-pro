import LoginForm from "@/components/auth/LoginForm";
import {
  Fuel, Database, BarChart3, Users, Wallet, Bell,
  ShieldCheck, Zap, Smartphone, Truck, Wrench, Receipt
} from "lucide-react";
import Image from "next/image";

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full flex bg-[#050505] text-white overflow-hidden relative">

      {/* --- ÉLÉMENTS DE DESIGN D'ARRIÈRE-PLAN --- */}
      {/* Grand halo orange en haut à gauche */}
      <div className="absolute top-[-10%] left-[-10%] w-[60vw] h-[60vw] bg-brand-orange/10 rounded-full blur-[120px] pointer-events-none opacity-50" />
      {/* Halo bleu/nuit en bas à droite pour le contraste */}
      <div className="absolute bottom-[-5%] right-[-5%] w-[40vw] h-[40vw] bg-blue-900/10 rounded-full blur-[100px] pointer-events-none" />
      {/* Grille de points subtile */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none mix-blend-overlay" />

      {/* --- CONTENU --- */}
      <div className="flex w-full z-10 flex-col lg:flex-row">

        {/* SECTION GAUCHE : L'EXPÉRIENCE MARQUE (Desktop) */}
        <div className="hidden lg:flex lg:w-3/5 p-20 flex-col justify-between">
          <div>
            {/* Logo ASIKA-PRO (Taille idéale : Lisible et Élégant) */}
            <div className="mb-10 group">
              <div className="relative w-[250px] h-20 transition-transform duration-500 group-hover:scale-105">
                <Image
                  src="/img/logo.png"
                  alt="ASIKA-PRO"
                  fill
                  className="object-contain object-left"
                  priority
                />
              </div>
            </div>

            {/* Titre Artistique */}
            <div className="max-w-2xl">
              <h1 className="text-7xl font-black leading-[0.9] mb-8 tracking-tighter">
                PILOTEZ <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-orange via-orange-400 to-white">L'ÉNERGIE</span> <br />
                EN TEMPS RÉEL.
              </h1>
              <p className="text-xl text-white/40 font-medium max-w-md leading-relaxed border-l-2 border-brand-orange pl-6">
                Plus qu'une gestion, une vision précise de chaque goutte, chaque vente, chaque seconde de votre activité.
              </p>
            </div>
          </div>

          {/* Fonctionnalités avec Icônes Dédiées - 12 Points Clés */}
          <div className="grid grid-cols-2 gap-x-12 gap-y-5 max-w-2xl">
            {[
              { icon: Fuel, label: "Ventes de la journée" },
              { icon: Database, label: "Niveau des réservoirs" },
              { icon: Wallet, label: "Argent encaissé" },
              { icon: BarChart3, label: "Calcul des bénéfices" },
              { icon: Users, label: "Heures des pompistes" },
              { icon: Receipt, label: "Dépenses de la station" },
              { icon: ShieldCheck, label: "Protection contre le vol" },
              { icon: Zap, label: "Mise à jour des prix" },
              { icon: Smartphone, label: "Accès sur smartphone" },
              { icon: Bell, label: "Alertes par SMS" },
              { icon: Truck, label: "Arrivée des camions" },
              { icon: Wrench, label: "Pannes & Entretiens" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-4 text-white/20 hover:text-white/80 transition-all cursor-default group">
                <item.icon className="w-5 h-5 group-hover:text-brand-orange transition-colors" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION DROITE : LE PORTAIL DE CONNEXION */}
        <div className="flex-1 flex items-center justify-center p-6 relative">

          {/* Le "Glass Panel" */}
          <div className="w-full max-w-[460px] relative group">
            {/* Effet de bordure lumineuse au hover */}
            <div className="absolute -inset-1 bg-gradient-to-r from-brand-orange/20 to-transparent rounded-[40px] blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>

            <div className="relative bg-[#0D0D0D]/80 backdrop-blur-3xl border border-white/10 rounded-[35px] p-10 shadow-2xl overflow-hidden">

              {/* Header du formulaire avec Logo */}
              <div className="mb-10 flex flex-col items-center lg:items-start">
                <div className="relative w-14 h-14 mb-6">
                  <Image
                    src="/img/logo.png"
                    alt="Logo ASIKA"
                    fill
                    className="object-contain"
                  />
                </div>
                <h2 className="text-3xl font-black mb-2">Bienvenue</h2>
                <div className="flex items-center gap-2 text-white/40 text-sm">
                  <span>Authentification sécurisée requise</span>
                  <div className="w-1 h-1 bg-brand-orange rounded-full animate-pulse" />
                </div>
              </div>

              <LoginForm />

              {/* Pied de page du formulaire */}
              <div className="mt-12 flex flex-col items-center gap-6">
                <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                <p className="text-[10px] text-white/20 font-black uppercase tracking-[0.5em] text-center">
                  Technologie de pointe &copy; {new Date().getFullYear()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- LOGO MOBILE --- */}
      <div className="lg:hidden absolute top-8 left-8">
        <div className="relative w-40 h-16">
          <Image
            src="/img/logo.png"
            alt="ASIKA-PRO"
            fill
            className="object-contain object-left"
          />
        </div>
      </div>
    </div>
  );
}
