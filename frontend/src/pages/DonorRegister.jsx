import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';

const BLOOD_GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];

export default function DonorRegister() {
  const [form, setForm] = useState({ name:'', email:'', phone:'', blood_group:'', city:'', password:'', contact_consent:false });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!form.blood_group) { setError('Please select a blood group.'); return; }
    setLoading(true);
    try {
      const res = await api.post('/auth/donor/register', form);
      setSuccess(res.data.message || 'Registration successful. You can now log in.');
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
          <p className="eyebrow">Donor Portal</p>
          <h1>Donor Registration</h1>
          <p className="muted">Register to manage your availability and choose whether patients can contact you.</p>
        </div>
        <form className="card form-card" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          <label className="field"><span>Full Name *</span><input name="name" value={form.name} onChange={handleChange} required /></label>
          <label className="field"><span>Email Address *</span><input type="email" name="email" value={form.email} onChange={handleChange} required placeholder="you@example.com" /></label>
          <label className="field"><span>Phone Number *</span><input name="phone" value={form.phone} onChange={handleChange} required placeholder="e.g. 9876543210" /></label>
          <label className="field">
            <span>Blood Group *</span>
            <select name="blood_group" value={form.blood_group} onChange={handleChange} required>
              <option value="">Select blood group</option>
              {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </label>
          <label className="field"><span>City *</span><input name="city" value={form.city} onChange={handleChange} required /></label>
          <label className="field"><span>Password * (min 6 characters)</span><input type="password" name="password" value={form.password} onChange={handleChange} required minLength={6} /></label>
          <label className="checkbox-field">
            <input type="checkbox" name="contact_consent" checked={form.contact_consent} onChange={handleChange} />
            <span>I agree to be contacted by patients/public users when I am marked Active. I understand I can change this anytime.</span>
          </label>
          <p className="muted small">By registering, you confirm the information is accurate. "Active" means you are available to be contacted, not medical clearance for donation.</p>
          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>{loading ? 'Registering...' : 'Register as Donor'}</button>
          <p className="form-footer">Already registered? <Link to="/donor/login">Login here</Link></p>
        </form>
      </div>
    </div>
  );
}
