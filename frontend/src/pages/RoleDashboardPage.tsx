import { useCallback, useEffect, useMemo, useState } from 'react';
import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from 'recharts';
import { Link } from 'react-router-dom';

import apiClient from '../api/axios';
import KpiCard from '../components/common/KpiCard';
import TrendLineChart from '../components/charts/TrendLineChart';
import ProgressEntryForm from '../components/forms/ProgressEntryForm';
import { useAuth } from '../context/AuthContext';
import type { TeamAnalytics, UserAnalytics } from '../types';

const getErrorMessage = (error: unknown) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
  ) {
    return (error as { response: { data: { message: string } } }).response.data.message;
  }

  return 'Failed to load dashboard.';
};

const RoleDashboardPage = () => {
  const { user } = useAuth();

  const [userAnalytics, setUserAnalytics] = useState<UserAnalytics | null>(null);
  const [teamAnalytics, setTeamAnalytics] = useState<TeamAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const teamId = user?.teamId || '';

  const loadData = useCallback(async () => {
    if (!user || !teamId) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [userResponse, teamResponse] = await Promise.all([
        apiClient.get<{ analytics: UserAnalytics }>(`/analytics/user/${user.id}`),
        apiClient.get<{ analytics: TeamAnalytics }>(`/analytics/team/${teamId}`),
      ]);

      setUserAnalytics(userResponse.data.analytics);
      setTeamAnalytics(teamResponse.data.analytics);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [teamId, user]);

  useEffect(() => {
    loadData().catch(() => undefined);
  }, [loadData]);

  const ringData = useMemo(
    () => [
      {
        name: 'Progress',
        value: userAnalytics?.averageProgress || 0,
        fill: '#0A6E8A',
      },
    ],
    [userAnalytics]
  );

  if (!user || !teamId) {
    return (
      <section className="card">
        <h2 className="text-xl font-bold text-slateInk">No team assigned</h2>
        <p className="mt-2 text-sm text-slate-600">
          Use collaboration panel and invite teammates by their user UID.
        </p>
        <Link to="/collaborate" className="btn-primary mt-3 inline-flex">
          Open Collaboration Panel
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {loading ? <p className="text-sm text-slate-500">Loading role dashboard...</p> : null}

      {userAnalytics ? (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.2fr_2fr]">
            <div className="card h-[320px]">
              <h3 className="mb-3 text-lg font-bold text-slateInk">Personal Progress Ring</h3>
              <ResponsiveContainer width="100%" height="86%">
                <RadialBarChart
                  cx="50%"
                  cy="50%"
                  innerRadius="55%"
                  outerRadius="100%"
                  barSize={28}
                  data={ringData}
                  startAngle={180}
                  endAngle={0}
                >
                  <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                  <RadialBar dataKey="value" background cornerRadius={14} />
                  <text x="50%" y="52%" textAnchor="middle" dominantBaseline="middle" className="fill-slateInk text-3xl font-extrabold">
                    {userAnalytics.averageProgress}%
                  </text>
                </RadialBarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <KpiCard label="Average Progress" value={`${userAnalytics.averageProgress}%`} />
              <KpiCard label="Velocity" value={String(userAnalytics.velocity)} subtitle="Daily progress trend" />
              <KpiCard label="Contribution" value={`${userAnalytics.contributionPercentage}%`} />
              <KpiCard label="Consistency" value={`${userAnalytics.consistencyScore}%`} subtitle={`Rank: ${userAnalytics.rank || '-'}`} />
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <TrendLineChart data={userAnalytics.weeklyTrend} />
            <ProgressEntryForm teamId={teamId} role={user.role} onSubmitted={loadData} />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <div className="card overflow-x-auto">
              <h3 className="mb-3 text-lg font-bold text-slateInk">Recent Entries</h3>
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Progress %</th>
                    <th className="py-2 pr-3">Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {userAnalytics.recentEntries.map((entry) => (
                    <tr key={`${entry.date}-${entry.hoursSpent}`} className="border-b border-slate-100">
                      <td className="py-2 pr-3">{entry.date}</td>
                      <td className="py-2 pr-3">{entry.percentage}</td>
                      <td className="py-2 pr-3">{entry.hoursSpent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h3 className="mb-3 text-lg font-bold text-slateInk">Team Signal</h3>
              {teamAnalytics ? (
                <>
                  <p className="text-sm text-slate-600">Team Score: {teamAnalytics.teamScore}%</p>
                  <p className="mt-1 text-sm text-slate-600">Risk: {teamAnalytics.risk.status}</p>
                  <p className="mt-1 text-sm text-slate-600">Actual Velocity: {teamAnalytics.risk.actualVelocity}</p>
                  <p className="mt-1 text-sm text-slate-600">Required Velocity: {teamAnalytics.risk.requiredVelocity}</p>
                  {teamAnalytics.notifications.length > 0 ? (
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-rose-600">
                      {teamAnalytics.notifications.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-emerald-600">Team is currently on track.</p>
                  )}
                </>
              ) : (
                <p className="text-sm text-slate-500">Team analytics unavailable.</p>
              )}
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
};

export default RoleDashboardPage;
