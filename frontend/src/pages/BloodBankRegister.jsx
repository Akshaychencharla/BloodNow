import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';

export default function BloodBankRegister() {
  const [form, setForm] = useState({
    bank_name:'', registration_reference:'', contact_person:'', phone:'', email:'', address:'', city:'', password:''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    setLoading(true);
    try {
      const res = await api.post('/auth/blood-bank/register', form);
      setSuccess(res.data.message || 'Registration submitted. You can now log in.');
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
          <h1>Blood Bank Registration</h1>
          <p className="muted">Register your blood bank to manage and publish reported blood availability. Admin approval is required before inventory publishing.</p>
        </div>
        <form className="card form-card" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          <label className="field"><span>Blood Bank Name *</span><input name="bank_name" value={form.bank_name} onChange={handleChange} required /></label>
          <label className="field"><span>Registration / License Reference *</span><input name="registration_reference" value={form.registration_reference} onChange={handleChange} required /></label>
          <label className="field"><span>Contact Person *</span><input name="contact_person" value={form.contact_person} onChange={handleChange} required /></label>
          <label className="field"><span>Phone Number *</span><input name="phone" value={form.phone} onChange={handleChange} required /></label>
          <label className="field"><span>Email *</span><input type="email" name="email" value={form.email} onChange={handleChange} required /></label>
          <label className="field"><span>Address *</span><textarea name="address" value={form.address} onChange={handleChange} required rows={3} /></label>
          <label className="field"><span>City *</span><input name="city" value={form.city} onChange={handleChange} required /></label>
          <label className="field"><span>Password * (min 6 characters)</span><input type="password" name="password" value={form.password} onChange={handleChange} required minLength={6} /></label>
          <p className="muted small">By registering, you agree to provide accurate reported availability and update stock promptly. BloodNow displays reported information only.</p>
          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>{loading ? 'Submitting...' : 'Register Blood Bank'}</button>
          <p className="form-footer">Already registered? <Link to="/blood-bank/login">Login here</Link></p>
        </form>
      </div>
    </div>
  );
}
