/**
 * Grafik batang jumlah task per kolom (M6 Fase C, US-G2).
 * Komponen terpisah dan opsional: data yang sama selalu ada sebagai daftar teks.
 * Warna memakai token tema agar terbaca di Light dan Dark.
 */

'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import { chartAxisLabel } from '@/lib/utils/analyticsUi';
import type { ColumnTaskCount } from '@/lib/utils/analytics';

interface TasksByColumnChartProps {
  data: ColumnTaskCount[];
}

export function TasksByColumnChart({ data }: TasksByColumnChartProps) {
  const chartData = data.map((item) => ({
    label: chartAxisLabel(item.name),
    count: item.count,
  }));

  return (
    <div
      role="img"
      aria-label="Grafik batang jumlah task per kolom"
      className="h-64 w-full min-w-0"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 40, left: 0 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            interval={0}
            angle={-30}
            textAnchor="end"
            height={52}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
          />
          <YAxis
            allowDecimals={false}
            width={28}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
          />
          <Bar
            dataKey="count"
            fill="var(--chart-2)"
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
