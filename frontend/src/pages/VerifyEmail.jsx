import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState('verifying'); // verifying | success | error
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    const run = async () => {
      if (!token) {
        setStatus('error');
        setMessage('Missing verification token. Please use the link from your email.');
        return;
      }
      try {
        const res = await api.post('/auth/verify-email', { token });
        setStatus('success');
        setMessage(res.data.message || 'Email verified successfully.');
      } catch (err) {
        setStatus('error');
        setMessage(getErrorMessage(err));
      }
    };
    run();
  }, [token]);

  return (
    <div className="page">
      <div className="container narrow">
        <div className="page-header">
          <p className="eyebrow">Account Verification</p>
          <h1>Verify Email</h1>
          <p className="muted">Confirm your email address to activate your BloodNow account.</p>
        </div>
        <div className="card form-card">
          {status === 'verifying' && <div className="alert alert-warn">{message}</div>}
          {status === 'success' && <div className="alert alert-success">{message}</div>}
          {status === 'error' && <div className="alert alert-error">{message}</div>}

          <div className="form-actions">
            <Link className="btn btn-primary" to="/donor/login">Donor Login</Link>
            <Link className="btn btn-ghost" to="/blood-bank/login">Blood Bank Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
