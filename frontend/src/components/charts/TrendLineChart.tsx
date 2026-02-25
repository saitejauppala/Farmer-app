import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { WeeklyTrendPoint } from '../../types';

interface Props {
  data: WeeklyTrendPoint[];
}

const TrendLineChart = ({ data }: Props) => (
  <div className="card h-[340px]">
    <h3 className="mb-4 text-lg font-bold text-slateInk">Weekly Trend</h3>
    <ResponsiveContainer width="100%" height="88%">
      <LineChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 6 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#d7dee3" />
        <XAxis dataKey="week" />
        <YAxis domain={[0, 100]} />
        <Tooltip />
        <Line
          type="monotone"
          dataKey="averageProgress"
          stroke="#0A6E8A"
          strokeWidth={3}
          dot={{ fill: '#D35C37', stroke: '#D35C37' }}
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

export default TrendLineChart;
