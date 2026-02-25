import { useState } from 'react';
import type { FormEvent } from 'react';

import apiClient from '../../api/axios';
import type { Role } from '../../types';

interface ProgressEntryFormProps {
  teamId: string;
  role: Role;
  onSubmitted: () => Promise<void>;
}

const getErrorMessage = (error: unknown) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
  ) {
    return (error as { response: { data: { message: string } } }).response.data.message;
  }

  return 'Unable to submit progress.';
};

const ProgressEntryForm = ({ teamId, role, onSubmitted }: ProgressEntryFormProps) => {
  const [percentage, setPercentage] = useState('');
  const [hoursSpent, setHoursSpent] = useState('');
  const [notes, setNotes] = useState('');
  const [insights, setInsights] = useState('');
  const [entryDate, setEntryDate] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await apiClient.post('/progress', {
        teamId,
        percentage: Number(percentage),
        hoursSpent: Number(hoursSpent),
        notes,
        insights: role === 'Analyzer' ? insights : undefined,
        entryDate: entryDate || undefined,
      });

      setPercentage('');
      setHoursSpent('');
      setNotes('');
      setInsights('');
      setEntryDate('');
      await onSubmitted();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="card space-y-3" onSubmit={handleSubmit}>
      <h3 className="text-lg font-bold text-slateInk">Add Progress Entry</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-slate-600">
          Progress %
          <input
            className="input mt-1"
            type="number"
            min={0}
            max={100}
            value={percentage}
            onChange={(event) => setPercentage(event.target.value)}
            required
          />
        </label>
        <label className="text-sm text-slate-600">
          Hours Spent
          <input
            className="input mt-1"
            type="number"
            min={0}
            max={24}
            step="0.5"
            value={hoursSpent}
            onChange={(event) => setHoursSpent(event.target.value)}
            required
          />
        </label>
      </div>
      <label className="text-sm text-slate-600">
        Notes
        <textarea
          className="input mt-1 min-h-24"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          required
        />
      </label>
      {role === 'Analyzer' ? (
        <label className="text-sm text-slate-600">
          Data Insights (optional)
          <textarea
            className="input mt-1 min-h-20"
            value={insights}
            onChange={(event) => setInsights(event.target.value)}
          />
        </label>
      ) : null}
      <label className="text-sm text-slate-600">
        Entry Date (optional)
        <input
          className="input mt-1"
          type="date"
          value={entryDate}
          onChange={(event) => setEntryDate(event.target.value)}
        />
      </label>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      <button disabled={loading} type="submit" className="btn-primary w-full disabled:opacity-60">
        {loading ? 'Submitting...' : 'Submit Progress'}
      </button>
    </form>
  );
};

export default ProgressEntryForm;

