import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { BurnDownPoint } from '../../types';

interface Props {
  data: BurnDownPoint[];
}

const BurndownChart = ({ data }: Props) => (
  <div className="card h-[360px]">
    <h3 className="mb-4 text-lg font-bold text-slateInk">Burn-down</h3>
    <ResponsiveContainer width="100%" height="90%">
      <LineChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 6 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#d7dee3" />
        <XAxis dataKey="date" minTickGap={24} />
        <YAxis domain={[0, 100]} />
        <Tooltip />
        <Legend />
        <Line
          type="monotone"
          dataKey="idealRemaining"
          name="Ideal Remaining"
          stroke="#0A6E8A"
          strokeDasharray="5 4"
          dot={false}
          strokeWidth={2}
        />
        <Line
          type="monotone"
          dataKey="actualRemaining"
          name="Actual Remaining"
          stroke="#D35C37"
          dot={false}
          strokeWidth={3}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

export default BurndownChart;
