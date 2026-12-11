import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../AuthContext';

const BLOOD_GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];

export default function DonorDashboard() {
  const { auth } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name:'', phone:'', blood_group:'', city:'', contact_consent:false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/donors/me');
      setProfile(res.data);
      setForm({
        name: res.data.name || '',
        phone: res.data.phone || '',
        blood_group: res.data.blood_group || '',
        city: res.data.city || '',
        contact_consent: !!res.data.contact_consent,
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProfile(); }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true); setMessage(''); setError('');
    try {
      const res = await api.put('/donors/me', form);
      setProfile(res.data);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async () => {
    if (!profile) return;
    const next = profile.availability_status === 'active' ? 'inactive' : 'active';
    setStatusSaving(true); setMessage(''); setError('');
    try {
      const res = await api.patch('/donors/me/status', { availability_status: next });
      setProfile(res.data);
      setMessage(`Status updated to ${next}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setStatusSaving(false);
    }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleString() : 'N/A';

  if (loading) return <div className="page"><div className="container"><p>Loading dashboard...</p></div></div>;

  return (
    <div className="page">
      <div className="container">
        <div className="page-header row-between">
          <div>
            <p className="eyebrow">Donor Dashboard</p>
            <h1>Welcome, {profile?.name || auth?.name}</h1>
            <p className="muted">Manage your availability and contact preferences. Active status means you are available to be contacted (not medical clearance).</p>
          </div>
          <div className="status-box card">
            <div className="status-label">Current Status</div>
            <div className="status-value">
              {profile?.availability_status === 'active' ? 'Active' : 'Inactive'}
            </div>
            <button className="btn btn-outline" onClick={toggleStatus} disabled={statusSaving}>
              {statusSaving ? 'Updating...' : profile?.availability_status === 'active' ? 'Set Inactive' : 'Set Active'}
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <div className="grid-2">
          <form className="card form-card" onSubmit={handleSave}>
            <h2 className="card-title">Profile Details</h2>
            <label className="field"><span>Full Name</span><input name="name" value={form.name} onChange={handleChange} required /></label>
            <label className="field"><span>Phone Number</span><input name="phone" value={form.phone} onChange={handleChange} required /></label>
            <label className="field">
              <span>Blood Group</span>
              <select name="blood_group" value={form.blood_group} onChange={handleChange} required>
                {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </label>
            <label className="field"><span>City</span><input name="city" value={form.city} onChange={handleChange} required /></label>
            <label className="checkbox-field">
              <input type="checkbox" name="contact_consent" checked={form.contact_consent} onChange={handleChange} />
              <span>Allow patients/public to see my contact number when I am Active.</span>
            </label>
            <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
          </form>

          <div className="card info-card">
            <h2 className="card-title">Visibility & Safety</h2>
            <div className="info-row"><span className="label">Publicly visible</span><span className="value">{profile?.availability_status === 'active' && profile?.contact_consent ? 'Yes (Active + Consent given)' : 'No'}</span></div>
            <div className="info-row"><span className="label">Contact consent</span><span className="value">{profile?.contact_consent ? 'Given' : 'Not given'}</span></div>
            <div className="info-row"><span className="label">Last updated</span><span className="value">{formatDate(profile?.last_updated)}</span></div>
            <hr className="divider" />
            <p className="muted small">You appear in public donor search only when your status is <strong>Active</strong> and contact consent is enabled. Set yourself to <strong>Inactive</strong> whenever you are not available.</p>
            <p className="muted small">Never share sensitive medical details over the phone. Blood banks/hospitals handle eligibility screening and donation procedures.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
