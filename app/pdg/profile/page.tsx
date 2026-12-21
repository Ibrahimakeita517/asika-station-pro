import { requireTenantUser } from "@/lib/tenant-security";
import { User, Mail, Phone, Calendar, Shield, MapPin, Building2 } from "lucide-react";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { ProfileSecurityClient } from "./ProfileSecurityClient";

export default async function PdgProfilePage() {
  const user = await requireTenantUser(["PDG"]);

  const dbUser = await db.query.users.findFirst({
    where: eq(users.id, user.id),
    with: {
      company: true,
    }
  });

  if (!dbUser) return null;

  const profileStats = [
    { label: "Nom Complet", value: dbUser.name, icon: User },
    { label: "Email Professionnel", value: dbUser.email, icon: Mail },
    { label: "Téléphone", value: dbUser.phone || "Non renseigné", icon: Phone },
    { label: "Rôle", value: "Président Directeur Général", icon: Shield, color: "text-brand-orange" },
    { label: "Membre depuis", value: format(new Date(dbUser.createdAt), "MMMM yyyy", { locale: fr }), icon: Calendar },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black !text-slate-900 tracking-tight">Profil Dirigeant</h1>
        <p className="!text-slate-500 font-medium">Gérez vos informations personnelles et les accès de sécurité.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Card */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-orange/5 rounded-full -mr-16 -mt-16" />

            <div className="relative flex flex-col items-center">
              <div className="h-24 w-24 bg-brand-orange rounded-3xl flex items-center justify-center text-white text-3xl font-black shadow-xl shadow-brand-orange/20 mb-4">
                {dbUser.name.split(' ').map(n => n[0]).join('').toUpperCase()}
              </div>
              <h2 className="text-xl font-black !text-slate-900 text-center">{dbUser.name}</h2>
              <p className="text-brand-orange font-bold text-sm uppercase tracking-wider mt-1">PDG ASIKA-PRO</p>

              <div className="mt-8 w-full space-y-4">
                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <Building2 className="h-5 w-5 !text-slate-400" />
                  <div>
                    <p className="text-[10px] font-black !text-slate-400 uppercase tracking-widest leading-none">Entreprise</p>
                    <p className="text-sm font-bold !text-slate-900 mt-1">{dbUser.company?.name || "ASIKA GROUP"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <MapPin className="h-5 w-5 !text-slate-400" />
                  <div>
                    <p className="text-[10px] font-black !text-slate-400 uppercase tracking-widest leading-none">Siège Social</p>
                    <p className="text-sm font-bold !text-slate-900 mt-1">{dbUser.company?.address || "Bamako, Mali"}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-black !text-slate-900 flex items-center gap-2">
                <User className="h-5 w-5 text-brand-orange" />
                Informations Personnelles
              </h3>
              <button className="text-xs font-bold text-brand-orange hover:underline uppercase tracking-wider">
                Modifier le profil
              </button>
            </div>

            <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              {profileStats.map((stat, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center gap-2 !text-slate-400">
                    <stat.icon className="h-4 w-4" />
                    <span className="text-[10px] font-black uppercase tracking-widest">{stat.label}</span>
                  </div>
                  <p className={cn(
                    "text-base font-bold !text-slate-900",
                    stat.color
                  )}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <ProfileSecurityClient is2FAEnabled={dbUser.twoFactorEnabled} />
        </div>
      </div>
    </div>
  );
}
