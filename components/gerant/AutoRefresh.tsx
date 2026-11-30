"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCcw, Power, PowerOff } from "lucide-react";

export default function AutoRefresh({ interval = 30000 }: { interval?: number }) {
  const router = useRouter();
  const [isActive, setIsActive] = useState(true);
  const [timeLeft, setTimeLeft] = useState(interval / 1000);

  useEffect(() => {
    if (!isActive) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive]);

  useEffect(() => {
    if (isActive && timeLeft <= 0) {
      router.refresh();
      setTimeLeft(interval / 1000);
    }
  }, [timeLeft, router, interval, isActive]);

  return (
    <div className="flex items-center gap-3 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-100">
        <RefreshCcw className={`h-3 w-3 ${isActive && timeLeft < 3 ? 'animate-spin text-brand-orange' : 'text-slate-400'}`} />
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest min-w-[80px]">
          {isActive ? `Sync dans ${timeLeft}s` : "Sync Off"}
        </span>
      </div>

      <button
        onClick={() => {
          setIsActive(!isActive);
          if (!isActive) setTimeLeft(interval / 1000);
        }}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all ${
          isActive
          ? "bg-brand-orange text-white shadow-lg shadow-orange-200"
          : "bg-slate-100 text-slate-400 hover:bg-slate-200"
        }`}
      >
        {isActive ? <Power className="h-3 w-3" /> : <PowerOff className="h-3 w-3" />}
        {isActive ? "Live" : "Manuel"}
      </button>
    </div>
  );
}
