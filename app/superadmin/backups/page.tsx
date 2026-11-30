"use client";

import { useState } from "react";
import {
  Database,
  Download,
  RotateCcw,
  Plus,
  Calendar,
  HardDrive,
  AlertCircle,
  CheckCircle2,
  Clock,
  MoreVertical,
  ShieldCheck
} from "lucide-react";

export default function BackupsPage() {
  const [isBackingUp, setIsBackingUp] = useState(false);

  const backupHistory = [
    { id: 1, name: "backup_db_20241120_0400.sql", size: "45.2 MB", date: "Aujourd'hui, 04:00", status: "success", type: "Automatique" },
    { id: 2, name: "backup_db_20241119_0400.sql", size: "44.8 MB", date: "Hier, 04:00", status: "success", type: "Automatique" },
    { id: 3, name: "backup_manual_v3.2_final.sql", size: "44.5 MB", date: "18 Nov 2024, 15:30", status: "success", type: "Manuel" },
    { id: 4, name: "backup_db_20241118_0400.sql", size: "44.2 MB", date: "18 Nov 2024, 04:00", status: "error", type: "Automatique" },
  ];

  const handleManualBackup = () => {
    setIsBackingUp(true);
    setTimeout(() => {
      setIsBackingUp(false);
    }, 3000);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">SAUVEGARDES SYSTÈME</h1>
          <p className="text-neutral-500 font-medium mt-1">Gérez la redondance et la récupération de vos données</p>
        </div>
        <button
          onClick={handleManualBackup}
          disabled={isBackingUp}
          className="flex items-center gap-2 px-6 py-4 bg-[#171717] text-white text-xs font-black rounded-2xl hover:bg-neutral-800 transition-all uppercase tracking-widest shadow-xl shadow-neutral-900/20 disabled:opacity-50"
        >
          {isBackingUp ? (
            <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <Plus className="h-4 w-4 text-orange-500" />
          )}
          {isBackingUp ? "Création en cours..." : "Lancer une sauvegarde"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Résumé du stockage */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] border border-neutral-100 shadow-sm">
            <h3 className="text-xs font-black text-neutral-900 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-orange-600" />
              État du Stockage
            </h3>

            <div className="space-y-6">
              <div>
                <div className="flex justify-between items-end mb-2">
                  <span className="text-[10px] font-black text-neutral-400 uppercase">Espace Utilisé</span>
                  <span className="text-sm font-black text-neutral-900 tracking-tighter">1.2 GB / 5 GB</span>
                </div>
                <div className="h-3 w-full bg-neutral-100 rounded-full overflow-hidden">
                  <div className="h-full bg-orange-500 w-[24%] rounded-full shadow-inner" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                  <p className="text-[9px] font-black text-neutral-400 uppercase mb-1">Total Fichiers</p>
                  <p className="text-xl font-black text-neutral-900">42</p>
                </div>
                <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100">
                  <p className="text-[9px] font-black text-neutral-400 uppercase mb-1">Rétention</p>
                  <p className="text-xl font-black text-neutral-900">30j</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-emerald-50 p-6 rounded-[2rem] border border-emerald-100">
             <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest">Auto-Backup</p>
                <p className="text-[10px] text-emerald-600 font-bold mt-1 leading-relaxed">
                  Les sauvegardes automatiques sont configurées tous les jours à 04:00 AM (Heure de Bamako).
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Historique des sauvegardes */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-neutral-100 bg-neutral-50/50">
              <h2 className="text-xs font-black text-neutral-900 uppercase tracking-[0.2em]">
                Historique des Sauvegardes
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-neutral-50/30 text-neutral-400 text-[10px] font-black uppercase tracking-[0.2em] border-b border-neutral-50">
                  <tr>
                    <th className="px-8 py-4">Fichier</th>
                    <th className="px-8 py-4">Date</th>
                    <th className="px-8 py-4">Taille</th>
                    <th className="px-8 py-4 text-center">Statut</th>
                    <th className="px-8 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-50 text-[11px] font-bold">
                  {backupHistory.map((backup) => (
                    <tr key={backup.id} className="hover:bg-neutral-50 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <Database className={`h-4 w-4 ${backup.status === 'success' ? 'text-neutral-400' : 'text-rose-400'}`} />
                          <span className="text-neutral-900 font-black">{backup.name}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-neutral-500 uppercase flex items-center gap-2">
                        <Clock className="h-3 w-3" /> {backup.date}
                      </td>
                      <td className="px-8 py-5 text-neutral-900">{backup.size}</td>
                      <td className="px-8 py-5">
                        <div className="flex justify-center">
                          {backup.status === 'success' ? (
                            <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-600 text-[9px] uppercase font-black border border-emerald-100 flex items-center gap-1">
                              <CheckCircle2 className="h-2.5 w-2.5" /> OK
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 text-[9px] uppercase font-black border border-rose-100 flex items-center gap-1">
                              <AlertCircle className="h-2.5 w-2.5" /> Échec
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button title="Télécharger" className="p-2 hover:bg-white rounded-xl text-neutral-400 hover:text-orange-600 border border-transparent hover:border-neutral-100 transition-all">
                            <Download className="h-4 w-4" />
                          </button>
                          <button title="Restaurer" className="p-2 hover:bg-white rounded-xl text-neutral-400 hover:text-rose-600 border border-transparent hover:border-neutral-100 transition-all">
                            <RotateCcw className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-8 py-4 bg-neutral-50 border-t border-neutral-100 text-center">
              <button className="text-[10px] font-black text-neutral-400 uppercase tracking-widest hover:text-neutral-900 transition-colors">
                Charger les sauvegardes plus anciennes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
