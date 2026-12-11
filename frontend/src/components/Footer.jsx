export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <div className="footer-brand">BloodNow</div>
          <p className="footer-text">Real-time blood availability discovery for emergencies. Information shown is reported by donors and blood banks and must be confirmed directly.</p>
        </div>
        <div className="footer-cols">
          <div>
            <h4>Explore</h4>
            <a href="/search-blood">Find Blood</a>
            <a href="/search-donors">Find Donors</a>
            <a href="/about">About</a>
          </div>
          <div>
            <h4>Portals</h4>
            <a href="/donor/register">Donor Registration</a>
            <a href="/blood-bank/register">Blood Bank Registration</a>
          </div>
          <div>
            <h4>Safety Note</h4>
            <p className="footer-text small">BloodNow does not provide medical advice or guarantee availability. Always confirm with the blood bank or donor before traveling.</p>
          </div>
        </div>
      </div>
      <div className="footer-bottom">© {new Date().getFullYear()} BloodNow. For availability discovery only.</div>
    </footer>
  );
}
