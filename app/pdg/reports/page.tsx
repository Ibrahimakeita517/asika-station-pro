import {
  FileBarChart,
  Download,
  Calendar,
  Filter,
  PieChart,
  BarChart,
  TrendingUp,
  FileText,
  ChevronRight,
  ArrowUpRight
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function PdgReportsPage() {
  const reports = [
    { title: "Rapport Mensuel Consolidé", date: "Septembre 2023", type: "Financier", status: "Disponible" },
    { title: "Analyse des Marges par Station", date: "T3 2023", type: "Performance", status: "Disponible" },
    { title: "Audit des Écarts de Trésorerie", date: "Août 2023", type: "Audit", status: "Archivé" },
    { title: "Rapport Inventaire Global", date: "01/10/2023", type: "Stocks", status: "Nouveau" }
  ];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-brand-orange text-xs font-black uppercase tracking-[0.3em] mb-2">ASIKA STATIONS • Gouvernance</p>
          <h1 className="text-4xl font-black text-brand-black tracking-tighter">Archives & <span className="text-slate-400">Rapports</span></h1>
        </div>
        <Button className="h-12 bg-brand-black hover:bg-slate-800 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl shadow-brand-black/20 flex gap-2 px-8">
          <FileBarChart className="h-4 w-4 text-brand-orange" />
          Générer un Rapport
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {[
          { title: "Performance Flash", desc: "Résumé automatique des 24h", icon: TrendingUp, color: "hover:bg-brand-black", iconBg: "bg-brand-orange/10", iconColor: "text-brand-orange" },
          { title: "Analyse Mix Ventes", desc: "Répartition produits/stations", icon: PieChart, color: "hover:bg-brand-black", iconBg: "bg-brand-orange/10", iconColor: "text-brand-orange" },
          { title: "Rentabilité Nette", desc: "Après déduction des charges", icon: BarChart, color: "hover:bg-brand-black", iconBg: "bg-emerald-50", iconColor: "text-emerald-600" }
        ].map((item, i) => (
          <Card key={i} className={`border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] bg-white transition-all duration-500 group ${item.color}`}>
            <CardContent className="p-8">
               <div className={`${item.iconBg} p-4 rounded-2xl w-fit group-hover:bg-white/10 transition-colors`}>
                 <item.icon className={`h-7 w-7 ${item.iconColor} group-hover:text-white`} />
               </div>
               <h3 className="text-xl font-black mt-6 text-brand-black group-hover:text-white tracking-tighter uppercase">{item.title}</h3>
               <p className="text-[10px] text-slate-400 mt-2 font-black uppercase tracking-widest group-hover:text-slate-400">{item.desc}</p>
               <Button variant="link" className="p-0 h-auto mt-8 text-brand-orange group-hover:text-brand-orange font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-2">
                 Consulter le rapport <ChevronRight className="h-3 w-3" />
               </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
        <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
           <CardTitle className="text-xl font-black text-brand-black uppercase tracking-tighter">Historique des Documents</CardTitle>
           <div className="flex gap-2">
             <Button variant="ghost" size="sm" className="rounded-xl text-brand-orange font-black text-[10px] uppercase tracking-widest hover:bg-brand-orange/10">
               <Filter className="h-4 w-4 mr-2" /> Filtrer les types
             </Button>
           </div>
        </CardHeader>
        <CardContent className="p-0">
           <div className="divide-y divide-slate-50">
             {reports.map((report, i) => (
               <div key={i} className="p-8 flex items-center justify-between hover:bg-slate-50 transition-all group">
                 <div className="flex items-center gap-6">
                   <div className="h-14 w-14 rounded-2xl bg-brand-black flex items-center justify-center text-brand-orange group-hover:rotate-6 transition-transform">
                     <FileText className="h-7 w-7" />
                   </div>
                   <div>
                     <p className="text-lg font-black text-brand-black uppercase tracking-tighter">{report.title}</p>
                     <div className="flex items-center gap-3 mt-1">
                       <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{report.date}</span>
                       <span className="h-1 w-1 bg-slate-200 rounded-full"></span>
                       <span className="text-[10px] text-brand-orange font-black uppercase tracking-widest">{report.type}</span>
                     </div>
                   </div>
                 </div>
                 <div className="flex items-center gap-6">
                    <span className={`text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest ${
                      report.status === 'Nouveau' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'
                    }`}>
                      {report.status}
                    </span>
                    <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl text-slate-300 hover:text-brand-orange hover:bg-brand-orange/10">
                      <Download className="h-6 w-6" />
                    </Button>
                 </div>
               </div>
             ))}
           </div>
        </CardContent>
      </Card>
    </div>
  );
}
