"use client";

import React from "react";
import { useIsMounted } from "@/hooks/useIsMounted";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card } from "@/components/shared/Card";
import { AlertTriangle } from "lucide-react";

const BLUNDER_DISTRIBUTION_DATA = [
  { moveRange: "Moves 1-12 (Opening)", blunders: 4, label: "Early Game", color: "#3B82F6" },
  { moveRange: "Moves 13-22 (Early Mid)", blunders: 16, label: "Middlegame Entry", color: "#F59E0B" },
  { moveRange: "Moves 23-35 (Tactical Peak)", blunders: 34, label: "Time/Complication Peak", color: "#EF4444" },
  { moveRange: "Moves 36-50 (Endgame)", blunders: 12, label: "Conversion Phase", color: "#10B981" },
  { moveRange: "Moves 51+ (Deep Ending)", blunders: 5, label: "Low Clock / Queen Ending", color: "#8B5CF6" },
];

export const BlunderDistributionChart: React.FC = () => {
  const mounted = useIsMounted();

  return (
    <Card className="h-[360px] flex flex-col">
      <div className="pb-4 border-b border-surface-border">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Blunder Frequency by Move Range</h3>
            <p className="text-xs text-slate-400">
              Pinpointing where decisive tactical lapses occur during match progressions.
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 w-full pt-4 min-h-0">
        {!mounted ? (
          <div className="h-full w-full rounded-xl bg-surface-elevated/40 animate-pulse flex items-center justify-center text-xs text-slate-500">
            Rendering blunder metrics...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={BLUNDER_DISTRIBUTION_DATA}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2738" vertical={false} />
              <XAxis
                dataKey="moveRange"
                stroke="#64748B"
                fontSize={10}
                tickLine={false}
                axisLine={{ stroke: "#1E2738" }}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#1E2738" }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-surface-border bg-surface-elevated p-3 shadow-xl text-xs space-y-1">
                        <p className="font-semibold text-white">{data.moveRange}</p>
                        <p className="text-slate-400">{data.label}</p>
                        <p className="font-bold font-mono text-rose-400">
                          {data.blunders} Total Blunders ({(data.blunders / 71 * 100).toFixed(1)}%)
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="blunders" fill="#EF4444" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
};
