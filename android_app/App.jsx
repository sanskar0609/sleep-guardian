import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from './context/AuthContext';
import { notificationService } from './services/notificationService';
import { storageService } from './services/storageService';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Alerts } from './pages/Alerts';
import { AlertDetails } from './pages/AlertDetails';
import { Settings } from './pages/Settings';
import { ServerConfiguration } from './pages/ServerConfiguration';
import { EmergencyAlarmOverlay } from './components/EmergencyAlarmOverlay';
import { Loader2 } from 'lucide-react';

const ProtectedLayout = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <BottomNav />
    </div>
  );
};

export default function App() {
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  useEffect(() => {
    // Restore persistent language preference on launch
    storageService.getLanguage().then((savedLang) => {
      if (savedLang && (savedLang === 'mr' || savedLang === 'hi' || savedLang === 'en')) {
        i18n.changeLanguage(savedLang);
      }
    });

    // Initialize native push notifications with navigation handler
    notificationService.initialize((path) => {
      navigate(path);
    });
  }, [navigate, i18n]);

  return (
    <>
      <EmergencyAlarmOverlay />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/server-config" element={<ServerConfiguration />} />

        {/* Authenticated Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedLayout>
              <Dashboard />
            </ProtectedLayout>
          }
        />
        <Route
          path="/alerts"
          element={
            <ProtectedLayout>
              <Alerts />
            </ProtectedLayout>
          }
        />
        <Route
          path="/alerts/:id"
          element={
            <ProtectedLayout>
              <AlertDetails />
            </ProtectedLayout>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedLayout>
              <Settings />
            </ProtectedLayout>
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </>
  );
}
