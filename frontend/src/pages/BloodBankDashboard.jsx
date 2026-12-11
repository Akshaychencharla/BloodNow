import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';

const BLOOD_GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const COMPONENTS = ['Whole Blood', 'Packed Red Cells (PRBC)', 'Platelets', 'Plasma'];

const emptyItem = { blood_group: 'A+', component: 'Whole Blood', quantity: 0, unit: 'units', availability_status: 'available' };

export default function BloodBankDashboard() {
  const [profile, setProfile] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [itemForm, setItemForm] = useState(emptyItem);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, iRes] = await Promise.all([api.get('/blood-bank/me'), api.get('/blood-bank/inventory')]);
      setProfile(pRes.data);
      setInventory(iRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const handleItemChange = (e) => {
    const { name, value } = e.target;
    setItemForm({ ...itemForm, [name]: name === 'quantity' ? Number(value) : value });
  };

  const resetForm = () => { setItemForm(emptyItem); setEditingId(null); };

  const submitItem = async (e) => {
    e.preventDefault();
    setSaving(true); setError(''); setMessage('');
    try {
      if (editingId) {
        await api.put(`/blood-bank/inventory/${editingId}`, itemForm);
        setMessage('Inventory item updated.');
      } else {
        await api.post('/blood-bank/inventory', itemForm);
        setMessage('Inventory item added.');
      }
      resetForm();
      const iRes = await api.get('/blood-bank/inventory');
      setInventory(iRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const editItem = (item) => {
    setEditingId(item.id);
    setItemForm({
      blood_group: item.blood_group,
      component: item.component,
      quantity: item.quantity,
      unit: item.unit,
      availability_status: item.availability_status,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const markUnavailable = async (item) => {
    setError(''); setMessage('');
    try {
      await api.put(`/blood-bank/inventory/${item.id}`, { ...item, availability_status: 'unavailable', quantity: item.quantity });
      const iRes = await api.get('/blood-bank/inventory');
      setInventory(iRes.data);
      setMessage('Item marked unavailable.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const deleteItem = async (id) => {
    if (!window.confirm('Delete this inventory record?')) return;
    setError(''); setMessage('');
    try {
      await api.delete(`/blood-bank/inventory/${id}`);
      setInventory(inventory.filter(i => i.id !== id));
      setMessage('Inventory item deleted.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleString() : 'N/A';
  const isApproved = profile?.approval_status === 'approved';

  if (loading) return <div className="page"><div className="container"><p>Loading dashboard...</p></div></div>;

  return (
    <div className="page">
      <div className="container">
        <div className="page-header row-between">
          <div>
            <p className="eyebrow">Blood Bank Dashboard</p>
            <h1>{profile?.bank_name}</h1>
            <p className="muted">Manage your reported blood inventory. Keep quantities and availability up to date.</p>
          </div>
          <div className="card status-box">
            <div className="status-label">Approval Status</div>
            <div className="status-value">{profile?.approval_status}</div>
            <p className="muted small">{isApproved ? 'You can manage inventory.' : 'Admin approval is required before adding inventory.'}</p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <div className="grid-2">
          <div className="card form-card">
            <h2 className="card-title">{editingId ? 'Edit Inventory Item' : 'Add Inventory Item'}</h2>
            {!isApproved && <div className="alert alert-warn">Your blood bank is not approved yet. You can view this page, but inventory changes are disabled until admin approval.</div>}
            <form onSubmit={submitItem}>
              <label className="field">
                <span>Blood Group</span>
                <select name="blood_group" value={itemForm.blood_group} onChange={handleItemChange} disabled={!isApproved}>
                  {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Component</span>
                <select name="component" value={itemForm.component} onChange={handleItemChange} disabled={!isApproved}>
                  {COMPONENTS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="field"><span>Quantity</span><input type="number" min="0" name="quantity" value={itemForm.quantity} onChange={handleItemChange} disabled={!isApproved} /></label>
              <label className="field"><span>Unit</span><input name="unit" value={itemForm.unit} onChange={handleItemChange} disabled={!isApproved} placeholder="e.g. units / bags" /></label>
              <label className="field">
                <span>Availability Status</span>
                <select name="availability_status" value={itemForm.availability_status} onChange={handleItemChange} disabled={!isApproved}>
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </label>
              <div className="form-actions">
                <button className="btn btn-primary" type="submit" disabled={!isApproved || saving}>{saving ? 'Saving...' : (editingId ? 'Update Item' : 'Add Item')}</button>
                {editingId && <button type="button" className="btn btn-ghost" onClick={resetForm}>Cancel</button>}
              </div>
            </form>
          </div>

          <div className="card info-card">
            <h2 className="card-title">Blood Bank Profile</h2>
            <div className="info-row"><span className="label">Contact Person</span><span className="value">{profile?.contact_person}</span></div>
            <div className="info-row"><span className="label">Phone</span><span className="value">{profile?.phone}</span></div>
            <div className="info-row"><span className="label">Email</span><span className="value">{profile?.email}</span></div>
            <div className="info-row"><span className="label">City</span><span className="value">{profile?.city}</span></div>
            <div className="info-row"><span className="label">Address</span><span className="value">{profile?.address}</span></div>
            <div className="info-row"><span className="label">License/Ref</span><span className="value">{profile?.registration_reference}</span></div>
            <hr className="divider" />
            <p className="muted small">Only your own inventory is visible and manageable here. Reported availability should be updated promptly to avoid confusion during emergencies.</p>
          </div>
        </div>

        <div className="section-block">
          <div className="results-header">
            <h2>Your Inventory</h2>
            <span className="muted">{inventory.length} item{inventory.length !== 1 ? 's' : ''}</span>
          </div>
          <div className="card table-card">
            {inventory.length === 0 ? (
              <div className="empty-state small"><h3>No inventory records yet</h3><p className="muted">Add your first blood inventory item using the form above.</p></div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Blood Group</th>
                      <th>Component</th>
                      <th>Quantity</th>
                      <th>Status</th>
                      <th>Last Updated</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventory.map((item) => (
                      <tr key={item.id}>
                        <td><span className="blood-group">{item.blood_group}</span></td>
                        <td>{item.component}</td>
                        <td>{item.quantity} {item.unit}</td>
                        <td><span className={`badge ${item.availability_status === 'available' ? 'badge-green' : 'badge-gray'}`}>{item.availability_status}</span></td>
                        <td>{formatDate(item.last_updated)}</td>
                        <td className="table-actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => editItem(item)}>Edit</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => markUnavailable(item)}>Mark Unavailable</button>
                          <button className="btn btn-danger btn-sm" onClick={() => deleteItem(item.id)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

