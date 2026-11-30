import { getCurrentUser } from "@/app/actions/auth";
import { User, Mail, Shield, Building2, MapPin, Calendar } from "lucide-react";
import { redirect } from "next/navigation";

export default async function ProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">Mon Profil</h1>
          <p className="text-neutral-500 text-sm font-medium">Gérez vos informations personnelles et professionnelles.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Carte Identité */}
        <div className="md:col-span-1">
          <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm p-8 flex flex-col items-center text-center">
            <div className="h-32 w-32 bg-orange-600 rounded-[2.5rem] flex items-center justify-center text-white text-4xl font-black shadow-xl shadow-orange-900/20 mb-6">
              {user.name.split(" ").map(n => n[0]).join("").toUpperCase()}
            </div>
            <h2 className="text-xl font-black text-neutral-900 uppercase tracking-tighter">{user.name}</h2>
            <p className="text-xs font-black text-orange-600 uppercase tracking-[0.2em] mt-2">{user.role}</p>
          </div>
        </div>

        {/* Détails */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-neutral-100 bg-neutral-50/50">
              <h3 className="text-[10px] font-black text-neutral-900 uppercase tracking-[0.2em]">Informations de compte</h3>
            </div>
            <div className="p-8 space-y-6">
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-neutral-100 flex items-center justify-center">
                  <Mail className="h-5 w-5 text-neutral-400" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-neutral-400 uppercase tracking-widest">Email Professionnel</p>
                  <p className="text-sm font-bold text-neutral-900">{user.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-neutral-100 flex items-center justify-center">
                  <Shield className="h-5 w-5 text-neutral-400" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-neutral-400 uppercase tracking-widest">Rôle & Permissions</p>
                  <p className="text-sm font-bold text-neutral-900">{user.role === 'GERANT' ? 'Gérant de Station' : user.role}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-neutral-100 bg-neutral-50/50">
              <h3 className="text-[10px] font-black text-neutral-900 uppercase tracking-[0.2em]">Affectation Professionnelle</h3>
            </div>
            <div className="p-8 space-y-6">
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-neutral-100 flex items-center justify-center">
                  <Building2 className="h-5 w-5 text-neutral-400" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-neutral-400 uppercase tracking-widest">Station Assignée</p>
                  <p className="text-sm font-bold text-neutral-900">{user.station?.name || "Non assignée"}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-neutral-100 flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-neutral-400" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-neutral-400 uppercase tracking-widest">Localisation</p>
                  <p className="text-sm font-bold text-neutral-900">{user.station?.location || "N/A"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
