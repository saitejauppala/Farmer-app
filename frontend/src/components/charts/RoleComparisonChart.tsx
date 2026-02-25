import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { RoleComparisonItem } from '../../types';

interface Props {
  data: RoleComparisonItem[];
}

const RoleComparisonChart = ({ data }: Props) => (
  <div className="card h-[360px]">
    <h3 className="mb-4 text-lg font-bold text-slateInk">Role Comparison</h3>
    <ResponsiveContainer width="100%" height="90%">
      <BarChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 6 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#d7dee3" />
        <XAxis dataKey="role" />
        <YAxis domain={[0, 100]} />
        <Tooltip />
        <Legend />
        <Bar dataKey="averageProgress" name="Avg Progress %" fill="#0A6E8A" radius={[8, 8, 0, 0]} />
        <Bar dataKey="consistencyScore" name="Consistency" fill="#D35C37" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

export default RoleComparisonChart;
