"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Filter } from "lucide-react";

export default function StationFilter({ stations }: { stations: any[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentStationId = searchParams.get("stationId") || "";

  return (
    <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-sm">
      <Filter className="h-4 w-4 text-slate-400" />
      <select
        className="text-sm font-bold bg-transparent outline-none text-slate-600 pr-2 cursor-pointer"
        value={currentStationId}
        onChange={(e) => {
          const val = e.target.value;
          if (val) {
            router.push(`/controleur/dashboard?stationId=${val}`);
          } else {
            router.push('/controleur/dashboard');
          }
        }}
      >
        <option value="">Toutes les stations</option>
        {stations.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>
    </div>
  );
}
