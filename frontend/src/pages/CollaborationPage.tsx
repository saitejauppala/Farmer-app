import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';

import apiClient from '../api/axios';
import { useAuth } from '../context/AuthContext';
import type { CollaborationContext } from '../types';

const getErrorMessage = (error: unknown) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
  ) {
    return (error as { response: { data: { message: string } } }).response.data.message;
  }

  return 'Operation failed.';
};

const CollaborationPage = () => {
  const { syncTeamAssignment } = useAuth();
  const [context, setContext] = useState<CollaborationContext | null>(null);
  const [inviteeUid, setInviteeUid] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadContext = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get<{ data: CollaborationContext }>('/collaboration/me');
      setContext(data.data);
      if (data.data.me.teamId) {
        syncTeamAssignment(data.data.me.teamId, data.data.team?.teamUid || null);
      }
      return data.data;
    } catch (loadError) {
      setError(getErrorMessage(loadError));
      return null;
    } finally {
      setLoading(false);
    }
  }, [syncTeamAssignment]);

  useEffect(() => {
    loadContext().catch(() => undefined);
  }, [loadContext]);

  const handleInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      await apiClient.post('/collaboration/invite', {
        inviteeUid,
      });
      setInviteeUid('');
      setMessage('Invite sent successfully.');
      await loadContext();
    } catch (inviteError) {
      setError(getErrorMessage(inviteError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespond = async (inviteId: string, action: 'accept' | 'reject') => {
    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      const latestContext = await loadContext();
      const canRespond = latestContext?.incomingInvites.some((invite) => invite.id === inviteId);

      if (!canRespond) {
        setError('This invite does not belong to your current logged-in account. Sign in as the invited user.');
        return;
      }

      await apiClient.patch(`/collaboration/invite/${inviteId}/respond`, {
        action,
      });
      setMessage(`Invite ${action}ed.`);
      await loadContext();
    } catch (respondError) {
      const message = getErrorMessage(respondError);
      if (message === 'You cannot respond to this invite') {
        setError('This invite belongs to another account. Sign in as the invited user and try again.');
      } else {
        setError(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="card space-y-3">
        <h2 className="text-xl font-bold text-slateInk">Collaboration Panel</h2>
        {loading ? <p className="text-sm text-slate-500">Loading collaboration data...</p> : null}
        {context ? (
          <>
            <p className="text-sm text-slate-600">
              Your User UID: <span className="font-mono font-semibold">{context.me.userUid}</span>
            </p>
            <p className="text-sm text-slate-600">Role: {context.me.role}</p>
            <p className="text-sm text-slate-600">
              Team Status:{' '}
              {context.team ? (
                <span className="font-semibold text-emerald-700">
                  Joined ({context.team.teamUid})
                </span>
              ) : (
                <span className="font-semibold text-amber-700">Not in team yet</span>
              )}
            </p>
            {context.team ? (
              <Link to="/role" className="btn-primary w-full sm:w-auto">
                Go To Role Dashboard
              </Link>
            ) : null}
          </>
        ) : null}
      </div>

      <form className="card space-y-3" onSubmit={handleInvite}>
        <h3 className="text-lg font-bold text-slateInk">Invite Collaborator By User UID</h3>
        <label className="text-sm text-slate-600">
          Collaborator UID
          <input
            className="input mt-1"
            value={inviteeUid}
            onChange={(event) => setInviteeUid(event.target.value.toUpperCase())}
            placeholder="USR-XXXXXX"
            required
          />
        </label>
        <button className="btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Sending...' : 'Send Invite'}
        </button>
      </form>

      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {message ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </p>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="card">
          <h3 className="mb-3 text-lg font-bold text-slateInk">Incoming Invites</h3>
          {context?.incomingInvites.length ? (
            <div className="space-y-2">
              {context.incomingInvites.map((invite) => (
                <div key={invite.id} className="rounded-xl border border-slate-100 px-3 py-2">
                  <p className="text-sm text-slateInk">
                    {invite.inviter?.name} ({invite.inviter?.role}) | {invite.inviter?.userUid}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={submitting}
                      onClick={() => handleRespond(invite.id, 'accept')}
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={submitting}
                      onClick={() => handleRespond(invite.id, 'reject')}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No incoming invites.</p>
          )}
        </div>

        <div className="card">
          <h3 className="mb-3 text-lg font-bold text-slateInk">Outgoing Invites</h3>
          {context?.outgoingInvites.length ? (
            <div className="space-y-2">
              {context.outgoingInvites.map((invite) => (
                <div key={invite.id} className="rounded-xl border border-slate-100 px-3 py-2">
                  <p className="text-sm text-slateInk">
                    To: {invite.invitee?.name} ({invite.invitee?.role}) | {invite.invitee?.userUid}
                  </p>
                  <p className="text-xs text-slate-500">{new Date(invite.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No outgoing invites.</p>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="mb-3 text-lg font-bold text-slateInk">Current Team Members</h3>
        {context?.team ? (
          <div className="space-y-2">
            <p className="text-sm text-slate-600">
              Team UID: <span className="font-mono font-semibold">{context.team.teamUid}</span>
            </p>
            {context.team.members.map((member) => (
              <div key={member.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-sm">
                <span>
                  {member.name} ({member.role})
                </span>
                <span className="font-mono text-xs">{member.userUid}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            No team formed yet. Invite collaborators with their user UID.
          </p>
        )}
      </div>
    </section>
  );
};

export default CollaborationPage;
