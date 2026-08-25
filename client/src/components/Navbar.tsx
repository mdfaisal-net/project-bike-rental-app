import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { UserRole } from "../types";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">🚲 Bike Rental</div>
      <div className="navbar-links">
        <NavLink to="/bikes">Search Bikes</NavLink>
        {user && <NavLink to="/bookings/upcoming">Upcoming</NavLink>}
        {user && <NavLink to="/bookings/history">History</NavLink>}
        {user?.role === UserRole.ADMIN && <NavLink to="/admin/bikes">Admin</NavLink>}
        {user?.role === UserRole.ADMIN && <NavLink to="/admin/station">Station</NavLink>}
        <NavLink to="/faq">FAQ</NavLink>
        <NavLink to="/terms">Terms</NavLink>
      </div>
      <div className="navbar-auth">
        {user ? (
          <>
            <span className="navbar-user">Hi, {user.name}</span>
            <button onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </div>
    </nav>
  );
}
