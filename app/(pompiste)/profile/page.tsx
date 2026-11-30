import { getCurrentUser, logoutAction } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import { User, LogOut, Shield, MapPin, Phone, Mail } from "lucide-react";

export default async function ProfilePage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "POMPISTE") {
    redirect("/login");
  }

  return (
    <div className="max-w-md mx-auto space-y-6 pb-24">
      <div className="bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-neutral-100">
        {/* Header Profil */}
        <div className="bg-[#171717] p-8 text-white text-center relative overflow-hidden">
          <div className="relative z-10 flex flex-col items-center">
            <div className="h-24 w-24 bg-orange-600 rounded-[2rem] flex items-center justify-center text-3xl font-black shadow-xl mb-4 border-4 border-neutral-800">
              {user.name?.split(' ').map((n: any) => n[0]).join('') || "U"}
            </div>
            <h2 className="text-2xl font-black tracking-tight">{user.name}</h2>
            <div className="mt-2 px-3 py-1 bg-orange-500/20 text-orange-400 text-[10px] font-black uppercase tracking-widest rounded-full border border-orange-500/30 inline-block">
              {user.role}
            </div>
          </div>
          {/* Décoration fond */}
          <div className="absolute top-[-20px] right-[-20px] h-32 w-32 bg-orange-600/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-[-20px] left-[-20px] h-32 w-32 bg-orange-600/10 rounded-full blur-3xl"></div>
        </div>

        <div className="p-6 space-y-6">
          {/* Infos Station */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest px-2">Ma Station</h3>
            <div className="flex items-center gap-4 p-4 bg-neutral-50 rounded-2xl border border-neutral-100">
              <div className="bg-white p-2.5 rounded-xl shadow-sm">
                <MapPin className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-xs font-black text-neutral-900 uppercase">{user.station?.name || "Station Principale"}</p>
                <p className="text-[10px] text-neutral-500 font-bold uppercase italic">Affectation actuelle</p>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest px-2">Informations personnelles</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-4 p-4 bg-white border border-neutral-100 rounded-2xl">
                <Mail className="h-5 w-5 text-neutral-400" />
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-neutral-400 uppercase">Email</p>
                  <p className="text-sm font-bold text-neutral-900 truncate">{user.email || "Non renseigné"}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 p-4 bg-white border border-neutral-100 rounded-2xl">
                <Shield className="h-5 w-5 text-neutral-400" />
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-neutral-400 uppercase">ID Utilisateur</p>
                  <p className="text-sm font-mono font-bold text-neutral-900 truncate">{user.id}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-6 border-t border-neutral-100">
            <form action={logoutAction}>
              <button
                type="submit"
                className="w-full py-5 bg-neutral-100 text-neutral-900 rounded-[2rem] font-black text-sm uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-3 border-2 border-neutral-200 hover:bg-neutral-200"
              >
                Déconnexion
                <LogOut className="h-5 w-5 text-orange-600" />
              </button>
            </form>
          </div>
        </div>
      </div>

      <p className="text-center text-[10px] text-neutral-400 font-black uppercase tracking-[0.3em]">
        Station Pro v2.0.0
      </p>
    </div>
  );
}
