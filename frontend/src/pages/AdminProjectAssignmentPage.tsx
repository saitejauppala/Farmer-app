import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import apiClient from '../api/axios';
import type { TeamSummary } from '../types';

type RoleAssignmentsForm = {
  Developer: string;
  Strategist: string;
  Analyzer: string;
  Presenter: string;
};

const TEAM_ROLES = ['Developer', 'Strategist', 'Analyzer', 'Presenter'] as const;

interface TeamDetailResponse {
  team: {
    _id: string;
    projectTitle: string | null;
    startDate: string | null;
    targetDate: string | null;
    roleAssignments: {
      Developer: { _id: string } | string | null;
      Strategist: { _id: string } | string | null;
      Analyzer: { _id: string } | string | null;
      Presenter: { _id: string } | string | null;
    };
  };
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

const toIdValue = (value: { _id: string } | string | null) => {
  if (!value) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  return value._id;
};

const AdminProjectAssignmentPage = () => {
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [roleAssignments, setRoleAssignments] = useState<RoleAssignmentsForm>({
    Developer: '',
    Strategist: '',
    Analyzer: '',
    Presenter: '',
  });
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [removingRole, setRemovingRole] = useState<keyof RoleAssignmentsForm | null>(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadTeams = async () => {
    const { data } = await apiClient.get<{ teams: TeamSummary[] }>('/team');
    setTeams(data.teams);
    setSelectedTeamId((previous) => {
      if (data.teams.length === 0) {
        return '';
      }

      if (previous && data.teams.some((team) => team._id === previous)) {
        return previous;
      }

      return data.teams[0]._id;
    });
  };

  const loadSelectedTeam = async (teamId: string) => {
    if (!teamId) {
      return;
    }

    const { data } = await apiClient.get<TeamDetailResponse>(`/team/${teamId}`);
    setProjectTitle(data.team.projectTitle || '');
    setStartDate(data.team.startDate ? data.team.startDate.slice(0, 10) : '');
    setTargetDate(data.team.targetDate ? data.team.targetDate.slice(0, 10) : '');
    setRoleAssignments({
      Developer: toIdValue(data.team.roleAssignments?.Developer || null),
      Strategist: toIdValue(data.team.roleAssignments?.Strategist || null),
      Analyzer: toIdValue(data.team.roleAssignments?.Analyzer || null),
      Presenter: toIdValue(data.team.roleAssignments?.Presenter || null),
    });
  };

  useEffect(() => {
    const bootstrap = async () => {
      setLoading(true);
      setError('');
      try {
        await loadTeams();
      } catch (loadError) {
        setError(getErrorMessage(loadError));
      } finally {
        setLoading(false);
      }
    };

    bootstrap().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!selectedTeamId) {
      return;
    }

    const fetchTeamDetails = async () => {
      setLoading(true);
      setError('');
      setSuccessMessage('');
      try {
        await loadSelectedTeam(selectedTeamId);
      } catch (loadError) {
        setError(getErrorMessage(loadError));
      } finally {
        setLoading(false);
      }
    };

    fetchTeamDetails().catch(() => undefined);
  }, [selectedTeamId]);

  const handleAssignment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedTeamId) {
      setError('Select a team first.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccessMessage('');

    try {
      await apiClient.patch(`/team/${selectedTeamId}/project-assignment`, {
        projectTitle,
        startDate,
        targetDate,
        roleAssignments: {
          Developer: roleAssignments.Developer || null,
          Strategist: roleAssignments.Strategist || null,
          Analyzer: roleAssignments.Analyzer || null,
          Presenter: roleAssignments.Presenter || null,
        },
      });

      await loadTeams();
      setSuccessMessage('Project assignment saved for selected team.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveMember = async (role: keyof RoleAssignmentsForm) => {
    if (!selectedTeamId) {
      setError('Select a team first.');
      return;
    }

    setRemovingRole(role);
    setError('');
    setSuccessMessage('');

    try {
      await apiClient.delete(`/team/${selectedTeamId}/member/${role}`);
      await Promise.all([loadSelectedTeam(selectedTeamId), loadTeams()]);
      setSuccessMessage(`${role} member removed from team.`);
    } catch (removeError) {
      setError(getErrorMessage(removeError));
    } finally {
      setRemovingRole(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="card space-y-3">
        <h2 className="text-xl font-bold text-slateInk">Project Assignment Panel</h2>
        <p className="text-sm text-slate-500">Assign or update project details for any team from one place.</p>
        <label className="text-sm text-slate-600">
          Select Team
          <select
            className="input mt-1"
            value={selectedTeamId}
            onChange={(event) => setSelectedTeamId(event.target.value)}
            disabled={loading || teams.length === 0}
          >
            {teams.length === 0 ? <option value="">No teams found</option> : null}
            {teams.map((team) => (
              <option key={team._id} value={team._id}>
                {team.name} ({team.teamUid}) | {team.projectTitle || 'Project Pending'}
              </option>
            ))}
          </select>
        </label>
      </div>

      <form className="card space-y-3" onSubmit={handleAssignment}>
        <h3 className="text-lg font-bold text-slateInk">Assign Project</h3>
        <input
          className="input"
          placeholder="Project title"
          value={projectTitle}
          onChange={(event) => setProjectTitle(event.target.value)}
          required
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-slate-600">
            Start Date
            <input
              className="input mt-1"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              required
            />
          </label>
          <label className="text-sm text-slate-600">
            Target Date
            <input
              className="input mt-1"
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
              required
            />
          </label>
        </div>
        <h4 className="pt-1 text-sm font-semibold uppercase tracking-wide text-slate-500">Optional Role User Assignment</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          {TEAM_ROLES.map((role) => (
            <label key={role} className="text-sm text-slate-600">
              {role} User ID
              <div className="mt-1 flex items-center gap-2">
                <input
                  className="input"
                  value={roleAssignments[role]}
                  onChange={(event) =>
                    setRoleAssignments((prev) => ({
                      ...prev,
                      [role]: event.target.value,
                    }))
                  }
                  placeholder="MongoDB ObjectId (optional)"
                />
                <button
                  type="button"
                  className="btn-secondary whitespace-nowrap"
                  disabled={!roleAssignments[role] || submitting || loading || removingRole !== null}
                  onClick={() => handleRemoveMember(role)}
                >
                  {removingRole === role ? 'Removing...' : 'Remove'}
                </button>
              </div>
            </label>
          ))}
        </div>
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        {successMessage ? <p className="text-sm text-emerald-600">{successMessage}</p> : null}
        <button className="btn-primary w-full sm:w-auto" type="submit" disabled={submitting || loading || !selectedTeamId}>
          {submitting ? 'Saving...' : 'Save Project Assignment'}
        </button>
      </form>
    </section>
  );
};

export default AdminProjectAssignmentPage;
