



import { useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import sblogo from '../assets/sblogo.jpeg'

export default function Landing() {
  const navigate = useNavigate()
  const [theme, setTheme] = useState('dark')
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    setTimeout(() => setVisible(true), 100)
  }, [])

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark')

  const roles = [
    {
      emoji: '🛡️',
      title: 'Admin',
      desc: 'Manage faculty, uploads, updates & data',
      path: '/admin/login',
      color: '#F59E0B',
      grad: 'linear-gradient(135deg, #F59E0B, #F43F5E)'
    },
    {
      emoji: '👨‍🏫',
      title: 'Faculty',
      desc: 'Upload notes, view students, update subjects',
      path: '/faculty/login',
      color: '#A855F7',
      grad: 'linear-gradient(135deg, #A855F7, #06B6D4)'
    },
    {
      emoji: '👨‍🎓',
      title: 'Student',
      desc: 'Access notes, syllabus, announcements',
      path: '/student/login',
      color: '#4F8EF7',
      grad: 'linear-gradient(135deg, #4F8EF7, #A855F7)'
    },
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>

      {/* Animated BG Orbs */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
        <div style={{ position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: 'rgba(79,142,247,0.07)', filter: 'blur(80px)', top: -100, left: -100, animation: 'orbFloat 8s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'rgba(168,85,247,0.06)', filter: 'blur(80px)', top: '30%', right: -80, animation: 'orbFloat 8s ease-in-out infinite', animationDelay: '-3s' }} />
        <div style={{ position: 'absolute', width: 350, height: 350, borderRadius: '50%', background: 'rgba(16,185,129,0.05)', filter: 'blur(80px)', bottom: -50, left: '30%', animation: 'orbFloat 8s ease-in-out infinite', animationDelay: '-6s' }} />
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes orbFloat {
          0%,100% { transform: translate(0,0) scale(1); }
          33% { transform: translate(30px,-20px) scale(1.05); }
          66% { transform: translate(-20px,30px) scale(0.95); }
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-30px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(30px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(40px) scale(0.95); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes logoPulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(79,142,247,0.3); }
          50%      { box-shadow: 0 0 0 12px rgba(79,142,247,0); }
        }
        @keyframes blink {
          0%,100% { opacity: 1; }
          50%      { opacity: 0.3; }
        }
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .role-card {
          transition: all 0.4s cubic-bezier(0.34,1.56,0.64,1);
          cursor: pointer;
        }
        .role-card:hover {
          transform: translateY(-12px) scale(1.03) !important;
        }
        .theme-toggle:hover { transform: rotate(20deg) scale(1.1); }
        .theme-toggle { transition: all 0.3s ease; }
      `}</style>

      {/* ── HEADER ── */}
      <header style={{
        position: 'relative', zIndex: 10,
        background: theme === 'dark'
          ? 'linear-gradient(135deg, #0a1628 0%, #0d1b3e 50%, #0a1628 100%)'
          : 'linear-gradient(135deg, #1a3a8f 0%, #1e4bb8 50%, #1a3a8f 100%)',
        borderBottom: '3px solid rgba(79,142,247,0.4)',
        padding: '0 40px',
        animation: 'slideDown 0.6s ease both',
        boxShadow: '0 4px 32px rgba(0,0,0,0.3)'
      }}>
        {/* Top strip */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '14px 0',
          borderBottom: '1px solid rgba(255,255,255,0.08)'
        }}>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em' }}>
            SHARANBASVA UNIVERSITY · KALABURAGI
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10B981', display: 'inline-block', animation: 'blink 2s infinite' }} />
              Portal Active
            </div>
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="theme-toggle"
              style={{
                width: 36, height: 36, borderRadius: '50%',
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#fff', fontSize: 16, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
          </div>
        </div>

        {/* Main header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 20, padding: '20px 0'
        }}>
          {/* Logo */}
          <div style={{ animation: 'logoPulse 3s ease-in-out infinite' }}>
            <img
              src={sblogo}
              alt="Sharanbasva University"
              style={{
                width: 80, height: 80, borderRadius: '50%',
                border: '3px solid rgba(255,255,255,0.3)',
                objectFit: 'cover',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
              }}
            />
          </div>
          {/* Title */}
          <div>
            <h1 style={{
              fontFamily: 'Outfit', fontWeight: 900,
              fontSize: 'clamp(22px, 4vw, 36px)',
              color: '#fff', letterSpacing: '-0.02em',
              background: 'linear-gradient(135deg, #fff 0%, #94C5FF 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              marginBottom: 4
            }}>
              ScholarNexus
            </h1>
            <div style={{
              fontSize: 13, color: 'rgba(255,255,255,0.5)',
              letterSpacing: '0.12em', textTransform: 'uppercase'
            }}>
              Sharanbasva University · BCA Department Portal
            </div>
          </div>
        </div>
      </header>

      {/* ── MAIN CONTENT ── */}
      <main style={{
        flex: 1, position: 'relative', zIndex: 1,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '60px 24px'
      }}>

        {/* Title */}
        <div style={{
          textAlign: 'center', marginBottom: 50,
          animation: visible ? 'fadeUp 0.7s 0.2s ease both' : 'none',
          opacity: visible ? 1 : 0
        }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(79,142,247,0.1)',
            border: '1px solid rgba(79,142,247,0.25)',
            borderRadius: 100, padding: '6px 18px',
            fontSize: 12, fontWeight: 600, color: 'var(--blue)',
            letterSpacing: '0.06em', marginBottom: 20
          }}>
            ✨ AI-Powered · Version 2.0
          </div>
          <h2 style={{
            fontFamily: 'Outfit', fontSize: 'clamp(28px, 5vw, 52px)',
            fontWeight: 900, color: 'var(--text)',
            letterSpacing: '-0.03em', marginBottom: 12
          }}>
            Select Your{' '}
            <span style={{
              background: 'linear-gradient(135deg, #4F8EF7, #A855F7)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
            }}>Login Panel</span>
          </h2>
          <p style={{ fontSize: 16, color: 'var(--text2)', maxWidth: 440, margin: '0 auto', lineHeight: 1.7 }}>
            One portal for everything — notes, resources, announcements and AI-powered learning.
          </p>
        </div>

        {/* Role Cards */}
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
          {roles.map((role, i) => (
            <div
              key={role.title}
              className="role-card"
              onClick={() => navigate(role.path)}
              style={{
                width: 240,
                background: 'var(--surface)',
                border: `1px solid var(--border)`,
                borderRadius: 24,
                padding: '36px 28px',
                textAlign: 'center',
                position: 'relative', overflow: 'hidden',
                animation: visible ? `cardIn 0.6s ${0.3 + i * 0.1}s ease both` : 'none',
                opacity: visible ? 1 : 0,
                boxShadow: '0 4px 24px rgba(0,0,0,0.1)'
              }}
            >
              {/* Top color bar */}
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: 4,
                background: role.grad
              }} />

              {/* Icon */}
              <div style={{
                width: 70, height: 70, borderRadius: 20,
                background: role.color + '15',
                border: `1px solid ${role.color}30`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 30, margin: '0 auto 20px',
                transition: 'all 0.3s ease'
              }}>
                {role.emoji}
              </div>

              <div style={{
                fontFamily: 'Outfit', fontSize: 22, fontWeight: 800,
                color: 'var(--text)', marginBottom: 10
              }}>
                {role.title}
              </div>

              <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, marginBottom: 24 }}>
                {role.desc}
              </div>

              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '10px 20px',
                background: role.grad,
                borderRadius: 100,
                fontSize: 13, fontWeight: 700, color: '#fff',
                boxShadow: `0 4px 16px ${role.color}40`
              }}>
                Login →
              </div>
            </div>
          ))}
        </div>

        {/* Stats */}
        <div style={{
          display: 'flex', gap: 32, marginTop: 60, flexWrap: 'wrap', justifyContent: 'center',
          animation: visible ? 'fadeUp 0.7s 0.6s ease both' : 'none',
          opacity: visible ? 1 : 0
        }}>
          {[['142+', 'Students'], ['18', 'Faculty'], ['86+', 'Notes'], ['6', 'Semesters'], ['🤖', 'AI Active']].map(([n, l]) => (
            <div key={l} style={{ textAlign: 'center' }}>
              <div style={{
                fontFamily: 'Outfit', fontSize: 28, fontWeight: 900,
                background: 'linear-gradient(135deg, #4F8EF7, #A855F7)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
              }}>{n}</div>
              <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>
      </main>

      {/* ── FOOTER ── */}
      <footer style={{
        position: 'relative', zIndex: 10,
        background: theme === 'dark'
          ? 'linear-gradient(135deg, #0a1628, #0d1b3e)'
          : 'linear-gradient(135deg, #1a3a8f, #1e4bb8)',
        borderTop: '3px solid rgba(79,142,247,0.4)',
        padding: '16px 40px',
        textAlign: 'center',
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14
      }}>
        Made with ❤️ by <span style={{ color: '#fff', fontWeight: 700 }}>Taibaz Khanam</span>
        <span style={{ margin: '0 12px', opacity: 0.3 }}>|</span>
        <span style={{ color: 'rgba(255,255,255,0.4)' }}>Sharanbasva University © 2025</span>
      </footer>

    </div>
  )
}