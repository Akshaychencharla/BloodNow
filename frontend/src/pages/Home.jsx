import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">Real-Time Blood Availability Finder</p>
            <h1>Find blood when every minute matters.</h1>
            <p className="hero-lead">
              BloodNow helps patients and families quickly locate reported blood availability at nearby blood banks
              and connect with registered donors who have chosen to be contacted.
            </p>
            <div className="hero-actions">
              <Link to="/search-blood" className="btn btn-primary btn-lg">Search Blood</Link>
              <Link to="/search-donors" className="btn btn-outline btn-lg">Find a Donor</Link>
            </div>
            <div className="hero-note">
              <strong>Important:</strong> Availability shown is reported information. Always call the blood bank or donor to confirm before traveling.
            </div>
          </div>
          <div className="hero-card">
            <h3>How BloodNow helps</h3>
            <ul className="check-list">
              <li>Search blood by group, component, and city</li>
              <li>See reported quantity and last-updated time</li>
              <li>Contact blood banks directly</li>
              <li>Find active donors who opted in to be contacted</li>
              <li>Blood banks manage their own inventory</li>
            </ul>
            <div className="hero-stats">
              <div className="stat"><span className="stat-num">4</span><span className="stat-label">Roles</span></div>
              <div className="stat"><span className="stat-num">8</span><span className="stat-label">Blood Groups</span></div>
              <div className="stat"><span className="stat-num">24/7</span><span className="stat-label">Access</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Get Started</p>
            <h2>Choose the right portal</h2>
            <p className="muted">Public search requires no account. Donors and blood banks can register to manage their information.</p>
          </div>
          <div className="cards-grid three">
            <div className="card feature-card">
              <div className="feature-icon red">P</div>
              <h3>Patients & Public</h3>
              <p>Search for blood availability and active donors without creating an account.</p>
              <Link to="/search-blood" className="link-arrow">Search blood availability</Link>
            </div>
            <div className="card feature-card">
              <div className="feature-icon neutral">D</div>
              <h3>Donors</h3>
              <p>Register, manage your profile, and set your status to Active or Inactive when you are available to be contacted.</p>
              <Link to="/donor/register" className="link-arrow">Register as donor</Link>
            </div>
            <div className="card feature-card">
              <div className="feature-icon dark">B</div>
              <h3>Blood Banks</h3>
              <p>Register your blood bank, get approved by admin, and keep your blood inventory updated for the public.</p>
              <Link to="/blood-bank/register" className="link-arrow">Register blood bank</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container two-col">
          <div>
            <p className="eyebrow">Safety & Trust</p>
            <h2>Built for clarity, not false promises</h2>
            <p className="muted">BloodNow is an availability-discovery platform. It does not replace medical judgment or blood bank verification.</p>
            <ul className="plain-list">
              <li><strong>Reported availability:</strong> Stock is reported by blood banks and may change quickly.</li>
              <li><strong>Call before traveling:</strong> Always confirm availability, eligibility, and requirements by phone.</li>
              <li><strong>Consent-first donors:</strong> Donor contact details are shown only when donors explicitly opt in.</li>
              <li><strong>No medical advice:</strong> Screening, crossmatching, and transfusion decisions are handled by qualified professionals.</li>
            </ul>
          </div>
          <div className="card notice-card">
            <h3>Emergency reminder</h3>
            <p>If this is a medical emergency, contact local emergency services or the nearest hospital immediately.</p>
            <p className="muted small">Use BloodNow as a supporting tool to locate reported availability faster.</p>
            <Link to="/contact" className="btn btn-outline">Contact & Help</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
