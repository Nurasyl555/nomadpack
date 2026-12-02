import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import StatusView from "./components/StatusView.jsx";
import RootLayout from "./layouts/RootLayout.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import GearDetailPage from "./pages/GearDetailPage.jsx";
import GearListPage from "./pages/GearListPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";

const ExpeditionsPage = lazy(() => import("./pages/ExpeditionsPage.jsx"));
const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx"));
const OfflinePage = lazy(() => import("./pages/OfflinePage.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Suspense
        fallback={
          <div className="layout__main">
            <StatusView type="loading" title="Loading trail module..." />
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<RootLayout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="signup" element={<SignupPage />} />
            <Route path="gear" element={<GearListPage />} />
            <Route path="gear/:id" element={<GearDetailPage />} />
            <Route path="expeditions" element={<ExpeditionsPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="offline" element={<OfflinePage />} />
            <Route
              path="profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
