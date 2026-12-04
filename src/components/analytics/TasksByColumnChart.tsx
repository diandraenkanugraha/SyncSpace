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
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { chartAxisLabel } from '@/lib/utils/analyticsUi';
import type { ColumnTaskCount } from '@/lib/utils/analytics';

interface TasksByColumnChartProps {
  data: ColumnTaskCount[];
}

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-3)',
  'var(--chart-2)',
  'var(--chart-4)',
  'var(--chart-5)',
];

function resolveBarColor(name: string, index: number): string {
  const normalized = name.trim().toLowerCase();
  if (normalized === 'done' || normalized === 'selesai') return 'var(--chart-2)';
  if (normalized.includes('progress') || normalized.includes('kerjakan')) return 'var(--chart-3)';
  if (normalized === 'to do' || normalized === 'todo') return 'var(--chart-1)';
  return CHART_COLORS[index % CHART_COLORS.length];
}

export function TasksByColumnChart({ data }: TasksByColumnChartProps) {
  const chartData = data.map((item, index) => ({
    label: chartAxisLabel(item.name),
    fullName: item.name,
    count: item.count,
    fill: resolveBarColor(item.name, index),
  }));

  const tiltLabels = chartData.length > 4;

  return (
    <div
      role="img"
      aria-label="Grafik batang jumlah task per kolom"
      className="h-64 w-full min-w-0"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 24, right: 12, bottom: tiltLabels ? 36 : 8, left: -12 }}
        >
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            interval={0}
            angle={tiltLabels ? -25 : 0}
            textAnchor={tiltLabels ? 'end' : 'middle'}
            height={tiltLabels ? 48 : 30}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12, fontWeight: 500 }}
          />
          <YAxis
            allowDecimals={false}
            width={36}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: 'var(--accent)', opacity: 0.4 }}
            contentStyle={{
              backgroundColor: 'var(--popover)',
              borderColor: 'var(--border)',
              borderRadius: '12px',
              color: 'var(--popover-foreground)',
              fontSize: '12px',
              boxShadow: 'var(--shadow-card)',
            }}
            formatter={(value) => [`${value} task`, 'Jumlah']}
            labelFormatter={(_label, payload) =>
              (payload?.[0]?.payload as { fullName?: string } | undefined)?.fullName ?? ''
            }
          />
          <Bar
            dataKey="count"
            maxBarSize={48}
            radius={[10, 10, 4, 4]}
            isAnimationActive={false}
          >
            {chartData.map((entry) => (
              <Cell key={entry.fullName} fill={entry.fill} />
            ))}
            <LabelList
              dataKey="count"
              position="top"
              fill="var(--foreground)"
              fontSize={12}
              fontWeight={600}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
