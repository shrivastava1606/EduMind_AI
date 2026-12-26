import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import DoubtSolver from './pages/DoubtSolver';
import SmartQuiz from './pages/SmartQuiz';
import WeaknessAnalysis from './pages/WeaknessAnalysis';
import StudyPlanner from './pages/StudyPlanner';
import MyProgress from './pages/MyProgress';
import ProfilePage from './pages/ProfilePage';

const PROTECTED_PAGES = new Set(['dashboard', 'doubts', 'quiz', 'weakness', 'planner', 'progress', 'profile']);

function AppShell() {
  const { user, authLoading, logout } = useAuth();
  const [activePage, setActivePage] = useState('landing');
  const [authMode, setAuthMode] = useState('login');
  const [pendingPage, setPendingPage] = useState(null);
  const [pageContext, setPageContext] = useState(null); // pass subject/topic shortcuts between pages

  const navigate = useCallback(
    (page, context = null) => {
      setPageContext(context);
      if (page === 'login' || page === 'register') {
        setAuthMode(page);
        setActivePage(page);
        return;
      }
      if (PROTECTED_PAGES.has(page) && !user) {
        setPendingPage(page);
        setAuthMode('login');
        setActivePage('login');
        return;
      }
      setActivePage(page);
    },
    [user]
  );

  // If session expires while viewing a protected page, redirect to login
  useEffect(() => {
    if (!authLoading && !user && PROTECTED_PAGES.has(activePage)) {
      setPendingPage(activePage);
      setAuthMode('login');
      setActivePage('login');
    }
  }, [authLoading, user, activePage]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage]);

  const handleAuthSuccess = () => {
    const destination = pendingPage || 'dashboard';
    setPendingPage(null);
    setActivePage(destination);
  };

  const handleLogout = async () => {
    await logout();
    setPendingPage(null);
    setPageContext(null);
    setActivePage('landing');
  };

  if (authLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          background: '#0A0F1D'
        }}
      >
        <div className="spinner" />
        <span style={{ color: '#94A3B8', fontSize: '0.9rem' }}>Loading EduMind AI...</span>
      </div>
    );
  }

  const renderActivePage = () => {
    if (activePage === 'login' || activePage === 'register') {
      return (
        <AuthPage
          mode={authMode}
          setMode={(m) => {
            setAuthMode(m);
            setActivePage(m);
          }}
          onSuccess={handleAuthSuccess}
        />
      );
    }

    switch (activePage) {
      case 'dashboard':
        return <Dashboard navigate={navigate} />;
      case 'doubts':
        return <DoubtSolver navigate={navigate} initialContext={pageContext} />;
      case 'quiz':
        return <SmartQuiz navigate={navigate} initialContext={pageContext} />;
      case 'weakness':
        return <WeaknessAnalysis navigate={navigate} />;
      case 'planner':
        return <StudyPlanner navigate={navigate} />;
      case 'progress':
        return <MyProgress navigate={navigate} />;
      case 'profile':
        return <ProfilePage onLogout={handleLogout} />;
      case 'landing':
      default:
        return <LandingPage navigate={navigate} />;
    }
  };

  const isFullWidth = activePage === 'landing' || activePage === 'login' || activePage === 'register';

  return (
    <div className="app-container">
      <Navbar activePage={activePage} navigate={navigate} onLogout={handleLogout} />
      <main className="main-content">
        {isFullWidth ? renderActivePage() : <div className="app-page-wrapper">{renderActivePage()}</div>}
      </main>
      <Footer navigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
