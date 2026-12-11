import { useRef, useState } from 'react';
import api, { getErrorMessage } from '../api';

const BLOOD_GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];

export default function SearchDonors() {
  const [filters, setFilters] = useState({ blood_group: '', city: '' });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);
  const requestIdRef = useRef(0);

  const handleChange = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const handleSearch = async (e) => {
    e?.preventDefault();
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filters.blood_group) params.blood_group = filters.blood_group;
      if (filters.city) params.city = filters.city;
      const res = await api.get('/donors/search', { params });
      if (requestId !== requestIdRef.current) return;
      setResults(res.data);
      setSearched(true);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(getErrorMessage(err));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <p className="eyebrow">Public Search</p>
          <h1>Find Active Donors</h1>
          <p className="muted">Search donors who have marked themselves as active and consented to be contacted. No login required.</p>
        </div>

        <div className="notice-banner">
          <strong>Important:</strong> Donor availability and medical eligibility must be confirmed directly. Donors shown here have explicitly agreed to be contacted.
        </div>

        <form className="card search-form" onSubmit={handleSearch}>
          <div className="form-grid">
            <label className="field">
              <span>Blood Group</span>
              <select name="blood_group" value={filters.blood_group} onChange={handleChange}>
                <option value="">All blood groups</option>
                {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </label>
            <label className="field">
              <span>City</span>
              <input name="city" value={filters.city} onChange={handleChange} placeholder="e.g. Delhi" />
            </label>
            <div className="field field-action">
              <span>&nbsp;</span>
              <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Searching...' : 'Search Donors'}</button>
            </div>
          </div>
        </form>

        {error && <div className="alert alert-error">{error}</div>}

        {searched && (
          <div className="results-header">
            <h2>Donor Results</h2>
            <span className="muted">{results.length} donor{results.length !== 1 ? 's' : ''} found</span>
          </div>
        )}

        <div className="results-grid">
          {results.map((donor) => (
            <div className="card result-card" key={donor.id}>
              <div className="result-top">
                <div>
                  <h3 className="result-title">{donor.name}</h3>
                  <p className="muted small">{donor.city}</p>
                </div>
                <span className="badge badge-green">Active</span>
              </div>
              <div className="result-details">
                <div className="detail"><span className="label">Blood Group</span><span className="value blood-group">{donor.blood_group}</span></div>
                <div className="detail"><span className="label">Availability</span><span className="value">Reported Active</span></div>
              </div>
              <div className="result-actions">
                {donor.contact_consent && donor.phone ? (
                  <a className="btn btn-primary" href={`tel:${donor.phone}`}>Call Donor</a>
                ) : (
                  <span className="muted small">Contact not available</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {searched && results.length === 0 && !loading && (
          <div className="card empty-state">
            <h3>No active donors found</h3>
            <p className="muted">Try a different blood group or city. Only donors who are active and have consented to public contact are shown.</p>
          </div>
        )}
      </div>
    </div>
  );
}

