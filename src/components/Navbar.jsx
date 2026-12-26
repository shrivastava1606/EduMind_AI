import React, { useState, useRef, useEffect } from 'react';
import {
  Brain,
  LayoutDashboard,
  HelpCircle,
  CheckSquare,
  AlertTriangle,
  Calendar,
  BarChart2,
  Menu,
  X,
  ChevronDown,
  Home,
  LogIn,
  UserPlus,
  LogOut,
  Settings
} from './Icons';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/constants';

export default function Navbar({ activePage, navigate, onLogout }) {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = user
    ? [
        { id: 'landing', label: 'Home', icon: Home },
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'doubts', label: 'AI Doubt Solver', icon: HelpCircle },
        { id: 'quiz', label: 'Smart Quiz', icon: CheckSquare },
        { id: 'weakness', label: 'Weakness', icon: AlertTriangle },
        { id: 'planner', label: 'Planner', icon: Calendar },
        { id: 'progress', label: 'Progress', icon: BarChart2 }
      ]
    : [{ id: 'landing', label: 'Home', icon: Home }];

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(10, 15, 29, 0.94)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '0.85rem 1.5rem'
      }}
    >
      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem'
        }}
      >
        {/* Brand Logo */}
        <div
          onClick={() => {
            navigate('landing');
            setMobileMenuOpen(false);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            cursor: 'pointer',
            userSelect: 'none'
          }}
        >
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #6366F1, #8B5CF6, #A855F7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 20px rgba(99, 102, 241, 0.45)'
            }}
          >
            <Brain size={22} color="#FFFFFF" />
          </div>
          <div>
            <div style={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', gap: '0.3rem' }}>
              <span>EduMind</span>
              <span
                style={{
                  background: 'linear-gradient(135deg, #818CF8, #C084FC)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  fontWeight: 900
                }}
              >
                AI
              </span>
            </div>
            <div style={{ fontSize: '0.62rem', color: '#94A3B8', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>
              Personalized Learning
            </div>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }} className="desktop-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.48rem 0.78rem',
                  borderRadius: '10px',
                  fontSize: '0.85rem',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#FFFFFF' : '#94A3B8',
                  background: isActive ? 'rgba(99, 102, 241, 0.18)' : 'transparent',
                  border: isActive ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid transparent',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  transition: 'all 0.2s ease'
                }}
              >
                <Icon size={15} color={isActive ? '#818CF8' : '#94A3B8'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          {user ? (
            <div style={{ position: 'relative' }} ref={dropdownRef}>
              <button
                onClick={() => setMenuOpen((prev) => !prev)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0.35rem 0.7rem',
                  background: 'rgba(30, 41, 59, 0.75)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '12px',
                  color: '#F8FAFC'
                }}
              >
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366F1, #A855F7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    color: '#FFFFFF'
                  }}
                >
                  {getInitials(user.name)}
                </div>
                <div style={{ textAlign: 'left', lineHeight: 1.2 }} className="desktop-nav">
                  <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{user.name}</div>
                  <div style={{ fontSize: '0.68rem', color: '#818CF8' }}>{user.email}</div>
                </div>
                <ChevronDown size={14} color="#94A3B8" />
              </button>

              {menuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: '115%',
                    width: '230px',
                    background: '#0F172A',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '12px',
                    boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
                    padding: '0.5rem',
                    zIndex: 60
                  }}
                >
                  <div style={{ padding: '0.5rem 0.65rem', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: '0.35rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#FFFFFF' }}>{user.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{user.educationLevel}</div>
                  </div>
                  <button
                    onClick={() => {
                      navigate('profile');
                      setMenuOpen(false);
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.55rem',
                      padding: '0.6rem 0.7rem',
                      borderRadius: '8px',
                      color: '#E2E8F0',
                      fontSize: '0.84rem',
                      fontWeight: 500,
                      textAlign: 'left'
                    }}
                  >
                    <Settings size={15} color="#818CF8" />
                    <span>Account Settings</span>
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.55rem',
                      padding: '0.6rem 0.7rem',
                      borderRadius: '8px',
                      color: '#FCA5A5',
                      fontSize: '0.84rem',
                      fontWeight: 500,
                      textAlign: 'left',
                      marginTop: '0.15rem'
                    }}
                  >
                    <LogOut size={15} color="#EF4444" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button onClick={() => navigate('login')} className="btn-secondary btn-sm">
                <LogIn size={14} />
                <span>Sign In</span>
              </button>
              <button onClick={() => navigate('register')} className="btn-primary btn-sm">
                <UserPlus size={14} />
                <span>Get Started</span>
              </button>
            </div>
          )}

          {/* Mobile Menu Button */}
          {user && (
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              style={{
                padding: '0.4rem',
                color: '#F8FAFC',
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '8px',
                display: 'none'
              }}
              className="mobile-menu-btn"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {user && mobileMenuOpen && (
        <div
          style={{
            marginTop: '1rem',
            paddingTop: '0.75rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem'
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  navigate(item.id);
                  setMobileMenuOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.65rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#FFFFFF' : '#94A3B8',
                  background: isActive ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                  textAlign: 'left'
                }}
              >
                <Icon size={18} color={isActive ? '#818CF8' : '#94A3B8'} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => {
              navigate('profile');
              setMobileMenuOpen(false);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.65rem 1rem',
              borderRadius: '8px',
              fontSize: '0.9rem',
              color: '#94A3B8',
              textAlign: 'left'
            }}
          >
            <Settings size={18} />
            <span>Account Settings</span>
          </button>
        </div>
      )}

      <style>{`
        @media (max-width: 1200px) {
          .desktop-nav {
            display: none !important;
          }
          .mobile-menu-btn {
            display: block !important;
          }
        }
      `}</style>
    </header>
  );
}
