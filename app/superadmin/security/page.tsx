"use client";

import { useState } from "react";
import {
  Shield,
  Lock,
  Key,
  Eye,
  EyeOff,
  AlertTriangle,
  FileSearch,
  UserCheck,
  Smartphone,
  Globe,
  History
} from "lucide-react";

export default function SecurityPage() {
  const [showApiKey, setShowApiKey] = useState(false);

  const auditLogs = [
    { id: 1, action: "Connexion réussie", user: "admin@station.ml", ip: "197.0.12.45", date: "Il y a 5 min", status: "success" },
    { id: 2, action: "Modification tarifs", user: "gerant@station.ml", ip: "41.221.15.2", date: "Il y a 22 min", status: "warning" },
    { id: 3, action: "Échec connexion", user: "unknown", ip: "85.10.45.190", date: "Il y a 1 heure", status: "danger" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">SÉCURITÉ & ACCÈS</h1>
        <p className="text-neutral-500 font-medium mt-1">Supervision de la sécurité globale de la plateforme</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* État de la sécurité */}
        <div className="lg:col-span-2 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Shield className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Pare-feu</p>
                  <p className="text-sm font-black text-neutral-900 uppercase">Actif & Protégé</p>
                </div>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-neutral-50 mt-4">
                <span className="text-[10px] font-bold text-neutral-500 uppercase">Menaces bloquées</span>
                <span className="text-xs font-black text-emerald-600">12 ce jour</span>
              </div>
            </div>

            <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
                  <Lock className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">SSL / TLS</p>
                  <p className="text-sm font-black text-neutral-900 uppercase">Certificat Valide</p>
                </div>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-neutral-50 mt-4">
                <span className="text-[10px] font-bold text-neutral-500 uppercase">Expiration</span>
                <span className="text-xs font-black text-orange-600">284 jours</span>
              </div>
            </div>
          </div>

          {/* Journal d'audit simplifié */}
          <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-neutral-100 flex items-center justify-between">
              <h2 className="text-xs font-black text-neutral-900 uppercase tracking-[0.2em] flex items-center gap-2">
                <History className="h-4 w-4 text-orange-600" />
                Activités Suspectes
              </h2>
              <button className="text-[10px] font-black text-orange-600 uppercase tracking-widest hover:underline">Voir tout le log</button>
            </div>
            <div className="divide-y divide-neutral-50">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-8 py-5 flex items-center justify-between hover:bg-neutral-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`h-2 w-2 rounded-full ${
                      log.status === 'success' ? 'bg-emerald-500' :
                      log.status === 'warning' ? 'bg-amber-500' : 'bg-rose-500'
                    }`} />
                    <div>
                      <p className="text-xs font-black text-neutral-900 uppercase">{log.action}</p>
                      <p className="text-[10px] text-neutral-400 font-bold uppercase mt-0.5">{log.user} • {log.ip}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black text-neutral-400 uppercase">{log.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Configuration Rapide */}
        <div className="space-y-6">
          <div className="bg-[#171717] p-8 rounded-[2.5rem] text-white shadow-xl shadow-neutral-900/20">
            <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
              <Key className="h-4 w-4 text-orange-500" />
              Clés API Système
            </h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-neutral-500 uppercase tracking-widest">Clé de Production</label>
                <div className="relative">
                  <input
                    type={showApiKey ? "text" : "password"}
                    readOnly
                    value="sk_live_51MszStationPro2024SecretKey"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-neutral-300 pr-10 outline-none"
                  />
                  <button
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-white transition-colors"
                  >
                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button className="w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                Régénérer la clé
              </button>
            </div>
          </div>

          <div className="bg-rose-50 p-6 rounded-[2rem] border border-rose-100">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
              <div>
                <p className="text-[10px] font-black text-rose-800 uppercase tracking-widest">Zone de Danger</p>
                <p className="text-[10px] text-rose-600 font-bold mt-1 leading-relaxed">
                  Toute modification ici peut affecter la connectivité des pompes IoT et la synchronisation des données.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
