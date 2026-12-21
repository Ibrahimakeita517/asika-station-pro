"use client";

import { useState } from "react";
import { addSupplier } from "@/app/actions/finance";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, UserPlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

export function AddSupplierModal({ companyId }: { companyId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);
    const formData = new FormData(e.currentTarget);
    formData.append("companyId", companyId);

    const result = await addSupplier(formData);
    setIsPending(false);

    if (result.success) {
      toast.success("Fournisseur ajouté avec succès");
      setIsOpen(false);
    } else {
      toast.error(result.error || "Une erreur est survenue");
    }
  }

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        className="h-12 bg-brand-black hover:bg-slate-800 text-white font-black rounded-2xl shadow-xl shadow-brand-black/20 transition-all flex items-center justify-center gap-2 px-6 group"
      >
        <Plus className="h-5 w-5 text-brand-orange group-hover:scale-110 transition-transform" />
        <span className="text-xs uppercase tracking-widest">Nouveau Fournisseur</span>
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-black/80 backdrop-blur-sm">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="text-xl font-black text-brand-black uppercase tracking-tighter">Nouveau Fournisseur</h3>
                <p className="text-[10px] text-brand-orange font-black uppercase tracking-widest mt-1">Ajouter un partenaire</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="h-10 w-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-brand-orange transition-colors shadow-sm">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nom du fournisseur</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="ex: TotalEnergies, Vivo Energy..."
                  required
                  className="h-12 bg-slate-50 border-slate-100 rounded-xl px-4 font-bold text-brand-black focus:border-brand-orange outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Téléphone</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="ex: 70000000"
                  className="h-12 bg-slate-50 border-slate-100 rounded-xl px-4 font-bold text-brand-black focus:border-brand-orange outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="ex: contact@fournisseur.com"
                  className="h-12 bg-slate-50 border-slate-100 rounded-xl px-4 font-bold text-brand-black focus:border-brand-orange outline-none transition-all"
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 h-12 text-xs font-black text-slate-400 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors uppercase tracking-widest"
                >
                  Annuler
                </button>
                <Button
                  type="submit"
                  className="flex-[2] h-12 bg-brand-black hover:bg-slate-800 text-white font-black rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 group"
                  disabled={isPending}
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4 text-brand-orange group-hover:scale-110 transition-transform" />
                      <span className="text-xs uppercase tracking-widest">Enregistrer</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
