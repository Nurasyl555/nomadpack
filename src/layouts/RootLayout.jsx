import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { Link, Outlet } from "react-router-dom";
import { WifiOff } from "lucide-react";
import Navbar from "../components/Navbar.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { usePwa } from "../context/PwaContext.jsx";
import { fetchExpeditions } from "../store/expeditionsSlice.js";

export default function RootLayout() {
  const { userId } = useAuth();
  const { isOnline } = usePwa();
  const dispatch = useDispatch();

  useEffect(() => {
    const promise = dispatch(fetchExpeditions({ userId }));
    return () => {
      promise.abort();
    };
  }, [dispatch, userId]);

  return (
    <div className="layout">
      <Navbar />

      {!isOnline && (
        <div className="offline-banner" role="alert">
          <WifiOff size={16} />
          <span>
            You are currently offline. Cached catalog and local expeditions remain available.
          </span>
          <Link to="/offline" className="offline-banner__link">
            Offline Status
          </Link>
        </div>
      )}

      <main className="layout__main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer__inner">
          <span>NomadPack — Outdoor Gear &amp; Expedition Loadout Planner</span>
          <div className="footer__links">
            <Link to="/gear">Catalog</Link>
            <Link to="/expeditions">Expeditions</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/about">About</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
