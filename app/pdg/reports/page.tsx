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
  ArrowUpRight,
  AlertCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getReportsData } from "@/app/actions/pdg";
import { getTenantUser } from "@/lib/tenant-security";
import { getCompanyCurrencyConfig } from "@/lib/company-currency";
import { formatCompanyCurrency } from "@/lib/currency-shared";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import Link from "next/link";

export default async function PdgReportsPage() {
  const user = await getTenantUser(["PDG"]);
  const data = await getReportsData();
  const currencyConfig = await getCompanyCurrencyConfig(user!.companyId);

  const { archivedReports, globalPerformance } = data;

  const stats = [
    {
      title: "Chiffre d'Affaires",
      value: formatCompanyCurrency(globalPerformance.sales, currencyConfig.currency, currencyConfig.rates),
      desc: "Ventes totales consolidées",
      icon: TrendingUp,
      color: "hover:bg-brand-black",
      iconBg: "bg-brand-orange/10",
      iconColor: "text-brand-orange"
    },
    {
      title: "Dépenses Totales",
      value: formatCompanyCurrency(globalPerformance.expenses, currencyConfig.currency, currencyConfig.rates),
      desc: "Charges d'exploitation cumulées",
      icon: BarChart,
      color: "hover:bg-brand-black",
      iconBg: "bg-red-50",
      iconColor: "text-red-600"
    },
    {
      title: "Marge Nette",
      value: formatCompanyCurrency(globalPerformance.margin, currencyConfig.currency, currencyConfig.rates),
      desc: "Bénéfice brut avant impôts",
      icon: PieChart,
      color: "hover:bg-brand-black",
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600"
    }
  ];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-brand-orange text-xs font-black uppercase tracking-[0.3em] mb-2">ASIKA STATIONS • Gouvernance</p>
          <h1 className="text-4xl font-black text-brand-black tracking-tighter">Archives & <span className="text-slate-400">Rapports</span></h1>
        </div>
        <Link href="/pdg/dashboard">
          <Button className="h-12 bg-brand-black hover:bg-slate-800 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl shadow-brand-black/20 flex gap-2 px-8">
            <FileBarChart className="h-4 w-4 text-brand-orange" />
            Vue d'ensemble
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {stats.map((item, i) => (
          <Card key={i} className={`border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] bg-white transition-all duration-500 group ${item.color}`}>
            <CardContent className="p-8">
               <div className={`${item.iconBg} p-4 rounded-2xl w-fit group-hover:bg-white/10 transition-colors`}>
                 <item.icon className={`h-7 w-7 ${item.iconColor} group-hover:text-white`} />
               </div>
               <h3 className="text-3xl font-black mt-6 text-brand-black group-hover:text-white tracking-tighter">{item.value}</h3>
               <p className="text-sm font-bold text-brand-black group-hover:text-white mt-1 uppercase tracking-tight">{item.title}</p>
               <p className="text-[10px] text-slate-400 mt-2 font-black uppercase tracking-widest group-hover:text-slate-400">{item.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
        <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
           <CardTitle className="text-xl font-black text-brand-black uppercase tracking-tighter">Historique des Audits</CardTitle>
           <div className="flex gap-2">
             <Button variant="ghost" size="sm" className="rounded-xl text-brand-orange font-black text-[10px] uppercase tracking-widest hover:bg-brand-orange/10">
               <Filter className="h-4 w-4 mr-2" /> Filtrer
             </Button>
           </div>
        </CardHeader>
        <CardContent className="p-0">
           <div className="divide-y divide-slate-50">
             {archivedReports.length === 0 ? (
               <div className="p-20 text-center">
                 <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                   <FileText className="h-10 w-10 text-slate-200" />
                 </div>
                 <p className="text-slate-400 font-black uppercase text-xs tracking-widest">Aucun rapport d'audit archivé pour le moment</p>
               </div>
             ) : (
               archivedReports.map((report) => (
                 <div key={report.id} className="p-8 flex items-center justify-between hover:bg-slate-50 transition-all group">
                   <div className="flex items-center gap-6">
                     <div className="h-14 w-14 rounded-2xl bg-brand-black flex items-center justify-center text-brand-orange group-hover:rotate-6 transition-transform">
                       <FileText className="h-7 w-7" />
                     </div>
                     <div>
                       <p className="text-lg font-black text-brand-black uppercase tracking-tighter">{report.title}</p>
                       <div className="flex items-center gap-3 mt-1">
                         <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                           {format(new Date(report.createdAt), "dd MMMM yyyy", { locale: fr })}
                         </span>
                         <span className="h-1 w-1 bg-slate-200 rounded-full"></span>
                         <span className="text-[10px] text-brand-orange font-black uppercase tracking-widest">Rapport d'Audit</span>
                       </div>
                     </div>
                   </div>
                   <div className="flex items-center gap-6">
                      <span className="text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest bg-slate-50 text-slate-400">
                        {format(new Date(report.periodStart), "dd/MM", { locale: fr })} - {format(new Date(report.periodEnd), "dd/MM", { locale: fr })}
                      </span>
                      {report.pdfUrl ? (
                         <Button variant="ghost" size="icon" className="h-12 w-12 rounded-2xl text-slate-300 hover:text-brand-orange hover:bg-brand-orange/10" asChild>
                           <a href={report.pdfUrl} target="_blank" rel="noopener noreferrer">
                             <Download className="h-6 w-6" />
                           </a>
                         </Button>
                      ) : (
                        <div className="h-12 w-12 flex items-center justify-center text-slate-200" title="PDF non généré">
                          <AlertCircle className="h-5 w-5" />
                        </div>
                      )}
                   </div>
                 </div>
               ))
             )}
           </div>
        </CardContent>
      </Card>
    </div>
  );
}

