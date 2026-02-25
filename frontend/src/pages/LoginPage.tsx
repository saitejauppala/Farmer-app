import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

const getErrorMessage = (error: unknown) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
  ) {
    return (error as { response: { data: { message: string } } }).response.data.message;
  }

  return 'Login failed.';
};

const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login({ email, password });
      const storedUser = localStorage.getItem('dashboard_user');
      let role: string | null = null;
      let teamId: string | null = null;

      if (storedUser) {
        try {
          const parsed = JSON.parse(storedUser) as { role?: string; teamId?: string | null };
          role = parsed.role || null;
          teamId = parsed.teamId || null;
        } catch (_error) {
          role = null;
          teamId = null;
        }
      }

      if (role === 'Admin') {
        navigate('/admin');
      } else if (!teamId) {
        navigate('/collaborate');
      } else {
        navigate('/role');
      }
    } catch (loginError) {
      setError(getErrorMessage(loginError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="card w-full max-w-md">
        <h1 className="text-2xl font-extrabold text-slateInk">Sign In</h1>
        <p className="mt-1 text-sm text-slate-500">Access your team performance workspace.</p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <label className="text-sm text-slate-600">
            Email
            <input
              className="input mt-1"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="text-sm text-slate-600">
            Password
            <input
              className="input mt-1"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <button className="btn-primary w-full disabled:opacity-60" type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-500">
          New user?{' '}
          <Link className="font-semibold text-ocean" to="/register">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
