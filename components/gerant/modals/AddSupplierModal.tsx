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
      <Button onClick={() => setIsOpen(true)} className="bg-orange-600 hover:bg-orange-700">
        <Plus className="mr-2 h-4 w-4" />
        Nouveau Fournisseur
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900 flex items-center">
                <UserPlus className="h-5 w-5 mr-2 text-orange-600" />
                Nouveau Fournisseur
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-sm font-semibold text-slate-700">Nom du fournisseur</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="ex: TotalEnergies, Vivo Energy..."
                  required
                  className="rounded-lg focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-sm font-semibold text-slate-700">Téléphone</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="ex: 70000000"
                  className="rounded-lg focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm font-semibold text-slate-700">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="ex: contact@fournisseur.com"
                  className="rounded-lg focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 px-4 py-2 text-sm font-bold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                >
                  Annuler
                </button>
                <Button
                  type="submit"
                  className="flex-[2] bg-orange-600 hover:bg-orange-700 shadow-md shadow-orange-500/20"
                  disabled={isPending}
                >
                  {isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="mr-2 h-4 w-4" />
                  )}
                  Enregistrer
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
