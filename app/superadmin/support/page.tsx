"use client";

import { useEffect, useState } from "react";
import { getSupportTickets, updateTicketStatus } from "@/app/actions/superadmin";
import {
  Search,
  Filter,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  User,
  Building2
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default function SupportPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTickets();
  }, []);

  async function loadTickets() {
    setLoading(true);
    try {
      const data = await getSupportTickets();
      setTickets(data);
    } catch (error) {
      console.error("Erreur lors du chargement des tickets", error);
    } finally {
      setLoading(false);
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "NEW":
        return <span className="px-3 py-1.5 text-[10px] font-black bg-orange-600 text-white rounded-xl uppercase tracking-widest">Nouveau</span>;
      case "IN_PROGRESS":
        return <span className="px-3 py-1.5 text-[10px] font-black bg-[#171717] text-white rounded-xl uppercase tracking-widest">En cours</span>;
      case "RESOLVED":
        return <span className="px-3 py-1.5 text-[10px] font-black bg-neutral-100 text-neutral-400 border border-neutral-200 rounded-xl uppercase tracking-widest">Résolu</span>;
      case "WAITING_RESPONSE":
        return <span className="px-3 py-1.5 text-[10px] font-black bg-orange-100 text-orange-600 rounded-xl uppercase tracking-widest">Attente réponse</span>;
      default:
        return <span className="px-3 py-1.5 text-[10px] font-black bg-neutral-50 text-neutral-500 rounded-xl uppercase tracking-widest">{status}</span>;
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "CRITICAL":
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      case "HIGH":
        return <AlertCircle className="h-4 w-4 text-orange-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-neutral-400" />;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight">SUPPORT CLIENT</h1>
          <p className="text-neutral-500 font-medium mt-1">Gérez les demandes d'assistance des entreprises</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Rechercher un ticket..."
              className="pl-11 pr-4 py-3 text-sm border border-neutral-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-500 w-64 bg-white font-medium"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-3 border border-neutral-200 rounded-2xl text-sm font-black text-neutral-600 hover:bg-neutral-50 uppercase tracking-widest transition-colors">
            <Filter className="h-4 w-4" />
            Filtres
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm">
          <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Total Tickets</p>
          <p className="text-3xl font-black text-neutral-900">{tickets.length}</p>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm border-t-4 border-t-orange-600">
          <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Nouveaux</p>
          <p className="text-3xl font-black text-orange-600">{tickets.filter(t => t.status === 'NEW').length}</p>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm border-t-4 border-t-[#171717]">
          <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">En cours</p>
          <p className="text-3xl font-black text-neutral-900">{tickets.filter(t => t.status === 'IN_PROGRESS').length}</p>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm border-t-4 border-t-neutral-200">
          <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-2">Résolus</p>
          <p className="text-3xl font-black text-neutral-400">{tickets.filter(t => t.status === 'RESOLVED').length}</p>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-100 text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em]">
                <th className="px-8 py-5">Ticket</th>
                <th className="px-8 py-5">Client</th>
                <th className="px-8 py-5">Statut</th>
                <th className="px-8 py-5">Priorité</th>
                <th className="px-8 py-5">Créé le</th>
                <th className="px-8 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-50">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-8 py-16 text-center text-neutral-400 font-black uppercase tracking-widest text-xs">Chargement...</td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-16 text-center text-neutral-400 font-black uppercase tracking-widest text-xs">Aucun ticket trouvé</td>
                </tr>
              ) : (
                tickets.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-neutral-50 transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-neutral-900 uppercase tracking-tight">{ticket.subject}</span>
                        <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider truncate max-w-xs">{ticket.description}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 text-xs font-black text-neutral-700 uppercase tracking-tight">
                          <Building2 className="h-3 w-3 text-orange-600" />
                          {ticket.company?.name}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                          <User className="h-3 w-3" />
                          {ticket.user?.name}
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">{getStatusBadge(ticket.status)}</td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        {getPriorityIcon(ticket.priority)}
                        <span className="text-[10px] font-black text-neutral-600 uppercase tracking-widest">{ticket.priority}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                      {format(new Date(ticket.createdAt), "dd MMM yyyy", { locale: fr })}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button className="p-3 text-neutral-400 hover:text-orange-600 hover:bg-orange-50 rounded-2xl transition-all border border-transparent hover:border-orange-100 shadow-sm">
                        <MessageSquare className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
