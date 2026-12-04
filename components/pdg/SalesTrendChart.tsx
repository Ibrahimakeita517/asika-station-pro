"use client";

import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

interface TrendData {
  date: string;
  amount: number;
  liters: number;
}

export default function SalesTrendChart({ data }: { data: TrendData[] }) {
  if (!data || data.length < 2) {
    return (
      <div className="h-full flex items-center justify-center text-slate-400 font-medium italic">
        Pas assez de données pour afficher la tendance
      </div>
    );
  }

  const maxAmount = Math.max(...data.map(d => d.amount));
  const minAmount = Math.min(...data.map(d => d.amount));
  const range = maxAmount - minAmount || 1;

  // Simple SVG Line points
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - ((d.amount - minAmount) / range) * 100;
    return `${x},${y}`;
  }).join(" ");

  // Calculate percentage change
  const first = data[0].amount;
  const last = data[data.length - 1].amount;
  const change = first === 0 ? 0 : ((last - first) / first) * 100;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-2xl font-black text-brand-black"><CurrencyAmount amount={last} /></p>
          <div className="flex items-center gap-1 mt-1">
            {change > 0 ? (
              <span className="flex items-center text-emerald-600 text-xs font-bold">
                <TrendingUp className="h-3 w-3 mr-1" />
                +{change.toFixed(1)}%
              </span>
            ) : change < 0 ? (
              <span className="flex items-center text-brand-orange text-xs font-bold">
                <TrendingDown className="h-3 w-3 mr-1" />
                {change.toFixed(1)}%
              </span>
            ) : (
              <span className="flex items-center text-slate-500 text-xs font-bold">
                <Minus className="h-3 w-3 mr-1" />
                0%
              </span>
            )}
            <span className="text-[10px] text-slate-400 font-bold uppercase">vs début de période</span>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-[200px] relative">
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Area under the line */}
          <polyline
            fill="url(#lineGradient)"
            points={`0,100 ${points} 100,100`}
          />

          {/* The line itself */}
          <polyline
            fill="none"
            stroke="#f97316"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
            vectorEffect="non-scaling-stroke"
          />

          {/* Points - simple circles */}
          {data.map((d, i) => (
            <circle
              key={i}
              cx={(i / (data.length - 1)) * 100}
              cy={100 - ((d.amount - minAmount) / range) * 100}
              r="1.2"
              className="fill-brand-black stroke-brand-orange stroke-[0.5]"
            />
          ))}
        </svg>
      </div>

      <div className="flex justify-between mt-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-t border-slate-50 pt-4">
        <span>{new Date(data[0].date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</span>
        <span>{new Date(data[Math.floor(data.length / 2)].date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</span>
        <span>Aujourd'hui</span>
      </div>
    </div>
  );
}
