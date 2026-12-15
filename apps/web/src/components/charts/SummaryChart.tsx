"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export interface ChartDataPoint {
  label: string;
  value: number;
}

interface SummaryChartProps {
  data: ChartDataPoint[];
  title: string;
  color?: string;
  height?: number;
  showGrid?: boolean;
}

const defaultColor = "#176B67";

export function SummaryChart({
  data,
  title,
  color = defaultColor,
  height = 300,
  showGrid = true,
}: SummaryChartProps) {
  return (
    <div className="w-full">
      <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {title}
      </h3>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E4" />}
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: "#647471" }}
            axisLine={{ stroke: "#E1E8E4" }}
            tickLine={false}
          />
          <YAxis tick={{ fontSize: 12, fill: "#647471" }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              borderRadius: "0.5rem",
              border: "1px solid #E1E8E4",
              boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            fill={`${color}20`}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
