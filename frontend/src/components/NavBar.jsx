import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Client-side navigation via <Link> — no full page reloads.
export default function NavBar() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <span className="brand">🩺 MediSlot</span>
      <div className="nav-links">
        {tokenLinks(user, role)}
        {user && (
          <>
            <span className="nav-user">
              {user.name} ({role})
            </span>
            <button className="btn btn-ghost" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

function tokenLinks(user, role) {
  if (!user) return null;
  const links = [
    <Link key="book" to="/book">Book Appointment</Link>,
    <Link key="my" to="/my-appointments">My Appointments</Link>,
  ];
  if (role === 'doctor') links.push(<Link key="doc" to="/doctor">Doctor Panel</Link>);
  return links;
}
