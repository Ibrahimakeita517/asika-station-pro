import {
  Settings,
  Building2,
  ShieldCheck,
  BellRing,
  CreditCard,
  ChevronRight,
  Save,
  Globe
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function PdgSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-brand-black tracking-tight flex items-center gap-3">
          <Settings className="h-8 w-8 text-brand-orange" />
          Paramètres Entreprise
        </h1>
        <p className="text-gray-500 mt-2 font-medium">Configurez les règles de gestion et l'identité de votre groupe.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-4">
           {[
             { name: "Informations Générales", icon: Building2, active: true },
             { name: "Sécurité & Seuils", icon: ShieldCheck, active: false },
             { name: "Notifications & Alertes", icon: BellRing, active: false },
             { name: "Facturation & Plans", icon: CreditCard, active: false },
             { name: "Intégrations API", icon: Globe, active: false }
           ].map((item, i) => (
             <button
               key={i}
               className={`w-full flex items-center justify-between p-4 rounded-[2rem] text-sm font-bold transition-all ${
                 item.active ? 'bg-white shadow-xl text-brand-orange border-l-4 border-brand-orange' : 'text-gray-600 hover:bg-white/50'
               }`}
             >
               <div className="flex items-center gap-3">
                 <item.icon className={`h-5 w-5 ${item.active ? 'text-brand-orange' : 'text-gray-400'}`} />
                 {item.name}
               </div>
               <ChevronRight className={`h-4 w-4 ${item.active ? 'text-brand-orange' : 'text-gray-300'}`} />
             </button>
           ))}
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden">
            <CardHeader className="bg-brand-black text-white p-6">
               <CardTitle className="text-lg font-black uppercase tracking-tight">Identité de l'Entreprise</CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">Nom Commercial</Label>
                    <Input defaultValue="GROUPE ASINKA MALI" className="border-gray-100 bg-gray-50 font-bold rounded-2xl h-11 focus:ring-brand-orange" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">NIF (Fiscal)</Label>
                    <Input defaultValue="087654321-M" className="border-gray-100 bg-gray-50 font-bold rounded-2xl h-11 focus:ring-brand-orange" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">Siège Social</Label>
                    <Input defaultValue="Hamdallaye ACI 2000, Bamako" className="border-gray-100 bg-gray-50 font-bold rounded-2xl h-11 focus:ring-brand-orange" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">Devise par défaut</Label>
                    <Input defaultValue="FCFA (XOF)" className="border-gray-100 bg-gray-50 font-bold rounded-2xl h-11 focus:ring-brand-orange" />
                  </div>
               </div>

               <div className="pt-4">
                  <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest px-1">Logo de l'entreprise</Label>
                  <div className="mt-2 flex items-center gap-6">
                     <div className="h-20 w-20 rounded-3xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400">
                        <Building2 className="h-8 w-8" />
                     </div>
                     <Button variant="outline" size="sm" className="rounded-2xl border-gray-200 text-gray-600 font-bold px-6">Changer le logo</Button>
                  </div>
               </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-xl rounded-[2rem] overflow-hidden">
            <CardHeader className="bg-brand-black text-white p-6">
               <CardTitle className="text-lg font-black uppercase tracking-tight">Seuils de Gouvernance</CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
               <div className="space-y-4">
                  <div className="flex items-center justify-between p-6 bg-orange-50/50 rounded-3xl border border-orange-100">
                     <div>
                        <p className="text-sm font-black text-brand-black">Approbation PDG automatique</p>
                        <p className="text-xs text-gray-500 font-medium">Seuil à partir duquel votre validation est requise pour une dépense.</p>
                     </div>
                     <div className="flex items-center gap-3">
                        <Input defaultValue="500.000" className="w-32 border-orange-200 bg-white text-right font-black text-brand-orange rounded-xl" />
                        <span className="text-xs font-black text-brand-orange">FCFA</span>
                     </div>
                  </div>

                  <div className="flex items-center justify-between p-6 bg-gray-50 rounded-3xl border border-gray-100">
                     <div>
                        <p className="text-sm font-black text-brand-black">Alerte Écart de Trésorerie</p>
                        <p className="text-xs text-gray-500 font-medium">Notification si l'écart cumulé dépasse ce montant sur une station.</p>
                     </div>
                     <div className="flex items-center gap-3">
                        <Input defaultValue="25.000" className="w-32 border-gray-200 bg-white text-right font-black text-brand-black rounded-xl" />
                        <span className="text-xs font-black text-gray-400">FCFA</span>
                     </div>
                  </div>
               </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
             <Button variant="ghost" className="font-bold text-gray-400 hover:text-brand-black">Annuler les modifications</Button>
             <Button className="bg-brand-orange hover:bg-brand-orange/90 text-white font-black rounded-2xl px-8 h-12 flex gap-2 shadow-lg shadow-brand-orange/20">
               <Save className="h-4 w-4" />
               Enregistrer les paramètres
             </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
