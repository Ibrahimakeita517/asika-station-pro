"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  Save,
  Globe,
  Mail,
  Phone,
  MapPin,
  Shield,
  Clock,
  Database,
  Bell,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
// Import getPlatformSettings when implemented

export default function PlatformSettingsPage() {
  const [activeTab, setActiveTab] = useState("general");
  const [saving, setSaving] = useState(false);

  const tabs = [
    { id: "general", label: "Informations Générales", icon: Globe },
    { id: "billing", label: "Abonnements & Tarifs", icon: Clock },
    { id: "security", label: "Sécurité & Accès", icon: Shield },
    { id: "notifications", label: "Notifications", icon: Bell },
  ];

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">PARAMÈTRES PLATEFORME</h1>
        <p className="text-neutral-500 font-medium mt-1">Configurez les options globales de STATION PRO</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-10">
        {/* Sidebar Tabs */}
        <div className="w-full lg:w-72 space-y-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-4 px-6 py-4 text-xs font-black rounded-2xl transition-all uppercase tracking-widest ${
                activeTab === tab.id
                  ? "bg-[#171717] text-white shadow-xl shadow-neutral-900/20 translate-x-2"
                  : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
              }`}
            >
              <tab.icon className={`h-5 w-5 ${activeTab === tab.id ? 'text-orange-600' : ''}`} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden">
          <div className="px-8 py-6 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
            <h2 className="text-xs font-black text-neutral-900 uppercase tracking-[0.2em]">
              {tabs.find(t => t.id === activeTab)?.label}
            </h2>
            <button
              className="flex items-center gap-2 px-6 py-3 bg-orange-600 text-white text-[10px] font-black rounded-xl hover:bg-orange-700 transition-all uppercase tracking-widest shadow-lg shadow-orange-900/20"
              onClick={() => {
                setSaving(true);
                setTimeout(() => setSaving(false), 1000);
              }}
            >
              {saving ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <Save className="h-4 w-4" />}
              Sauvegarder
            </button>
          </div>

          <div className="p-10 space-y-10">
            {activeTab === "general" && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Nom de la Plateforme</label>
                    <input type="text" defaultValue="STATION PRO" className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold text-neutral-900 transition-all" />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Devise Principale</label>
                    <input type="text" defaultValue="FCFA" className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold text-neutral-900 transition-all" />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">E-mail de Support</label>
                    <input type="email" defaultValue="support@stationpro.com" className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold text-neutral-900 transition-all" />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Téléphone de Support</label>
                    <input type="text" defaultValue="+223 00 00 00 00" className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold text-neutral-900 transition-all" />
                  </div>
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Adresse Administrative</label>
                  <textarea rows={3} defaultValue="Bamako, Mali" className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold text-neutral-900 transition-all"></textarea>
                </div>
              </div>
            )}

            {activeTab === "billing" && (
              <div className="space-y-8">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Période d'essai (jours)</label>
                    <input type="number" defaultValue="14" className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold text-neutral-900 transition-all" />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-neutral-400 uppercase tracking-widest ml-1">Période de grâce (jours)</label>
                    <input type="number" defaultValue="3" className="w-full px-5 py-4 bg-neutral-50 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold text-neutral-900 transition-all" />
                  </div>
                </div>
                <div className="p-6 bg-orange-50 rounded-[1.5rem] border border-orange-100 flex gap-4">
                  <AlertCircle className="h-6 w-6 text-orange-600 shrink-0" />
                  <p className="text-[10px] text-orange-800 font-black uppercase leading-relaxed tracking-wider">
                    Note: La période de grâce permet aux entreprises de continuer à utiliser la plateforme après expiration pendant quelques jours avant la suspension effective.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
