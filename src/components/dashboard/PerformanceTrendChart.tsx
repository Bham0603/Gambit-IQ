"use client";

import React, { useState } from "react";
import { useIsMounted } from "@/hooks/useIsMounted";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { Card } from "@/components/shared/Card";
import { Badge } from "@/components/shared/Badge";
import { AccuracyTrendPoint } from "@/types";
import { TrendingUp, Info } from "lucide-react";

interface PerformanceTrendChartProps {
  data: AccuracyTrendPoint[];
}

export const PerformanceTrendChart: React.FC<PerformanceTrendChartProps> = ({
  data,
}) => {
  const [filterRange, setFilterRange] = useState<"15" | "30" | "all">("15");
  const mounted = useIsMounted();

  return (
    <Card className="flex flex-col h-[400px]">
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-surface-border">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-gold-500/10 text-gold-400 border border-gold-500/20">
              <TrendingUp className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-white">
              Accuracy Trend Over Recent Games
            </h3>
            <Badge variant="gold" size="sm">
              Avg 78.4%
            </Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Move accuracy progression with 5-game rolling average benchmark.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-surface-elevated p-1 rounded-lg border border-surface-border">
          {(["15", "30", "all"] as const).map((range) => (
            <button
              key={range}
              onClick={() => setFilterRange(range)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-all ${
                filterRange === range
                  ? "bg-gold-500 text-slate-950 font-bold shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {range === "all" ? "All Time" : `Last ${range}`}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Graphic */}
      <div className="flex-1 w-full pt-4 min-h-0">
        {!mounted ? (
          <div className="h-full w-full rounded-xl bg-surface-elevated/40 animate-pulse flex items-center justify-center text-xs text-slate-500">
            Rendering telemetry chart...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="accuracyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#D4AF37" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#1E2738"
                vertical={false}
              />

              <XAxis
                dataKey="date"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#1E2738" }}
              />

              <YAxis
                domain={[50, 100]}
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#1E2738" }}
                tickFormatter={(v) => `${v}%`}
              />

              <Tooltip content={<CustomTooltip />} />

              <ReferenceLine
                y={80}
                stroke="#10B981"
                strokeDasharray="4 4"
                strokeOpacity={0.6}
                label={{
                  value: "Master Target (80%)",
                  fill: "#10B981",
                  fontSize: 10,
                  position: "insideTopRight",
                }}
              />

              <Area
                type="monotone"
                dataKey="accuracy"
                name="Game Accuracy"
                stroke="#D4AF37"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#accuracyGradient)"
                dot={{
                  r: 3.5,
                  fill: "#D4AF37",
                  stroke: "#080B10",
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 6,
                  fill: "#F3CA52",
                  stroke: "#080B10",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Footer legend */}
      <div className="flex items-center justify-between pt-3 border-t border-surface-border text-xs text-slate-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gold-400" />
            Accuracy %
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 bg-emerald-400" />
            Target Benchmark (80%)
          </span>
        </div>
        <span className="text-[11px] text-slate-400 hidden sm:inline flex items-center gap-1">
          <Info className="h-3 w-3" />
          Click or hover data points for opponent telemetry
        </span>
      </div>
    </Card>
  );
};

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: AccuracyTrendPoint;
  }>;
}

const CustomTooltip: React.FC<TooltipProps> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="rounded-xl border border-surface-border bg-surface-elevated p-3 shadow-xl text-xs space-y-1">
        <div className="flex items-center justify-between gap-4 pb-1 border-b border-surface-border">
          <span className="font-semibold text-white">Game #{data.gameIndex}</span>
          <span className="text-slate-400">{data.date}</span>
        </div>
        <div className="flex items-center justify-between gap-4 pt-1">
          <span className="text-slate-400">Accuracy:</span>
          <span className="font-bold font-mono text-gold-400 text-sm">
            {data.accuracy.toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">Opponent:</span>
          <span className="text-slate-200">{data.opponent}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-400">Result:</span>
          <span
            className={`font-semibold capitalize ${
              data.result === "win"
                ? "text-emerald-400"
                : data.result === "loss"
                ? "text-rose-400"
                : "text-slate-400"
            }`}
          >
            {data.result} ({data.color})
          </span>
        </div>
      </div>
    );
  }
  return null;
};
