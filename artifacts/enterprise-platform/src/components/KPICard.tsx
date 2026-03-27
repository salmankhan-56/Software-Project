import { ReactNode } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string;
  change?: number;
  icon?: ReactNode;
  loading?: boolean;
}

export function KPICard({ title, value, change, icon, loading }: KPICardProps) {
  if (loading) {
    return (
      <div className="glass-panel rounded-2xl p-6 animate-pulse">
        <div className="h-4 w-24 bg-white/10 rounded mb-4"></div>
        <div className="h-8 w-32 bg-white/10 rounded"></div>
      </div>
    );
  }

  const isPositive = change && change > 0;
  const isNegative = change && change < 0;
  const isNeutral = change === 0;

  return (
    <div className="glass-panel rounded-2xl p-6 hover-elevate transition-all duration-300 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity duration-500 transform group-hover:scale-110 group-hover:rotate-12">
        {icon}
      </div>
      
      <p className="text-sm font-medium text-muted-foreground mb-2">{title}</p>
      <h3 className="text-3xl font-display font-bold text-foreground mb-4">{value}</h3>
      
      {change !== undefined && (
        <div className="flex items-center gap-1.5 text-sm font-medium">
          <span className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full text-xs",
            isPositive ? "bg-emerald-500/10 text-emerald-400" : "",
            isNegative ? "bg-rose-500/10 text-rose-400" : "",
            isNeutral ? "bg-gray-500/10 text-gray-400" : ""
          )}>
            {isPositive && <TrendingUp className="h-3 w-3" />}
            {isNegative && <TrendingDown className="h-3 w-3" />}
            {isNeutral && <Minus className="h-3 w-3" />}
            {Math.abs(change).toFixed(1)}%
          </span>
          <span className="text-muted-foreground text-xs">vs last period</span>
        </div>
      )}
    </div>
  );
}
