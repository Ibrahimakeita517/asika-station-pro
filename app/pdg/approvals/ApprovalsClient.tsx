"use client";

import {
  BellRing,
  CheckCircle2,
  XCircle,
  Clock,
  Filter,
  Search,
  ExternalLink,
  AlertCircle,
  Banknote,
  ChevronRight,
  MessageSquare
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { decideApproval } from "@/app/actions/pdg";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

interface ApprovalsClientProps {
  initialApprovals: any[];
  expenseApprovalThreshold: string;
  currency: string;
}

export default function ApprovalsClient({
  initialApprovals,
  expenseApprovalThreshold,
  currency,
}: ApprovalsClientProps) {
  const [filter, setFilter] = useState("PENDING");
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();

  const handleDecision = async (id: string, status: "APPROVED" | "REJECTED") => {
    const res = await decideApproval(id, status);
    if (res.success) {
      router.refresh();
    } else {
      alert("Erreur: " + res.error);
    }
  };

  const filteredApprovals = initialApprovals
    .filter(a => filter === "ALL" || a.status === filter)
    .filter(a =>
      a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.station.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  const formattedExpenseApprovalThreshold = Number(expenseApprovalThreshold).toLocaleString("fr-FR");

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <BellRing className="h-8 w-8 text-blue-600" />
            Demandes d'Approbation
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Validez les dépenses et les décisions stratégiques hors-budget.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filtres à gauche */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="border-none shadow-sm">
            <CardHeader className="pb-3 border-b border-slate-50">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-400">Statut</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-1">
              {[
                { label: "En attente", value: "PENDING", icon: Clock, color: "text-amber-500", bg: "hover:bg-amber-50" },
                { label: "Approuvées", value: "APPROVED", icon: CheckCircle2, color: "text-emerald-500", bg: "hover:bg-emerald-50" },
                { label: "Rejetées", value: "REJECTED", icon: XCircle, color: "text-rose-500", bg: "hover:bg-rose-50" },
                { label: "Toutes", value: "ALL", icon: Filter, color: "text-slate-500", bg: "hover:bg-slate-50" }
              ].map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFilter(f.value)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-bold transition-all ${
                    filter === f.value ? 'bg-blue-600 text-white shadow-md shadow-blue-900/10' : `text-slate-600 ${f.bg}`
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <f.icon className={`h-4 w-4 ${filter === f.value ? 'text-white' : f.color}`} />
                    {f.label}
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                    filter === f.value ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {f.value === "ALL" ? initialApprovals.length : initialApprovals.filter(a => a.status === f.value).length}
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-blue-600 text-white">
            <CardContent className="p-6">
               <AlertCircle className="h-8 w-8 text-blue-200 mb-4" />
               <h3 className="font-black text-lg leading-tight">Politique d'Approbation</h3>
               <p className="text-sm text-blue-100 mt-2 font-medium">
                 Toute dépense atteignant <span className="text-white font-bold">{formattedExpenseApprovalThreshold} {currency}</span> sera soumise à votre validation.
               </p>
               <Link href="/pdg/settings#thresholds" className="mt-4 inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white hover:text-blue-100">
                 Modifier le seuil <ChevronRight className="h-3 w-3" />
               </Link>
            </CardContent>
          </Card>
        </div>

        {/* Liste des demandes */}
        <div className="lg:col-span-3 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Rechercher une demande..."
              className="pl-10 border-none shadow-sm bg-white rounded-2xl h-12"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {filteredApprovals.length === 0 ? (
            <Card className="border-none shadow-sm py-12">
              <CardContent className="flex flex-col items-center justify-center text-slate-400">
                <CheckCircle2 className="h-12 w-12 mb-4 opacity-20" />
                <p className="font-bold">Aucune demande trouvée</p>
              </CardContent>
            </Card>
          ) : (
            filteredApprovals.map((req) => (
              <Card key={req.id} className="border-none shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                <CardContent className="p-0">
                  <div className="p-6">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex gap-4">
                        <div className={`h-12 w-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                          req.amount && parseFloat(req.amount) > 1000000 ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'
                        }`}>
                          <Banknote className="h-6 w-6" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-black text-slate-900">
                              {req.type === "EXPENSE" ? `Dépense : ${req.title.replaceAll("_", " ")}` : req.title}
                            </h3>
                            {req.amount && parseFloat(req.amount) > 1000000 && (
                              <span className="bg-rose-100 text-rose-600 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter">Urgent</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 font-bold mt-1">
                            {req.station.name} • <span className="text-blue-600">{req.requester.name}</span>
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-black text-slate-900">
                          {req.amount ? <CurrencyAmount amount={req.amount} /> : "N/A"}
                        </p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase mt-1 flex items-center justify-end gap-1">
                          <Clock className="h-3 w-3" />
                          {format(new Date(req.createdAt), 'Pp', { locale: fr })}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-sm text-slate-700 leading-relaxed font-medium">
                        {req.description}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                         {req.justificationUrl && (
                            <Button variant="outline" size="sm" className="bg-white border-slate-200 text-slate-600 font-bold rounded-lg flex gap-2">
                              <ExternalLink className="h-3 w-3" />
                              Voir le justificatif
                            </Button>
                         )}
                         <Button variant="outline" size="sm" className="bg-white border-slate-200 text-slate-600 font-bold rounded-lg flex gap-2">
                           <MessageSquare className="h-3 w-3" />
                           Demander des infos
                         </Button>
                      </div>
                    </div>

                    {req.status === 'PENDING' && (
                      <div className="mt-6 flex gap-3">
                        <Button
                          onClick={() => handleDecision(req.id, "APPROVED")}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl h-12 shadow-lg shadow-blue-900/20"
                        >
                          Approuver la demande
                        </Button>
                        <Button
                          onClick={() => handleDecision(req.id, "REJECTED")}
                          variant="outline"
                          className="flex-1 border-rose-200 text-rose-600 hover:bg-rose-50 font-bold rounded-xl h-12"
                        >
                          Rejeter
                        </Button>
                      </div>
                    )}

                    {req.status === 'APPROVED' && (
                      <div className="mt-6 flex items-center gap-2 text-emerald-600 font-bold text-sm bg-emerald-50 p-3 rounded-xl">
                        <CheckCircle2 className="h-5 w-5" />
                        Approuvée le {format(new Date(req.decidedAt!), 'Pp', { locale: fr })}
                      </div>
                    )}

                    {req.status === 'REJECTED' && (
                      <div className="mt-6 flex items-center gap-2 text-rose-600 font-bold text-sm bg-rose-50 p-3 rounded-xl">
                        <XCircle className="h-5 w-5" />
                        Rejetée le {format(new Date(req.decidedAt!), 'Pp', { locale: fr })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
