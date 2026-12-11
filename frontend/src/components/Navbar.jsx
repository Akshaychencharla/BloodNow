import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Navbar() {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">B</span>
          <span className="brand-name">BloodNow</span>
        </Link>
        <nav className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/search-blood">Find Blood</NavLink>
          <NavLink to="/search-donors">Find Donors</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact</NavLink>
        </nav>
        <div className="nav-actions">
          {!auth && (
            <>
              <Link className="btn btn-ghost" to="/donor/login">Donor Login</Link>
              <Link className="btn btn-primary" to="/blood-bank/login">Blood Bank</Link>
            </>
          )}
          {auth && auth.role === 'donor' && (
            <>
              <Link className="btn btn-ghost" to="/donor/dashboard">Dashboard</Link>
              <button className="btn btn-primary" onClick={handleLogout}>Logout</button>
            </>
          )}
          {auth && auth.role === 'blood_bank' && (
            <>
              <Link className="btn btn-ghost" to="/blood-bank/dashboard">Dashboard</Link>
              <button className="btn btn-primary" onClick={handleLogout}>Logout</button>
            </>
          )}
          {auth && auth.role === 'admin' && (
            <>
              <Link className="btn btn-ghost" to="/admin/dashboard">Admin</Link>
              <button className="btn btn-primary" onClick={handleLogout}>Logout</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
