import { useState } from "react";
import { useRunSimulation, SimulationRequest, SimulationResult } from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Sliders, ArrowRight, Play, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const simSchema = z.object({
  basePrice: z.coerce.number().min(1),
  marketingBudget: z.coerce.number().min(0),
  productionCapacity: z.coerce.number().min(1),
  operatingCost: z.coerce.number().min(0),
  resourceAllocation: z.coerce.number().min(1).max(100)
});

export default function StrategySimulation() {
  const { toast } = useToast();
  const [result, setResult] = useState<SimulationResult | null>(null);
  const runMutation = useRunSimulation();

  const form = useForm<z.infer<typeof simSchema>>({
    resolver: zodResolver(simSchema),
    defaultValues: {
      basePrice: 99,
      marketingBudget: 15000,
      productionCapacity: 5000,
      operatingCost: 25000,
      resourceAllocation: 80
    }
  });

  const onSubmit = (data: z.infer<typeof simSchema>) => {
    runMutation.mutate({ data }, {
      onSuccess: (res) => {
        setResult(res);
        toast({ title: "Simulation Complete", description: "AI generated new insights." });
      },
      onError: () => {
        toast({ title: "Simulation Failed", variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-8 pb-10">
      <div>
        <h1 className="text-3xl font-bold font-display text-foreground flex items-center gap-3">
          <Sliders className="h-8 w-8 text-primary" /> Strategy Simulation
        </h1>
        <p className="text-muted-foreground mt-1">Adjust operational variables to forecast AI-driven business outcomes.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Controls Form */}
        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={form.handleSubmit(onSubmit)} className="glass-panel rounded-3xl p-6 space-y-6">
            <h3 className="text-lg font-bold border-b border-white/10 pb-4">Input Variables</h3>
            
            <div className="space-y-4">
              {[
                { name: "basePrice", label: "Base Price ($)", step: 1 },
                { name: "marketingBudget", label: "Marketing Budget ($)", step: 1000 },
                { name: "productionCapacity", label: "Prod. Capacity (units)", step: 100 },
                { name: "operatingCost", label: "Operating Cost ($)", step: 1000 },
                { name: "resourceAllocation", label: "Resource Allocation (%)", step: 1, max: 100 }
              ].map((field) => (
                <div key={field.name} className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground flex justify-between">
                    <span>{field.label}</span>
                    <span className="text-primary font-mono">{form.watch(field.name as any)}</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max={field.max || field.step * 20}
                    step={field.step}
                    {...form.register(field.name as any)}
                    className="w-full h-2 bg-black/40 rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={runMutation.isPending}
              className="w-full py-4 rounded-xl font-bold text-white bg-gradient-to-r from-primary to-accent shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {runMutation.isPending ? <Play className="h-5 w-5 animate-ping" /> : <Play className="h-5 w-5" />}
              Run AI Simulation
            </button>
          </form>
        </div>

        {/* Results Display */}
        <div className="lg:col-span-7">
          {result ? (
            <div className="glass-panel rounded-3xl p-8 h-full animate-in slide-in-from-right-4 duration-500">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-display font-bold">Simulation Results</h2>
                <div className={`px-4 py-1.5 rounded-full text-sm font-bold border ${
                  result.riskLevel === 'low' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                  result.riskLevel === 'medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                  'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}>
                  Risk Level: <span className="uppercase">{result.riskLevel}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="p-4 rounded-2xl bg-black/20 border border-white/5">
                  <p className="text-sm text-muted-foreground mb-1">Baseline Rev</p>
                  <p className="text-xl font-bold">{formatCurrency(result.baseline.revenue)}</p>
                </div>
                <div className="flex items-center justify-center">
                  <ArrowRight className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20">
                  <p className="text-sm text-primary/80 mb-1">Projected Rev</p>
                  <p className="text-2xl font-bold text-primary">{formatCurrency(result.projected.revenue)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-8">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Projected Profit</p>
                  <p className="text-3xl font-display font-bold text-emerald-400">{formatCurrency(result.projected.profit)}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Est. Growth</p>
                  <p className="text-3xl font-display font-bold text-accent">{formatPercent(result.projected.growth)}</p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-accent/10 border border-accent/20 flex gap-4">
                <Info className="h-6 w-6 text-accent shrink-0" />
                <div>
                  <h4 className="font-semibold text-accent mb-1">AI Recommendation</h4>
                  <p className="text-sm text-foreground/80 leading-relaxed">{result.aiRecommendation}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-8 h-full flex flex-col items-center justify-center text-center border-dashed border-2 border-white/10">
              <div className="h-20 w-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
                <Sliders className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-bold mb-2">Ready to Simulate</h3>
              <p className="text-muted-foreground max-w-sm mx-auto">Adjust the parameters on the left and run the simulation to see projected outcomes and AI recommendations.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
