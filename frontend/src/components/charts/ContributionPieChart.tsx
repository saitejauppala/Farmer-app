import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

import type { ContributionSlice } from '../../types';

interface Props {
  data: ContributionSlice[];
}

const COLORS = ['#0A6E8A', '#F0932B', '#1E88E5', '#D35C37'];

const ContributionPieChart = ({ data }: Props) => (
  <div className="card h-[360px]">
    <h3 className="mb-4 text-lg font-bold text-slateInk">Contribution Split</h3>
    <ResponsiveContainer width="100%" height="90%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="48%" outerRadius={110} label>
          {data.map((entry, index) => (
            <Cell key={`cell-${entry.name}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(value: number) => `${value.toFixed(2)}%`} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  </div>
);

export default ContributionPieChart;
