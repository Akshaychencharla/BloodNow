import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [donors, setDonors] = useState([]);
  const [banks, setBanks] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [s, d, b, i] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/donors'),
        api.get('/admin/blood-banks'),
        api.get('/admin/inventory'),
      ]);
      setStats(s.data);
      setDonors(d.data);
      setBanks(b.data);
      setInventory(i.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const refreshStats = async () => {
    try {
      const s = await api.get('/admin/stats');
      setStats(s.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const setDonorStatus = async (donor, status) => {
    setError(''); setMessage('');
    try {
      await api.patch(`/admin/donors/${donor.id}/status`, { availability_status: status, reason: 'Admin update' });
      setDonors(donors.map(d => d.id === donor.id ? { ...d, availability_status: status } : d));
      setMessage(`Donor "${donor.name}" marked ${status}.`);
      refreshStats();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  const deleteDonor = async (donor) => {
    if (!window.confirm(`Remove donor "${donor.name}"? This cannot be undone.`)) return;
    setError(''); setMessage('');
    try {
      await api.delete(`/admin/donors/${donor.id}`);
      setDonors(donors.filter(d => d.id !== donor.id));
      setMessage(`Donor "${donor.name}" removed.`);
      refreshStats();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  const setBankApproval = async (bank, status) => {
    setError(''); setMessage('');
    try {
      await api.patch(`/admin/blood-banks/${bank.id}/approval`, { approval_status: status });
      setBanks(banks.map(b => b.id === bank.id ? { ...b, approval_status: status } : b));
      setMessage(`Blood bank "${bank.bank_name}" set to ${status}.`);
      refreshStats();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  const deleteInventory = async (item) => {
    if (!window.confirm('Delete this inventory record?')) return;
    setError(''); setMessage('');
    try {
      await api.delete(`/admin/inventory/${item.id}`);
      setInventory(inventory.filter(i => i.id !== item.id));
      setMessage('Inventory record removed.');
      refreshStats();
    } catch (err) { setError(getErrorMessage(err)); }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleString() : 'N/A';
  if (loading) return <div className="page"><div className="container"><p>Loading admin dashboard...</p></div></div>;

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <p className="eyebrow">Administration</p>
          <h1>Admin Dashboard</h1>
          <p className="muted">Monitor platform activity and manage donors, blood banks, and inventory.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        {stats && (
          <div className="stats-grid">
            <div className="card stat-card"><div className="stat-num">{stats.total_donors}</div><div className="stat-label">Total Donors</div></div>
            <div className="card stat-card"><div className="stat-num text-green">{stats.active_donors}</div><div className="stat-label">Active Donors</div></div>
            <div className="card stat-card"><div className="stat-num">{stats.inactive_donors}</div><div className="stat-label">Inactive Donors</div></div>
            <div className="card stat-card"><div className="stat-num">{stats.total_blood_banks}</div><div className="stat-label">Blood Banks</div></div>
            <div className="card stat-card"><div className="stat-num text-warn">{stats.pending_blood_banks}</div><div className="stat-label">Pending Approvals</div></div>
            <div className="card stat-card"><div className="stat-num text-green">{stats.approved_blood_banks}</div><div className="stat-label">Approved Banks</div></div>
            <div className="card stat-card"><div className="stat-num">{stats.total_inventory}</div><div className="stat-label">Inventory Records</div></div>
            <div className="card stat-card"><div className="stat-num">{stats.unavailable_inventory}</div><div className="stat-label">Unavailable/Outdated</div></div>
          </div>
        )}

        <div className="section-block">
          <h2>Blood Banks</h2>
          <div className="card table-card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>City</th><th>Contact</th><th>Email</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {banks.map(bank => (
                    <tr key={bank.id}>
                      <td>{bank.bank_name}<div className="muted small">{bank.registration_reference}</div></td>
                      <td>{bank.city}</td>
                      <td>{bank.contact_person}<div className="muted small">{bank.phone}</div></td>
                      <td>{bank.email}</td>
                      <td><span className={`badge ${bank.approval_status === 'approved' ? 'badge-green' : bank.approval_status === 'pending' ? 'badge-warn' : 'badge-gray'}`}>{bank.approval_status}</span></td>
                      <td className="table-actions">
                        {bank.approval_status !== 'approved' && <button className="btn btn-ghost btn-sm" onClick={() => setBankApproval(bank, 'approved')}>Approve</button>}
                        {bank.approval_status !== 'deactivated' && <button className="btn btn-danger btn-sm" onClick={() => setBankApproval(bank, 'deactivated')}>Deactivate</button>}
                        {bank.approval_status === 'deactivated' && <button className="btn btn-ghost btn-sm" onClick={() => setBankApproval(bank, 'pending')}>Set Pending</button>}
                      </td>
                    </tr>
                  ))}
                  {banks.length === 0 && <tr><td colSpan="6" className="muted">No blood banks registered.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="section-block">
          <h2>Donors</h2>
          <div className="card table-card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Name</th><th>Blood Group</th><th>City</th><th>Phone</th><th>Status</th><th>Consent</th><th>Actions</th></tr></thead>
                <tbody>
                  {donors.map(donor => (
                    <tr key={donor.id}>
                      <td>{donor.name}</td>
                      <td><span className="blood-group">{donor.blood_group}</span></td>
                      <td>{donor.city}</td>
                      <td>{donor.phone}</td>
                      <td><span className={`badge ${donor.availability_status === 'active' ? 'badge-green' : 'badge-gray'}`}>{donor.availability_status}</span></td>
                      <td>{donor.contact_consent ? 'Yes' : 'No'}</td>
                      <td className="table-actions">
                        {donor.availability_status === 'active'
                          ? <button className="btn btn-ghost btn-sm" onClick={() => setDonorStatus(donor, 'inactive')}>Set Inactive</button>
                          : <button className="btn btn-ghost btn-sm" onClick={() => setDonorStatus(donor, 'active')}>Set Active</button>}
                        <button className="btn btn-danger btn-sm" onClick={() => deleteDonor(donor)}>Remove</button>
                      </td>
                    </tr>
                  ))}
                  {donors.length === 0 && <tr><td colSpan="7" className="muted">No donors registered.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="section-block">
          <h2>Inventory Records</h2>
          <div className="card table-card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Blood Bank</th><th>Group</th><th>Component</th><th>Qty</th><th>Status</th><th>Last Updated</th><th>Action</th></tr></thead>
                <tbody>
                  {inventory.map(item => (
                    <tr key={item.id}>
                      <td>{item.blood_bank?.bank_name || 'N/A'}<div className="muted small">{item.blood_bank?.city}</div></td>
                      <td><span className="blood-group">{item.blood_group}</span></td>
                      <td>{item.component}</td>
                      <td>{item.quantity} {item.unit}</td>
                      <td><span className={`badge ${item.availability_status === 'available' ? 'badge-green' : 'badge-gray'}`}>{item.availability_status}</span></td>
                      <td>{formatDate(item.last_updated)}</td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => deleteInventory(item)}>Delete</button></td>
                    </tr>
                  ))}
                  {inventory.length === 0 && <tr><td colSpan="7" className="muted">No inventory records.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
