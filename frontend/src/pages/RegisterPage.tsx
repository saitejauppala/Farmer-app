import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';

const roleOptions: Role[] = ['Developer', 'Strategist', 'Analyzer', 'Presenter', 'Admin'];

const getErrorMessage = (error: unknown) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
  ) {
    return (error as { response: { data: { message: string } } }).response.data.message;
  }

  return 'Registration failed.';
};

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('Developer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await register({
        name,
        email,
        password,
        role,
      });

      if (role === 'Admin') {
        navigate('/admin');
      } else {
        navigate('/collaborate');
      }
    } catch (registerError) {
      setError(getErrorMessage(registerError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="card w-full max-w-lg">
        <h1 className="text-2xl font-extrabold text-slateInk">Create Account</h1>
        <p className="mt-1 text-sm text-slate-500">
          Register first. You will get a unique user UID for collaboration after signup.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <label className="text-sm text-slate-600">
            Name
            <input className="input mt-1" value={name} onChange={(event) => setName(event.target.value)} required />
          </label>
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
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <label className="text-sm text-slate-600">
            Role
            <select className="input mt-1" value={role} onChange={(event) => setRole(event.target.value as Role)}>
              {roleOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <button className="btn-primary w-full disabled:opacity-60" type="submit" disabled={loading}>
            {loading ? 'Registering...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-500">
          Already have an account?{' '}
          <Link className="font-semibold text-ocean" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
