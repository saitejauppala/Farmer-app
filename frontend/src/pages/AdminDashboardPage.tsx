import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';

import apiClient from '../api/axios';
import KpiCard from '../components/common/KpiCard';
import BurndownChart from '../components/charts/BurndownChart';
import ContributionPieChart from '../components/charts/ContributionPieChart';
import RoleComparisonChart from '../components/charts/RoleComparisonChart';
import VelocityChart from '../components/charts/VelocityChart';
import { useAuth } from '../context/AuthContext';
import type { TeamAnalytics, TeamsOverview } from '../types';
import { formatDate } from '../utils/format';

interface WeightForm {
  Developer: string;
  Strategist: string;
  Analyzer: string;
  Presenter: string;
}

const getErrorMessage = (error: unknown) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
  ) {
    const message = (error as { response: { data: { message: string } } }).response.data.message;
    if (message === 'Forbidden: insufficient permissions') {
      return 'Current session is not admin. Sign in with an admin account (use separate browser profile for multi-account testing).';
    }

    return message;
  }

  return 'Operation failed.';
};

const AdminDashboardPage = () => {
  const { user } = useAuth();

  const [teamId, setTeamId] = useState(user?.teamId || '');
  const [analytics, setAnalytics] = useState<TeamAnalytics | null>(null);
  const [overview, setOverview] = useState<TeamsOverview | null>(null);
  const [weights, setWeights] = useState<WeightForm>({
    Developer: '25',
    Strategist: '25',
    Analyzer: '25',
    Presenter: '25',
  });
  const [loading, setLoading] = useState(false);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState('');

  const [teamName, setTeamName] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const canLoad = teamId.length > 0;

  const loadOverview = async () => {
    setOverviewLoading(true);

    try {
      const { data } = await apiClient.get<{ overview: TeamsOverview }>('/analytics/overview/teams');
      setOverview(data.overview);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setOverviewLoading(false);
    }
  };

  const loadAnalytics = async (id: string) => {
    if (!id) {
      setError('Enter a team id to fetch analytics.');
      return;
    }

    setLoading(true);
    setLoadingMessage('Loading analytics...');
    setError('');

    try {
      const { data } = await apiClient.get<{ analytics: TeamAnalytics }>(`/analytics/team/${id}`);
      setAnalytics(data.analytics);
      setWeights({
        Developer: String(data.analytics.team.roleWeights.Developer),
        Strategist: String(data.analytics.team.roleWeights.Strategist),
        Analyzer: String(data.analytics.team.roleWeights.Analyzer),
        Presenter: String(data.analytics.team.roleWeights.Presenter),
      });
    } catch (loadError) {
      setAnalytics(null);
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  useEffect(() => {
    loadOverview().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (user?.teamId) {
      loadAnalytics(user.teamId).catch(() => undefined);
    }
  }, [user?.teamId]);

  const handleCreateTeam = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setLoadingMessage('Creating team...');
    setError('');

    try {
      const { data } = await apiClient.post('/team', {
        name: teamName,
        projectTitle,
        startDate,
        targetDate,
      });

      const newTeamId = data.team._id as string;
      setTeamId(newTeamId);
      await Promise.all([loadAnalytics(newTeamId), loadOverview()]);
      setTeamName('');
      setProjectTitle('');
      setStartDate('');
      setTargetDate('');
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const handleWeightUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!teamId) {
      setError('Team id is required to update weights.');
      return;
    }

    setLoading(true);
    setLoadingMessage('Updating weights...');
    setError('');

    try {
      await apiClient.patch(`/team/${teamId}/weights`, {
        weights: {
          Developer: Number(weights.Developer),
          Strategist: Number(weights.Strategist),
          Analyzer: Number(weights.Analyzer),
          Presenter: Number(weights.Presenter),
        },
      });

      await Promise.all([loadAnalytics(teamId), loadOverview()]);
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  };

  const weightSum = useMemo(
    () =>
      Number(weights.Developer || 0) +
      Number(weights.Strategist || 0) +
      Number(weights.Analyzer || 0) +
      Number(weights.Presenter || 0),
    [weights]
  );

  return (
    <section className="space-y-6">
      <div className="card space-y-3">
        <h2 className="text-xl font-bold text-slateInk">Overall Team Performance</h2>
        {overviewLoading ? <p className="text-sm text-slate-500">Loading overall team summary...</p> : null}
        {overview ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <KpiCard label="Total Teams" value={String(overview.totals.totalTeams)} />
              <KpiCard label="Avg Team Score" value={`${overview.totals.averageTeamScore}%`} />
              <KpiCard label="On Track Teams" value={String(overview.totals.onTrackTeams)} tone="good" />
              <KpiCard label="At Risk Teams" value={String(overview.totals.atRiskTeams)} tone="risk" />
              <KpiCard label="Unassigned Teams" value={String(overview.totals.unassignedTeams || 0)} />
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Team</th>
                    <th className="py-2 pr-3">Team UID</th>
                    <th className="py-2 pr-3">Project</th>
                    <th className="py-2 pr-3">Score</th>
                    <th className="py-2 pr-3">Risk</th>
                    <th className="py-2 pr-3">ETA</th>
                    <th className="py-2 pr-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.teams.map((item) => (
                    <tr key={item.teamId} className="border-b border-slate-100">
                      <td className="py-2 pr-3 font-semibold text-slateInk">{item.name}</td>
                      <td className="py-2 pr-3 font-mono text-xs">{item.teamUid}</td>
                      <td className="py-2 pr-3">{item.projectTitle}</td>
                      <td className="py-2 pr-3">{item.teamScore}%</td>
                      <td className={`py-2 pr-3 ${item.riskStatus === 'At Risk' ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {item.riskStatus}
                      </td>
                      <td className="py-2 pr-3">{formatDate(item.estimatedCompletionDate)}</td>
                      <td className="py-2 pr-3">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => {
                            setTeamId(item.teamId);
                            loadAnalytics(item.teamId).catch(() => undefined);
                          }}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-500">No team summary available yet.</p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="card space-y-3">
          <h2 className="text-xl font-bold text-slateInk">Team Scope</h2>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <input
              className="input"
              value={teamId}
              onChange={(event) => setTeamId(event.target.value)}
              placeholder="Enter team id"
            />
            <button
              type="button"
              className="btn-primary"
              disabled={!canLoad || loading}
              onClick={() => loadAnalytics(teamId)}
            >
              Load Team
            </button>
          </div>
          <p className="text-sm text-slate-500">Use an existing Team ID to inspect performance and adjust role weights.</p>
        </div>

        <form className="card space-y-3" onSubmit={handleCreateTeam}>
          <h3 className="text-lg font-bold text-slateInk">Create Team</h3>
          <input
            className="input"
            placeholder="Team name"
            value={teamName}
            onChange={(event) => setTeamName(event.target.value)}
            required
          />
          <input
            className="input"
            placeholder="Project title"
            value={projectTitle}
            onChange={(event) => setProjectTitle(event.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              className="input"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              required
            />
            <input
              className="input"
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            Create Team
          </button>
        </form>
      </div>

      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {loadingMessage ? <p className="text-sm text-slate-500">{loadingMessage}</p> : null}

      {analytics ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Team Score"
              value={`${analytics.teamScore}%`}
              subtitle={analytics.team.projectTitle || 'Project Pending'}
            />
            <KpiCard label="Actual Velocity" value={String(analytics.risk.actualVelocity)} subtitle="Daily weighted trend" />
            <KpiCard label="Required Velocity" value={String(analytics.risk.requiredVelocity)} subtitle="To hit target" />
            <KpiCard
              label="Risk Status"
              value={analytics.risk.status}
              tone={analytics.risk.status === 'At Risk' ? 'risk' : 'good'}
              subtitle={`ETA: ${formatDate(analytics.estimatedCompletionDate)}`}
            />
          </div>

          <div className="card space-y-3">
            <h3 className="text-lg font-bold text-slateInk">Project Timeline</h3>
            <p className="text-sm text-slate-600">
              Team UID: <span className="font-mono">{analytics.team.teamUid}</span>
            </p>
            <p className="text-sm text-slate-600">
              Start: {formatDate(analytics.team.startDate)} | Target: {formatDate(analytics.team.targetDate)}
            </p>
            {analytics.notifications.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-rose-600">
                {analytics.notifications.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-emerald-600">No active risk notifications.</p>
            )}
          </div>

          <form className="card space-y-3" onSubmit={handleWeightUpdate}>
            <h3 className="text-lg font-bold text-slateInk">Weight Adjustment Controls</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {(['Developer', 'Strategist', 'Analyzer', 'Presenter'] as const).map((role) => (
                <label key={role} className="text-sm text-slate-600">
                  {role}
                  <input
                    className="input mt-1"
                    type="number"
                    min={0}
                    max={100}
                    value={weights[role]}
                    onChange={(event) => setWeights((prev) => ({ ...prev, [role]: event.target.value }))}
                  />
                </label>
              ))}
            </div>
            <p className={`text-sm ${weightSum === 100 ? 'text-emerald-600' : 'text-rose-600'}`}>
              Weight total: {weightSum}%
            </p>
            <button className="btn-primary" disabled={loading || weightSum !== 100} type="submit">
              Save Weights
            </button>
          </form>

          <div className="grid gap-4 xl:grid-cols-2">
            <RoleComparisonChart data={analytics.roleComparison} />
            <BurndownChart data={analytics.burnDown} />
            <VelocityChart data={analytics.weeklyProductivity} />
            <ContributionPieChart data={analytics.contributionPie} />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <div className="card overflow-x-auto">
              <h3 className="mb-3 text-lg font-bold text-slateInk">Leaderboard</h3>
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Member</th>
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.leaderboard.map((item) => (
                    <tr key={item.userId} className="border-b border-slate-100">
                      <td className="py-2 pr-3 font-semibold">#{item.rank}</td>
                      <td className="py-2 pr-3">{item.name}</td>
                      <td className="py-2 pr-3">{item.role}</td>
                      <td className="py-2 pr-3">{item.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card">
              <h3 className="mb-3 text-lg font-bold text-slateInk">Role Performance Ranking</h3>
              <div className="space-y-2">
                {analytics.roleRanking.map((item) => (
                  <div key={item.role} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2">
                    <p className="text-sm font-semibold text-slateInk">
                      #{item.rank} {item.role}
                    </p>
                    <p className="text-sm text-slate-600">Avg {item.averageProgress}%</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="card text-sm text-slate-500">Select a team to render analytics dashboards.</div>
      )}
    </section>
  );
};

export default AdminDashboardPage;
