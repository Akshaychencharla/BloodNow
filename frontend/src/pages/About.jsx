export default function About() {
  return (
    <div className="page">
      <div className="container narrow">
        <div className="page-header">
          <p className="eyebrow">About BloodNow</p>
          <h1>Built to make blood availability easier to find</h1>
          <p className="muted">BloodNow is a real-time blood availability discovery platform designed for emergencies and urgent care coordination.</p>
        </div>
        <div className="card content-card">
          <h2>Our purpose</h2>
          <p>During emergencies, families often lose critical time calling multiple blood banks to locate the right blood group and component. BloodNow brings reported availability information into one searchable place so people can act faster.</p>
          <h2>What BloodNow does</h2>
          <ul className="plain-list">
            <li>Lets the public search reported blood inventory by blood group, component, and city.</li>
            <li>Shows blood bank contact details and last-updated timestamps.</li>
            <li>Allows blood banks to manage their own inventory records.</li>
            <li>Allows donors to manage availability and choose whether to be contacted publicly.</li>
            <li>Provides admins with oversight for approvals and platform management.</li>
          </ul>
          <h2>Important limitations</h2>
          <ul className="plain-list">
            <li>BloodNow shows <strong>reported availability</strong>, not verified live stock.</li>
            <li>It does not guarantee blood availability or donor eligibility.</li>
            <li>It does not provide medical advice or transfusion decisions.</li>
            <li>Blood banks and hospitals are responsible for screening, testing, crossmatching, and issuing blood.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
