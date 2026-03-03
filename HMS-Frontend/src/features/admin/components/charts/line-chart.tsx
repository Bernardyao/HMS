'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface LineChartProps {
  data: { date: string; value: number }[];
  xAxisKey?: string;
  dataKey?: string;
  color?: string;
  height?: number;
  valueFormatter?: (value: number) => string;
}

export function ReportLineChart({
  data,
  xAxisKey = 'date',
  dataKey = 'value',
  color = '#2E86C1',
  height = 300,
  valueFormatter,
}: LineChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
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
          labelStyle={{ color: '#666' }}
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #eee',
            borderRadius: '4px',
          }}
        />
        <Line
          type="monotone"
          dataKey={dataKey}
          stroke={color}
          strokeWidth={2}
          dot={{ fill: color, strokeWidth: 2, r: 4 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
