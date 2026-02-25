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

import type { WeeklyProductivityPoint } from '../../types';

interface Props {
  data: WeeklyProductivityPoint[];
}

const VelocityChart = ({ data }: Props) => (
  <div className="card h-[360px]">
    <h3 className="mb-4 text-lg font-bold text-slateInk">Weekly Productivity</h3>
    <ResponsiveContainer width="100%" height="90%">
      <LineChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 6 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#d7dee3" />
        <XAxis dataKey="week" minTickGap={24} />
        <YAxis domain={[0, 100]} />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="DeveloperProgress" stroke="#0A6E8A" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="StrategistProgress" stroke="#F0932B" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="AnalyzerProgress" stroke="#1E88E5" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="PresenterProgress" stroke="#D35C37" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  </div>
);

export default VelocityChart;
