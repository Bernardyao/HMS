'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface BarChartProps {
  data: { name: string; value: number }[];
  xAxisKey?: string;
  dataKey?: string;
  color?: string;
  height?: number;
  valueFormatter?: (value: number) => string;
}

export function ReportBarChart({
  data,
  xAxisKey = 'name',
  dataKey = 'value',
  color = '#2E86C1',
  height = 300,
  valueFormatter,
}: BarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
        <XAxis
          dataKey={xAxisKey}
          tick={{ fontSize: 12 }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 12 }}
          tickLine={false}
          tickFormatter={valueFormatter}
        />
        <Tooltip
          formatter={(value) => [
            valueFormatter ? valueFormatter(value as number) : value,
            '数值',
          ]}
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #eee',
            borderRadius: '4px',
          }}
        />
        <Bar dataKey={dataKey} fill={color} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
