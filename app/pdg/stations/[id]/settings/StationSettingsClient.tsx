"use client";

import { useState } from "react";
import { Building2, MapPin, Save, ArrowLeft, Loader2, Settings2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { updateStation } from "@/app/actions/pdg";
import { toast } from "sonner";

interface StationSettingsClientProps {
  station: {
    id: string;
    name: string;
    location: string | null;
  };
}

export default function StationSettingsClient({ station }: StationSettingsClientProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: station.name,
    location: station.location || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await updateStation(station.id, formData);
      if (res.success) {
        toast.success("Station mise à jour avec succès.");
        router.refresh();
        router.push(`/pdg/stations/${station.id}`);
      } else {
        toast.error(res.error || "Une erreur est survenue.");
      }
    } catch (error) {
      toast.error("Erreur de connexion au serveur.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/pdg/stations/${station.id}`}>
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-white shadow-sm">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Paramètres de la Station</h1>
          <p className="text-slate-500 font-medium">Modifiez les informations générales de {station.name}.</p>
        </div>
      </div>

      <Card className="border-none shadow-sm rounded-[2.5rem] bg-white overflow-hidden">
        <CardHeader className="border-b border-slate-50 p-8">
          <CardTitle className="text-lg font-black text-slate-900 uppercase tracking-tighter flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-brand-orange" />
            Informations Générales
          </CardTitle>
        </CardHeader>
        <CardContent className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nom de la Station</Label>
                <div className="relative">
                  <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="pl-12 py-6 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white transition-all font-bold"
                    placeholder="Ex: ASIKA GARE"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location" className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Localisation / Ville</Label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="pl-12 py-6 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white transition-all font-bold"
                    placeholder="Ex: Abidjan, Plateau"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-4">
              <Link href={`/pdg/stations/${station.id}`}>
                <Button type="button" variant="ghost" className="rounded-xl font-bold text-slate-500">
                  Annuler
                </Button>
              </Link>
              <Button
                type="submit"
                disabled={loading}
                className="bg-brand-black hover:bg-brand-orange text-white font-black uppercase tracking-widest px-8 py-6 rounded-2xl shadow-xl shadow-brand-black/10 transition-all flex items-center gap-2"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Enregistrer les modifications
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
