import { getIndexAuditData } from "@/app/actions/audit";
import { Hash } from "lucide-react";
import IndexAuditControl from "@/components/controleur/IndexAuditControl";

export default async function IndexAuditPage() {
  const readings = await getIndexAuditData();

  return (
    <div className="space-y-6 pb-12">
      {/* Header simple, car le contrôle est dans le composant client */}
      <div>
        <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
          <div className="bg-orange-500 p-2 rounded-2xl">
            <Hash className="h-6 w-6 text-white" />
          </div>
          Index & Compteurs
        </h1>
        <p className="text-slate-500 text-sm font-medium mt-2">
          Audit de la continuité des volumes vendus par pistolet et détection d'écarts.
        </p>
      </div>

      <IndexAuditControl readings={readings as any} />
    </div>
  );
}
