"use client";

import { useState } from "react";
import {
  Bell,
  Send,
  Users,
  Building2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Mail,
  Search,
  Filter,
  Trash2,
  Info
} from "lucide-react";

export default function NotificationsPage() {
  const [activeTab, setActiveTab] = useState("history");
  const [isSending, setIsSending] = useState(false);

  const notificationHistory = [
    { id: 1, title: "Maintenance Programmée", target: "Tous les utilisateurs", date: "Il y a 2h", status: "sent", type: "system" },
    { id: 2, title: "Mise à jour des tarifs", target: "Gérants uniquement", date: "Hier, 18:30", status: "sent", type: "info" },
    { id: 3, title: "Alerte Sécurité", target: "Administrateurs", date: "18 Nov, 10:15", status: "failed", type: "alert" },
  ];

  const handleSend = () => {
    setIsSending(true);
    setTimeout(() => setIsSending(false), 2000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">CENTRE DE NOTIFICATIONS</h1>
        <p className="text-neutral-500 font-medium mt-1">Diffusez des messages et gérez les alertes plateforme</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Colonne de gauche : Formulaire d'envoi */}
        <div className="w-full lg:w-[400px] space-y-6">
          <div className="bg-[#171717] p-8 rounded-[2.5rem] text-white shadow-xl shadow-neutral-900/20">
            <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
              <Send className="h-4 w-4 text-orange-500" />
              Diffuser un message
            </h3>

            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest ml-1">Cible</label>
                <select className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:border-orange-500 transition-all">
                  <option value="all">Tous les utilisateurs</option>
                  <option value="managers">Gérants de station</option>
                  <option value="pdg">Propriétaires (PDG)</option>
                  <option value="pompistes">Pompistes</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest ml-1">Titre du message</label>
                <input
                  type="text"
                  placeholder="Ex: Maintenance du serveur..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:border-orange-500 transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest ml-1">Contenu</label>
                <textarea
                  rows={4}
                  placeholder="Écrivez votre message ici..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:border-orange-500 transition-all"
                ></textarea>
              </div>

              <div className="flex gap-4 py-2">
                 <label className="flex items-center gap-2 cursor-pointer group">
                   <div className="h-5 w-5 rounded-md border border-white/20 bg-white/5 flex items-center justify-center group-hover:border-orange-500 transition-all">
                     <Smartphone className="h-3 w-3 text-orange-500" />
                   </div>
                   <span className="text-[9px] font-black uppercase text-neutral-400">Push</span>
                 </label>
                 <label className="flex items-center gap-2 cursor-pointer group">
                   <div className="h-5 w-5 rounded-md border border-white/20 bg-white/5 flex items-center justify-center group-hover:border-orange-500 transition-all">
                     <Mail className="h-3 w-3 text-orange-500" />
                   </div>
                   <span className="text-[9px] font-black uppercase text-neutral-400">E-mail</span>
                 </label>
              </div>

              <button
                onClick={handleSend}
                disabled={isSending}
                className="w-full py-4 bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-black rounded-xl transition-all uppercase tracking-widest shadow-lg shadow-orange-900/20 flex items-center justify-center gap-2"
              >
                {isSending ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <Send className="h-3.5 w-3.5" />}
                Envoyer la notification
              </button>
            </div>
          </div>

          <div className="bg-blue-50 p-6 rounded-[2rem] border border-blue-100">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 shrink-0" />
              <div>
                <p className="text-[10px] font-black text-blue-800 uppercase tracking-widest">Conseil</p>
                <p className="text-[10px] text-blue-600 font-bold mt-1 leading-relaxed">
                  Utilisez les notifications Push pour les messages urgents. Pour les rapports longs, privilégiez l'email.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Colonne de droite : Historique */}
        <div className="flex-1">
          <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
              <h2 className="text-xs font-black text-neutral-900 uppercase tracking-[0.2em] flex items-center gap-2">
                <Bell className="h-4 w-4 text-orange-600" />
                Historique des envois
              </h2>
              <div className="flex gap-2">
                 <button className="p-2 text-neutral-400 hover:text-neutral-900 transition-colors"><Search className="h-4 w-4" /></button>
                 <button className="p-2 text-neutral-400 hover:text-neutral-900 transition-colors"><Filter className="h-4 w-4" /></button>
              </div>
            </div>

            <div className="divide-y divide-neutral-50">
              {notificationHistory.map((notif) => (
                <div key={notif.id} className="px-8 py-6 flex items-center justify-between hover:bg-neutral-50/50 transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-2xl flex items-center justify-center ${
                      notif.type === 'alert' ? 'bg-rose-50 text-rose-600' :
                      notif.type === 'system' ? 'bg-[#171717] text-white' : 'bg-orange-50 text-orange-600'
                    }`}>
                      {notif.type === 'alert' ? <AlertCircle className="h-6 w-6" /> : <Bell className="h-6 w-6" />}
                    </div>
                    <div>
                      <p className="text-sm font-black text-neutral-900 uppercase tracking-tight">{notif.title}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-[9px] font-black text-neutral-400 uppercase flex items-center gap-1">
                          <Users className="h-3 w-3" /> {notif.target}
                        </span>
                        <span className="text-[9px] font-black text-neutral-400 uppercase flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {notif.date}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {notif.status === 'sent' ? (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-widest border border-emerald-100 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Envoyé
                      </span>
                    ) : (
                      <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-[9px] font-black uppercase tracking-widest border border-rose-100 flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5" /> Échec
                      </span>
                    )}
                    <button className="p-2 text-neutral-300 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-all">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-8 text-center bg-neutral-50/30">
              <button className="text-[10px] font-black text-neutral-400 hover:text-neutral-900 uppercase tracking-[0.2em] transition-colors">
                Voir toutes les notifications archivées
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
