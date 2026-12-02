import { useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  Compass,
  Download,
  LogOut,
  Menu,
  Mountain,
  User,
  Wifi,
  WifiOff,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { usePwa } from "../context/PwaContext.jsx";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { isOnline, canInstall, promptInstall } = usePwa();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    await logout();
    closeMenu();
    navigate("/");
  };

  const navClass = ({ isActive }) =>
    isActive ? "nav-link nav-link--active" : "nav-link";

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="navbar__brand" onClick={closeMenu}>
          <Mountain size={24} className="navbar__logo-icon" />
          <span>NomadPack</span>
        </Link>

        <button
          type="button"
          className="navbar__toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>

        <nav className={`navbar__menu ${menuOpen ? "navbar__menu--open" : ""}`}>
          <div className="navbar__links">
            <NavLink to="/" end className={navClass} onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/gear" className={navClass} onClick={closeMenu}>
              Gear Catalog
            </NavLink>
            <NavLink to="/expeditions" className={navClass} onClick={closeMenu}>
              Expeditions
            </NavLink>
            <NavLink to="/dashboard" className={navClass} onClick={closeMenu}>
              Dashboard
            </NavLink>
            <NavLink to="/about" className={navClass} onClick={closeMenu}>
              About
            </NavLink>
          </div>

          <div className="navbar__actions">
            <Link
              to="/offline"
              className={`network-pill ${isOnline ? "network-pill--online" : "network-pill--offline"}`}
              title={
                isOnline
                  ? "Online — click to inspect PWA cache & offline tools"
                  : "Offline mode active — click for cache status"
              }
              onClick={closeMenu}
            >
              {isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
              <span>{isOnline ? "Online" : "Offline"}</span>
            </Link>

            {canInstall && (
              <button
                type="button"
                className="btn btn--sm btn--accent"
                onClick={promptInstall}
              >
                <Download size={14} />
                <span>Install PWA</span>
              </button>
            )}

            {isAuthenticated ? (
              <>
                <NavLink to="/profile" className={navClass} onClick={closeMenu}>
                  <User size={16} />
                  <span>{user?.displayName || user?.email?.split("@")[0] || "Profile"}</span>
                </NavLink>
                <button
                  type="button"
                  className="btn btn--sm btn--ghost"
                  onClick={handleLogout}
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn--sm btn--ghost" onClick={closeMenu}>
                  Login
                </Link>
                <Link to="/signup" className="btn btn--sm btn--primary" onClick={closeMenu}>
                  <Compass size={15} />
                  <span>Sign Up</span>
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
