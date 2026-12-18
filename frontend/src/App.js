// src/App.js
import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { isAdminDomain, ADMIN_SITE_URL } from './utils/domain';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateCampaign from './pages/CreateCampaign';
import CampaignCreatives from './pages/CampaignCreatives';
import PublisherDashboard from './pages/PublisherDashboard';
import WebsiteManagement from './pages/WebsiteManagement';
import Analytics from './pages/Analytics';
import Homepage from './pages/Homepage';
import PaymentHistory from './pages/PaymentHistory';
import PayoutRequest from './pages/PayoutRequest';
import AdminDashboard from './pages/AdminDashboard';
import PublisherEarnings from './pages/PublisherEarnings';

const LoadingScreen = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="text-xl">Loading...</div>
  </div>
);

const ClearNonAdminSession = () => {
  const { logout } = useAuth();
  useEffect(() => {
    logout();
  }, [logout]);
  return <LoadingScreen />;
};

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Admin-only Route Component
const AdminRoute = ({ children }) => {
  const { isAuthenticated, loading, isAdmin } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (!isAdmin) {
    return isAdminDomain() ? <ClearNonAdminSession /> : <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Public Route Component (redirect to dashboard if already logged in)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading, isAdmin } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return children;

  if (isAdminDomain()) {
    return <Navigate to="/ad-ops" replace />;
  }
  return <Navigate to={isAdmin ? '/admin/ad-ops' : '/dashboard'} replace />;
};

// Redirect /admin/* on main domain to admin.afriads.co.ke in production
const RedirectToAdminSubdomain = () => {
  const location = useLocation();

  useEffect(() => {
    const cleanPath = location.pathname.replace(/^\/admin/, '') || '/ad-ops';
    const targetPath = cleanPath === '/dashboard' || cleanPath === '/' ? '/ad-ops' : cleanPath;
    window.location.replace(`${ADMIN_SITE_URL}${targetPath}`);
  }, [location.pathname]);

  return <LoadingScreen />;
};

function AppRoutes() {
  const adminDomain = isAdminDomain();

  useEffect(() => {
    if (!adminDomain) return;
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow';
  }, [adminDomain]);

  if (adminDomain) {
    return (
      <Routes>
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />

        <Route
          path="/ad-ops"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
        <Route
          path="/approvals"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
        <Route
          path="/payments"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
        <Route
          path="/users"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
        <Route
          path="/fraud"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />

        {/* Legacy /admin/* paths on the subdomain */}
        <Route path="/admin" element={<Navigate to="/ad-ops" replace />} />
        <Route path="/admin/dashboard" element={<Navigate to="/ad-ops" replace />} />
        <Route path="/admin/ad-ops" element={<Navigate to="/ad-ops" replace />} />
        <Route path="/admin/approvals" element={<Navigate to="/approvals" replace />} />
        <Route path="/admin/payments" element={<Navigate to="/payments" replace />} />
        <Route path="/admin/users" element={<Navigate to="/users" replace />} />
        <Route path="/admin/fraud" element={<Navigate to="/fraud" replace />} />

        <Route path="/" element={<Navigate to="/ad-ops" replace />} />
        <Route path="*" element={<Navigate to="/ad-ops" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      {/* Homepage */}
      <Route path="/" element={<Homepage />} />

      {/* Public Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* Protected Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      {process.env.NODE_ENV === 'production' ? (
        <Route path="/admin/*" element={<RedirectToAdminSubdomain />} />
      ) : (
        <>
          <Route path="/admin/dashboard" element={<Navigate to="/admin/ad-ops" replace />} />
          <Route path="/admin/ad-ops" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/approvals" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/payments" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/users" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/fraud" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        </>
      )}

      <Route path="/publisher/dashboard" element={<ProtectedRoute><PublisherDashboard /></ProtectedRoute>} />
      <Route path="/publisher/websites/:id" element={<ProtectedRoute><WebsiteManagement /></ProtectedRoute>} />
      <Route path="/publisher/earnings" element={<ProtectedRoute><PublisherEarnings /></ProtectedRoute>} />
      <Route path="/campaigns/new" element={<ProtectedRoute><CreateCampaign /></ProtectedRoute>} />
      <Route path="/campaigns/:id/creatives" element={<ProtectedRoute><CampaignCreatives /></ProtectedRoute>} />
      <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
      <Route path="/payments" element={<ProtectedRoute><PaymentHistory /></ProtectedRoute>} />
      <Route path="/payouts" element={<ProtectedRoute><PayoutRequest /></ProtectedRoute>} />

      {/* 404 Route */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
