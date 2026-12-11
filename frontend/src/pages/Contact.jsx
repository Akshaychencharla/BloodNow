export default function Contact() {
  return (
    <div className="page">
      <div className="container narrow">
        <div className="page-header">
          <p className="eyebrow">Contact</p>
          <h1>Contact & Help</h1>
          <p className="muted">Need help using BloodNow? Use the details below. For medical emergencies, contact your local emergency services immediately.</p>
        </div>
        <div className="grid-2">
          <div className="card content-card">
            <h2>Support</h2>
            <p><strong>Email:</strong> support@bloodnow.local</p>
            <p><strong>Phone:</strong> +91-00000-00000</p>
            <p><strong>Hours:</strong> Mon–Sat, 9:00 AM – 6:00 PM (demo)</p>
            <hr className="divider" />
            <h3>For blood banks</h3>
            <p className="muted">Register your blood bank and wait for admin approval before publishing inventory. Keep stock updated to help patients.</p>
            <h3>For donors</h3>
            <p className="muted">Set your status to Active only when you can be contacted. You can switch to Inactive anytime.</p>
          </div>
          <div className="card content-card">
            <h2>Emergency notice</h2>
            <p>BloodNow is an availability-discovery tool. It cannot dispatch blood or confirm medical suitability.</p>
            <ul className="plain-list">
              <li>Call the blood bank before traveling.</li>
              <li>Confirm blood group, component, quantity, and requirements.</li>
              <li>Carry required prescriptions/documents as requested by the blood bank or hospital.</li>
              <li>In life-threatening situations, contact emergency services first.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
