"use client";

import { useState, useEffect } from "react";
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
  Info,
  Check,
  X
} from "lucide-react";
import { broadcastNotification, getNotificationHistory, getCompaniesList } from "@/app/actions/superadmin";
import { toast } from "sonner";

export default function NotificationsPage() {
  const [isSending, setIsSending] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [targetType, setTargetType] = useState<"ALL" | "COMPANIES" | "ROLES">("ALL");
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [channels, setChannels] = useState<("PUSH" | "EMAIL")[]>(["PUSH"]);
  const [type, setType] = useState<"info" | "alert" | "system">("info");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const [historyRes, companiesRes] = await Promise.all([
      getNotificationHistory(),
      getCompaniesList()
    ]);

    if (Array.isArray(historyRes)) {
      setHistory(historyRes);
    } else if (historyRes && typeof historyRes === 'object' && 'success' in historyRes && !historyRes.success) {
      toast.error(historyRes.error || "Erreur lors du chargement de l'historique");
    }

    if (Array.isArray(companiesRes)) {
      setCompanies(companiesRes);
    } else if (companiesRes && typeof companiesRes === 'object' && 'success' in companiesRes && !companiesRes.success) {
       toast.error(companiesRes.error || "Erreur lors du chargement des entreprises");
    }
    setLoading(false);
  };

  const handleSend = async () => {
    if (!title || !content) {
      toast.error("Veuillez remplir le titre et le contenu");
      return;
    }

    setIsSending(true);
    try {
      const res = await broadcastNotification({
        title,
        content,
        targetType,
        targetIds: targetType === "COMPANIES" ? selectedCompanies : (targetType === "ROLES" ? selectedRoles : undefined),
        channels,
        type
      });

      if (res.success) {
        toast.success("Notification envoyée avec succès");
        setTitle("");
        setContent("");
        fetchData();
      } else {
        toast.error(res.error || "Erreur lors de l'envoi");
      }
    } catch (error) {
      toast.error("Une erreur est survenue");
    } finally {
      setIsSending(false);
    }
  };

  const toggleChannel = (channel: "PUSH" | "EMAIL") => {
    if (channels.includes(channel)) {
      setChannels(channels.filter(c => c !== channel));
    } else {
      setChannels([...channels, channel]);
    }
  };

  const toggleCompany = (companyId: string) => {
    if (selectedCompanies.includes(companyId)) {
      setSelectedCompanies(selectedCompanies.filter(id => id !== companyId));
    } else {
      setSelectedCompanies([...selectedCompanies, companyId]);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">CENTRE DE NOTIFICATIONS</h1>
        <p className="text-neutral-500 font-medium mt-1">Diffusez des messages et gérez les alertes plateforme</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Colonne de gauche : Formulaire d'envoi */}
        <div className="w-full lg:w-[450px] space-y-6">
          <div className="bg-[#171717] p-8 rounded-[2.5rem] text-white shadow-xl shadow-neutral-900/20">
            <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
              <Send className="h-4 w-4 text-orange-500" />
              Diffuser un message
            </h3>

            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest ml-1">Type de message</label>
                <div className="flex gap-2">
                  {["info", "alert", "system"].map((t) => (
                    <button
                      key={t}
                      onClick={() => setType(t as any)}
                      className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border ${
                        type === t
                          ? "bg-orange-600 border-orange-600 text-white"
                          : "bg-white/5 border-white/10 text-neutral-400 hover:border-white/20"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest ml-1">Cible</label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as any)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:border-orange-500 transition-all"
                >
                  <option value="ALL">Tous les utilisateurs</option>
                  <option value="COMPANIES">Entreprises spécifiques</option>
                  <option value="ROLES">Rôles spécifiques</option>
                </select>
              </div>

              {targetType === "COMPANIES" && (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                  <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest ml-1">Sélectionner les entreprises</label>
                  <div className="grid grid-cols-1 gap-2">
                    {companies.map(c => (
                      <button
                        key={c.id}
                        onClick={() => toggleCompany(c.id)}
                        className={`text-left px-4 py-2 rounded-lg text-[10px] font-bold transition-all flex items-center justify-between ${
                          selectedCompanies.includes(c.id)
                            ? "bg-orange-600/20 border border-orange-600/50 text-orange-400"
                            : "bg-white/5 border border-white/10 text-neutral-400"
                        }`}
                      >
                        {c.name}
                        {selectedCompanies.includes(c.id) && <Check className="h-3 w-3" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {targetType === "ROLES" && (
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest ml-1">Sélectionner les rôles</label>
                  <div className="flex flex-wrap gap-2">
                    {["PDG", "CONTROLEUR", "GERANT", "POMPISTE"].map(role => (
                      <button
                        key={role}
                        onClick={() => {
                          if (selectedRoles.includes(role)) setSelectedRoles(selectedRoles.filter(r => r !== role));
                          else setSelectedRoles([...selectedRoles, role]);
                        }}
                        className={`px-3 py-2 rounded-lg text-[9px] font-black transition-all border ${
                          selectedRoles.includes(role)
                            ? "bg-orange-600 border-orange-600 text-white"
                            : "bg-white/5 border-white/10 text-neutral-400"
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest ml-1">Titre du message</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Maintenance du serveur..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:border-orange-500 transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest ml-1">Contenu</label>
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Écrivez votre message ici..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:border-orange-500 transition-all"
                ></textarea>
              </div>

              <div className="flex gap-4 py-2">
                 <button
                  onClick={() => toggleChannel("PUSH")}
                  className="flex items-center gap-2 cursor-pointer group outline-none"
                >
                   <div className={`h-5 w-5 rounded-md border flex items-center justify-center transition-all ${
                     channels.includes("PUSH") ? "bg-orange-600 border-orange-600" : "border-white/20 bg-white/5"
                   }`}>
                     <Smartphone className={`h-3 w-3 ${channels.includes("PUSH") ? "text-white" : "text-orange-500"}`} />
                   </div>
                   <span className={`text-[9px] font-black uppercase ${channels.includes("PUSH") ? "text-white" : "text-neutral-400"}`}>Push</span>
                 </button>
                 <button
                  onClick={() => toggleChannel("EMAIL")}
                  className="flex items-center gap-2 cursor-pointer group outline-none"
                >
                   <div className={`h-5 w-5 rounded-md border flex items-center justify-center transition-all ${
                     channels.includes("EMAIL") ? "bg-orange-600 border-orange-600" : "border-white/20 bg-white/5"
                   }`}>
                     <Mail className={`h-3 w-3 ${channels.includes("EMAIL") ? "text-white" : "text-orange-500"}`} />
                   </div>
                   <span className={`text-[9px] font-black uppercase ${channels.includes("EMAIL") ? "text-white" : "text-neutral-400"}`}>E-mail</span>
                 </button>
              </div>

              <button
                onClick={handleSend}
                disabled={isSending || !title || !content || channels.length === 0}
                className="w-full py-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[10px] font-black rounded-xl transition-all uppercase tracking-widest shadow-lg shadow-orange-900/20 flex items-center justify-center gap-2"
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

            <div className="divide-y divide-neutral-50 max-h-[700px] overflow-y-auto custom-scrollbar">
              {loading ? (
                <div className="p-12 text-center text-neutral-400 font-bold text-xs uppercase tracking-widest">Chargement...</div>
              ) : history.length === 0 ? (
                <div className="p-12 text-center text-neutral-400 font-bold text-xs uppercase tracking-widest">Aucune notification envoyée</div>
              ) : (
                history.map((notif) => (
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
                            <Users className="h-3 w-3" /> {
                              notif.targetType === "ALL" ? "Tous" :
                              notif.targetType === "COMPANIES" ? "Sélection Entreprises" : "Rôles"
                            }
                          </span>
                          <span className="text-[9px] font-black text-neutral-400 uppercase flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {new Date(notif.createdAt).toLocaleString('fr-FR')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {notif.status === 'SENT' ? (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-widest border border-emerald-100 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Envoyé
                        </span>
                      ) : (
                        <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-[9px] font-black uppercase tracking-widest border border-rose-100 flex items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5" /> Échec
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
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
