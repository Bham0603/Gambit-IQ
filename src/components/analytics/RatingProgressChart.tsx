"use client";

import React from "react";
import { useIsMounted } from "@/hooks/useIsMounted";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card } from "@/components/shared/Card";
import { TrendingUp } from "lucide-react";

const RATING_PROGRESSION_DATA = [
  { month: "May", rapid: 1540, blitz: 1480 },
  { month: "Jun", rapid: 1585, blitz: 1510 },
  { month: "Jul", rapid: 1610, blitz: 1560 },
  { month: "Aug", rapid: 1660, blitz: 1590 },
  { month: "Sep", rapid: 1690, blitz: 1625 },
  { month: "Oct", rapid: 1715, blitz: 1650 },
  { month: "Nov", rapid: 1740, blitz: 1685 },
];

export const RatingProgressChart: React.FC = () => {
  const mounted = useIsMounted();

  return (
    <Card className="h-[360px] flex flex-col">
      <div className="pb-4 border-b border-surface-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gold-500/10 text-gold-400 border border-gold-500/20">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Rating Progression</h3>
            <p className="text-xs text-slate-400">
              6-month Elo curve tracking Rapid vs Blitz time formats.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5 text-gold-400">
            <span className="h-2 w-2 rounded-full bg-gold-400" />
            Rapid (1740)
          </span>
          <span className="flex items-center gap-1.5 text-blue-400">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            Blitz (1685)
          </span>
        </div>
      </div>

      <div className="flex-1 w-full pt-4 min-h-0">
        {!mounted ? (
          <div className="h-full w-full rounded-xl bg-surface-elevated/40 animate-pulse flex items-center justify-center text-xs text-slate-500">
            Rendering rating curve...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={RATING_PROGRESSION_DATA}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2738" vertical={false} />
              <XAxis
                dataKey="month"
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: "#1E2738" }}
              />
              <YAxis
                domain={[1400, 1850]}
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
                        <p className="font-semibold text-white">{data.month} Rating</p>
                        <p className="text-gold-400 font-mono">Rapid: {data.rapid} ELO</p>
                        <p className="text-blue-400 font-mono">Blitz: {data.blitz} ELO</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line
                type="monotone"
                dataKey="rapid"
                stroke="#D4AF37"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#D4AF37" }}
              />
              <Line
                type="monotone"
                dataKey="blitz"
                stroke="#3B82F6"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#3B82F6" }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
};
