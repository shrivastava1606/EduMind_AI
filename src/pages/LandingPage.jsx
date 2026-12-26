import React, { useState } from 'react';
import {
  Brain,
  ArrowRight,
  CheckCircle,
  HelpCircle,
  CheckSquare,
  AlertTriangle,
  Calendar,
  BarChart2,
  ShieldCheck,
  Target,
  Trophy,
  LogIn
} from '../components/Icons';
import { useAuth } from '../context/AuthContext';

export default function LandingPage({ navigate }) {
  const { user } = useAuth();
  const [selectedAudience, setSelectedAudience] = useState('senior');

  const audienceDetails = {
    junior: {
      title: 'Classes 9 & 10 (Secondary)',
      description: 'Build strong foundational concepts for Board Exams and Olympiads with structured AI tutoring and chapter tracking.',
      highlights: ['Step-by-step Science & Math explanations', 'Custom chapter progress targets', 'Topic-level practice quizzes']
    },
    senior: {
      title: 'Classes 11 & 12 (Higher Secondary)',
      description: 'Prepare for Board examinations and competitive entrances (JEE, NEET, CUET) with real diagnostic quizzes and study planning.',
      highlights: ['Physics, Chemistry, Math & CS tutoring', 'Automatic weakness detection from quizzes', 'Personalized daily AI study plans']
    },
    college: {
      title: 'College & University (Undergraduate)',
      description: 'Stay ahead in engineering, computer science, and undergraduate coursework with focused revision sessions and live Q&A.',
      highlights: ['Algorithm, calculus & theory explanations', 'Timed self-assessments on any topic', 'Weekly study-hour tracking & goals']
    }
  };

  const features = [
    {
      icon: HelpCircle,
      color: '#6366F1',
      title: '24/7 AI Doubt Solver',
      desc: 'Ask any conceptual question, derivation, or numerical problem. Receive structured step-by-step answers saved to your history.',
      badge: 'Live Gemini AI',
      page: 'doubts'
    },
    {
      icon: CheckSquare,
      color: '#8B5CF6',
      title: 'AI Smart Quizzes',
      desc: 'Generate fresh multiple-choice quizzes on any subject and topic at your chosen difficulty, graded server-side with full review.',
      badge: 'Adaptive',
      page: 'quiz'
    },
    {
      icon: AlertTriangle,
      color: '#EC4899',
      title: 'Weakness Diagnostics',
      desc: 'Topics where your quiz accuracy drops below 75% are automatically flagged with recovery drills until you master them.',
      badge: 'Auto-Tracked',
      page: 'weakness'
    },
    {
      icon: Calendar,
      color: '#06B6D4',
      title: 'Personal Study Planner',
      desc: 'Manage daily tasks, generate an AI study plan from your weak areas, and log focused study sessions with a built-in timer.',
      badge: 'Persistent',
      page: 'planner'
    },
    {
      icon: BarChart2,
      color: '#10B981',
      title: 'Real Progress Analytics',
      desc: 'Track real weekly study hours, quiz accuracy, chapter completion against targets, and achievement badges earned through work.',
      badge: 'Data-Driven',
      page: 'progress'
    },
    {
      icon: Target,
      color: '#F59E0B',
      title: 'Custom Subjects & Goals',
      desc: 'Add your exact subjects, syllabus chapter counts, target percentages, and weekly study-hour goals in Account Settings.',
      badge: 'Customizable',
      page: 'profile'
    }
  ];

  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          top: '-150px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '800px',
          height: '600px',
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.22) 0%, rgba(139, 92, 246, 0.08) 40%, transparent 70%)',
          filter: 'blur(60px)',
          pointerEvents: 'none',
          zIndex: 0
        }}
      />

      {/* Hero Section */}
      <section
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '4.5rem 1.5rem 3rem',
          textAlign: 'center',
          position: 'relative',
          zIndex: 1
        }}
      >
        <div style={{ marginBottom: '1.25rem' }}>
          <span className="badge badge-emerald">
            <ShieldCheck size={13} />
            <span>Powered by Google Gemini AI</span>
          </span>
        </div>

        <h1
          style={{
            fontSize: 'clamp(2.5rem, 5.5vw, 4.25rem)',
            fontWeight: 800,
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
            marginBottom: '1.25rem'
          }}
        >
          Learn Smarter. <br />
          <span className="gradient-text-purple">Grow Faster.</span>
        </h1>

        <p
          style={{
            fontSize: 'clamp(1rem, 1.8vw, 1.2rem)',
            color: '#94A3B8',
            maxWidth: '740px',
            margin: '0 auto 2.5rem',
            lineHeight: 1.65
          }}
        >
          EduMind AI is a personal learning workspace for school and college students. Create your private account to solve doubts with AI, take real graded quizzes, track weak topics, and plan daily study sessions.
        </p>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            marginBottom: '3.5rem'
          }}
        >
          {user ? (
            <button
              onClick={() => navigate('dashboard')}
              className="btn-primary"
              style={{ padding: '0.9rem 2rem', fontSize: '1.05rem' }}
            >
              <span>Open My Dashboard</span>
              <ArrowRight size={18} />
            </button>
          ) : (
            <>
              <button
                onClick={() => navigate('register')}
                className="btn-primary"
                style={{ padding: '0.9rem 2rem', fontSize: '1.05rem' }}
              >
                <span>Create Free Account</span>
                <ArrowRight size={18} />
              </button>
              <button
                onClick={() => navigate('login')}
                className="btn-secondary"
                style={{ padding: '0.9rem 1.8rem', fontSize: '1.05rem' }}
              >
                <LogIn size={17} />
                <span>Sign In</span>
              </button>
            </>
          )}
        </div>

        {/* Core Capabilities Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '1.25rem',
            maxWidth: '1000px',
            margin: '0 auto'
          }}
        >
          {[
            { label: 'Private Accounts', detail: 'Salted scrypt passwords & HTTP-only sessions', icon: ShieldCheck, color: '#10B981' },
            { label: 'Real AI Tutoring', detail: 'Live Google Gemini explanations on demand', icon: Brain, color: '#6366F1' },
            { label: 'Auto Diagnostics', detail: 'Weak areas generated from real quiz scores', icon: Target, color: '#EC4899' },
            { label: 'Saved Progress', detail: 'All tasks, quizzes & hours persist server-side', icon: BarChart2, color: '#06B6D4' }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="glass-panel" style={{ padding: '1.35rem', textAlign: 'left' }}>
                <div style={{ display: 'inline-flex', padding: '0.5rem', borderRadius: '10px', background: `${item.color}1F`, marginBottom: '0.65rem' }}>
                  <Icon size={20} color={item.color} />
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.2rem' }}>{item.label}</div>
                <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>{item.detail}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Academic Stage Selector */}
      <section style={{ maxWidth: '1100px', margin: '3.5rem auto', padding: '0 1.5rem', textAlign: 'center' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <span className="badge badge-purple" style={{ marginBottom: '0.5rem' }}>Tailored Curriculums</span>
          <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Built for Every Academic Stage</h2>
          <p style={{ color: '#94A3B8' }}>Choose your level to see how EduMind AI adapts explanations and quizzes:</p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            padding: '0.35rem',
            gap: '0.35rem',
            marginBottom: '2rem',
            flexWrap: 'wrap',
            justifyContent: 'center'
          }}
        >
          {[
            { id: 'junior', label: 'Classes 9 & 10' },
            { id: 'senior', label: 'Classes 11 & 12' },
            { id: 'college', label: 'College & University' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedAudience(tab.id)}
              style={{
                padding: '0.6rem 1.25rem',
                borderRadius: '8px',
                fontSize: '0.9rem',
                fontWeight: 600,
                background: selectedAudience === tab.id ? 'var(--primary-gradient)' : 'transparent',
                color: selectedAudience === tab.id ? '#FFFFFF' : '#94A3B8'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          className="glass-panel"
          style={{
            padding: '2rem',
            textAlign: 'left',
            maxWidth: '820px',
            margin: '0 auto',
            border: '1px solid rgba(99, 102, 241, 0.3)'
          }}
        >
          <h3 style={{ fontSize: '1.35rem', color: '#FFFFFF', marginBottom: '0.5rem' }}>
            {audienceDetails[selectedAudience].title}
          </h3>
          <p style={{ fontSize: '0.98rem', color: '#94A3B8', marginBottom: '1.25rem' }}>
            {audienceDetails[selectedAudience].description}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {audienceDetails[selectedAudience].highlights.map((h, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#E2E8F0', fontSize: '0.9rem' }}>
                <CheckCircle size={17} color="#10B981" />
                <span>{h}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section style={{ maxWidth: '1280px', margin: '4rem auto', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <span className="badge badge-blue" style={{ marginBottom: '0.5rem' }}>Workspace Modules</span>
          <h2 style={{ fontSize: '2.25rem', marginBottom: '0.75rem' }}>All-in-One Learning Suite</h2>
          <p style={{ color: '#94A3B8', maxWidth: '600px', margin: '0 auto' }}>
            Every metric, chart, and recommendation updates directly from your real study activity.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '1.5rem' }}>
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className="glass-card-interactive"
                style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', cursor: 'pointer' }}
                onClick={() => navigate(feat.page)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '12px',
                      background: `${feat.color}20`,
                      border: `1px solid ${feat.color}40`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Icon size={22} color={feat.color} />
                  </div>
                  <span className="badge badge-purple" style={{ fontSize: '0.68rem' }}>{feat.badge}</span>
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '0.55rem', color: '#FFFFFF' }}>{feat.title}</h3>
                <p style={{ fontSize: '0.9rem', color: '#94A3B8', flex: 1, marginBottom: '1.25rem' }}>{feat.desc}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 600, color: feat.color }}>
                  <span>{user ? 'Open Module' : 'Sign In to Open'}</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section style={{ maxWidth: '1280px', margin: '4.5rem auto', padding: '0 1.5rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <span className="badge badge-emerald" style={{ marginBottom: '0.5rem' }}>Workflow</span>
          <h2 style={{ fontSize: '2.2rem', marginBottom: '0.75rem' }}>How EduMind AI Works</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.75rem' }}>
          {[
            {
              step: '01',
              title: 'Create Account & Subjects',
              desc: 'Register with your email and password, choose your academic level, and add the subjects and chapters you are studying.',
              icon: Target,
              color: '#6366F1'
            },
            {
              step: '02',
              title: 'Learn, Quiz & Track Hours',
              desc: 'Ask the AI Doubt Solver any question, take fresh Gemini-generated quizzes, and manage daily study tasks with session logging.',
              icon: Brain,
              color: '#8B5CF6'
            },
            {
              step: '03',
              title: 'Close Knowledge Gaps',
              desc: 'Low-scoring quiz topics automatically appear in Weakness Analysis so you can drill and resolve them until mastered.',
              icon: Trophy,
              color: '#10B981'
            }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="glass-panel" style={{ padding: '2rem', position: 'relative' }}>
                <div style={{ fontSize: '3.25rem', fontWeight: 900, color: 'rgba(255,255,255,0.05)', position: 'absolute', top: '1rem', right: '1.5rem', lineHeight: 1 }}>
                  {item.step}
                </div>
                <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: `${item.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
                  <Icon size={22} color={item.color} />
                </div>
                <h3 style={{ fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '0.65rem' }}>{item.title}</h3>
                <p style={{ fontSize: '0.9rem', color: '#94A3B8', lineHeight: 1.6 }}>{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section
        style={{
          maxWidth: '1000px',
          margin: '4rem auto 5rem',
          padding: '3rem 2rem',
          textAlign: 'center',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(139, 92, 246, 0.15) 100%)',
          border: '1px solid rgba(139, 92, 246, 0.3)',
          borderRadius: '24px'
        }}
      >
        <h2 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.35rem)', marginBottom: '1rem', color: '#FFFFFF' }}>
          Ready to Start Your Real Study Workspace?
        </h2>
        <p style={{ color: '#C7D2FE', maxWidth: '580px', margin: '0 auto 2rem', fontSize: '1rem' }}>
          Sign in with your account or register in under a minute. Zero fake data — everything belongs to you.
        </p>
        <button
          onClick={() => navigate(user ? 'dashboard' : 'register')}
          className="btn-primary"
          style={{ padding: '0.9rem 2.4rem', fontSize: '1.05rem' }}
        >
          <span>{user ? 'Go to Dashboard' : 'Get Started Now'}</span>
          <ArrowRight size={18} />
        </button>
      </section>
    </div>
  );
}
