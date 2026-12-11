import { useRef, useState } from 'react';
import api, { getErrorMessage } from '../api';

const BLOOD_GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const COMPONENTS = ['Whole Blood', 'Packed Red Cells (PRBC)', 'Platelets', 'Plasma'];

export default function SearchBlood() {
  const [filters, setFilters] = useState({ blood_group: '', component: '', city: '' });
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
      if (filters.component) params.component = filters.component;
      if (filters.city) params.city = filters.city;
      const res = await api.get('/search/blood', { params });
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

  const formatDate = (d) => d ? new Date(d).toLocaleString() : 'N/A';

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <p className="eyebrow">Public Search</p>
          <h1>Find Blood Availability</h1>
          <p className="muted">Search reported blood inventory by blood group, component, and city. No login required.</p>
        </div>

        <div className="notice-banner">
          <strong>Important:</strong> Results show reported availability, not verified live stock. Always call the blood bank to confirm before traveling.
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
              <span>Component</span>
              <select name="component" value={filters.component} onChange={handleChange}>
                <option value="">All components</option>
                {COMPONENTS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="field">
              <span>City</span>
              <input name="city" value={filters.city} onChange={handleChange} placeholder="e.g. Mumbai" />
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Searching...' : 'Search Availability'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => { requestIdRef.current += 1; setFilters({ blood_group:'', component:'', city:'' }); setResults([]); setSearched(false); setError(''); setLoading(false); }}>Clear</button>
          </div>
        </form>

        {error && <div className="alert alert-error">{error}</div>}

        {searched && (
          <div className="results-header">
            <h2>Search Results</h2>
            <span className="muted">{results.length} result{results.length !== 1 ? 's' : ''} found</span>
          </div>
        )}

        <div className="results-grid">
          {results.map((item) => (
            <div className="card result-card" key={item.id}>
              <div className="result-top">
                <div>
                  <h3 className="result-title">{item.blood_bank?.bank_name || 'Blood Bank'}</h3>
                  <p className="muted small">{item.blood_bank?.city}</p>
                </div>
                <span className={`badge ${item.availability_status === 'available' ? 'badge-green' : 'badge-gray'}`}>
                  {item.availability_status === 'available' ? 'Reported Available' : 'Unavailable'}
                </span>
              </div>
              <div className="result-details">
                <div className="detail"><span className="label">Blood Group</span><span className="value blood-group">{item.blood_group}</span></div>
                <div className="detail"><span className="label">Component</span><span className="value">{item.component}</span></div>
                <div className="detail"><span className="label">Reported Quantity</span><span className="value">{item.quantity} {item.unit}</span></div>
                <div className="detail"><span className="label">Last Updated</span><span className="value">{formatDate(item.last_updated)}</span></div>
              </div>
              <div className="result-contact">
                <p><strong>Address:</strong> {item.blood_bank?.address}</p>
                <p><strong>Contact:</strong> {item.blood_bank?.phone}</p>
              </div>
              <div className="result-actions">
                {item.blood_bank?.phone && (
                  <a className="btn btn-primary" href={`tel:${item.blood_bank.phone}`}>Call Blood Bank</a>
                )}
              </div>
            </div>
          ))}
        </div>

        {searched && results.length === 0 && !loading && (
          <div className="card empty-state">
            <h3>No matching availability found</h3>
            <p className="muted">Try a different blood group, component, or city. You can also contact nearby blood banks directly or search for active donors.</p>
          </div>
        )}
      </div>
    </div>
  );
}


