import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../AuthContext';

export default function BloodBankLogin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/blood-bank/login', form);
      login(res.data);
      navigate('/blood-bank/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container narrow">
        <div className="page-header">
          <p className="eyebrow">Blood Bank Portal</p>
          <h1>Blood Bank Login</h1>
          <p className="muted">Log in to manage your profile and blood inventory.</p>
        </div>
        <form className="card form-card" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}
          <label className="field"><span>Email</span><input name="identifier" type="email" value={form.identifier} onChange={handleChange} required /></label>
          <label className="field"><span>Password</span><input type="password" name="password" value={form.password} onChange={handleChange} required /></label>
          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</button>
          <p className="form-footer">New blood bank? <Link to="/blood-bank/register">Register here</Link></p>
        </form>
      </div>
    </div>
  );
}
