import React from 'react';
import { Brain, ShieldCheck } from './Icons';

export default function Footer({ navigate }) {
  return (
    <footer
      style={{
        background: '#070B14',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '3rem 1.5rem 2rem',
        marginTop: 'auto',
        color: '#94A3B8'
      }}
    >
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '2.5rem',
          marginBottom: '2.5rem'
        }}
      >
        <div>
          <div
            onClick={() => navigate('landing')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', marginBottom: '1rem' }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Brain size={20} color="#FFFFFF" />
            </div>
            <span style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FFFFFF' }}>
              EduMind <span style={{ color: '#818CF8' }}>AI</span>
            </span>
          </div>
          <p style={{ fontSize: '0.85rem', lineHeight: 1.6, color: '#64748B' }}>
            AI-powered personalized learning platform for school students and university scholars with real progress tracking, adaptive quizzes, and 24/7 academic tutoring.
          </p>
        </div>

        <div>
          <h4 style={{ fontSize: '0.9rem', color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
            Core Modules
          </h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
            <li><button onClick={() => navigate('dashboard')} style={{ color: '#94A3B8', textAlign: 'left' }}>Student Dashboard</button></li>
            <li><button onClick={() => navigate('doubts')} style={{ color: '#94A3B8', textAlign: 'left' }}>AI Doubt Solver</button></li>
            <li><button onClick={() => navigate('quiz')} style={{ color: '#94A3B8', textAlign: 'left' }}>Smart Adaptive Quiz</button></li>
            <li><button onClick={() => navigate('weakness')} style={{ color: '#94A3B8', textAlign: 'left' }}>Weakness Diagnostics</button></li>
          </ul>
        </div>

        <div>
          <h4 style={{ fontSize: '0.9rem', color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
            Productivity
          </h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
            <li><button onClick={() => navigate('planner')} style={{ color: '#94A3B8', textAlign: 'left' }}>Study Planner</button></li>
            <li><button onClick={() => navigate('progress')} style={{ color: '#94A3B8', textAlign: 'left' }}>Progress Analytics</button></li>
            <li><button onClick={() => navigate('profile')} style={{ color: '#94A3B8', textAlign: 'left' }}>Account Settings</button></li>
          </ul>
        </div>

        <div>
          <h4 style={{ fontSize: '0.9rem', color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1rem' }}>
            Supported Levels
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem', color: '#64748B' }}>
            <div>• Secondary School (Classes 9–10)</div>
            <div>• Higher Secondary (Classes 11–12)</div>
            <div>• Competitive Exams (JEE / NEET / CUET)</div>
            <div>• College & University Degrees</div>
          </div>
        </div>
      </div>

      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          paddingTop: '1.5rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.05)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          fontSize: '0.8rem'
        }}
      >
        <div>© {new Date().getFullYear()} <strong>EduMind AI</strong>. All rights reserved.</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#10B981' }}>
          <ShieldCheck size={14} />
          <span>Authenticated Workspace • Powered by Google Gemini</span>
        </div>
      </div>
    </footer>
  );
}
