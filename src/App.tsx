import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/layout/Layout';
import { HomePage } from './pages/HomePage';
import { SchemesDirectoryPage } from './pages/SchemesDirectoryPage';
import { StatesPage } from './pages/StatesPage';
import { StateDetailPage } from './pages/StateDetailPage';
import { SchemeDetailPage } from './pages/SchemeDetailPage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HouseholdSetupPage } from './pages/HouseholdSetupPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { ProfilePage } from './pages/ProfilePage';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Layout>
          <Routes>
            {/* Public Platform */}
            <Route path="/" element={<HomePage />} />
            <Route path="/schemes" element={<SchemesDirectoryPage mode="all" />} />
            <Route path="/central" element={<SchemesDirectoryPage mode="central" />} />
            <Route path="/categories/:category" element={<SchemesDirectoryPage mode="category" />} />
            <Route path="/schemes/:id" element={<SchemeDetailPage />} />
            <Route path="/states" element={<StatesPage />} />
            <Route path="/states/:state" element={<StateDetailPage />} />
            <Route path="/about" element={<AboutPage />} />

            {/* Authentication (Email & Password Only) */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Personalized Platform */}
            <Route path="/profile/setup" element={<HouseholdSetupPage />} />
            <Route path="/recommendations" element={<RecommendationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
}
