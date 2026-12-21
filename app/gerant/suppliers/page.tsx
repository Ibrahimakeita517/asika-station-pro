import { db } from "@/db";
import { suppliers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AddSupplierModal } from "@/components/gerant/modals/AddSupplierModal";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Phone, Mail, User } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function SuppliersPage() {
  const user = await getSessionUser();
  if (!user || user.role !== 'GERANT' || !user.companyId) {
    redirect("/login");
  }

  const allSuppliers = await db.select().from(suppliers).where(eq(suppliers.companyId, user.companyId));

  return (
    <div className="p-8 space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-brand-black tracking-tighter uppercase">Fournisseurs</h1>
          <p className="text-slate-500 font-medium">Gestion et suivi des partenaires pétroliers</p>
        </div>
        <AddSupplierModal companyId={user.companyId} />
      </div>

      <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[2rem] overflow-hidden bg-white">
        <CardHeader className="p-8 border-b border-slate-50">
          <CardTitle className="text-xl font-black text-brand-black uppercase tracking-tighter flex items-center gap-3">
            <div className="h-2 w-8 bg-brand-orange rounded-full"></div>
            Liste des Fournisseurs
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow className="hover:bg-transparent border-slate-100">
                <TableHead className="px-8 h-14 text-[10px] font-black text-slate-400 uppercase tracking-widest">Nom / Raison Sociale</TableHead>
                <TableHead className="px-8 h-14 text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact Téléphonique</TableHead>
                <TableHead className="px-8 h-14 text-[10px] font-black text-slate-400 uppercase tracking-widest">Adresse Email</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allSuppliers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-20">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-12 w-12 bg-slate-50 rounded-full flex items-center justify-center">
                        <User className="h-6 w-6 text-slate-200" />
                      </div>
                      <p className="text-slate-400 font-black uppercase text-xs tracking-widest">Aucun fournisseur enregistré</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                allSuppliers.map((supplier) => (
                  <TableRow key={supplier.id} className="hover:bg-slate-50 transition-colors border-slate-50">
                    <TableCell className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-brand-orange/10 rounded-xl flex items-center justify-center">
                          <User className="h-5 w-5 text-brand-orange" />
                        </div>
                        <span className="font-black text-brand-black tracking-tight">{supplier.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="px-8 py-5">
                      {supplier.phone ? (
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {supplier.phone}
                        </div>
                      ) : (
                        <span className="text-slate-300 text-xs italic">Non renseigné</span>
                      )}
                    </TableCell>
                    <TableCell className="px-8 py-5">
                      {supplier.email ? (
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {supplier.email}
                        </div>
                      ) : (
                        <span className="text-slate-300 text-xs italic">Non renseigné</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
