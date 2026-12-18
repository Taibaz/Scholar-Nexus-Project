









import { useState, useEffect, useRef,useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import sblogo from '../../assets/sblogo.jpeg'
import FacultyDirectory from './FacultyDirectory'
import Notes from './Notes'
import PYQ from './PYQ'
import PYQAnalysis from './PYQAnalysis'
import Attendance from './Attendance'
import Marks from './Marks'
import Syllabus from './Syllabus'
import HallTicket from './HallTicket'
import Scholarships from './Scholarships'
import Events from './Events'
import AIChat from './AIChat'
import StudentProfile from './StudentProfile'
import AboutCollege from './AboutCollege'

// ══ COUNT-UP HOOK ══════════════════════════════
function useCountUp(target, duration = 1500, delay = 0) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (typeof target === 'string') { setCount(target); return }
    const timer = setTimeout(() => {
      let start = 0
      const step = target / (duration / 16)
      const interval = setInterval(() => {
        start += step
        if (start >= target) { setCount(target); clearInterval(interval) }
        else setCount(Math.floor(start))
      }, 16)
      return () => clearInterval(interval)
    }, delay)
    return () => clearTimeout(timer)
  }, [target, duration, delay])
  return count
}

// ══ PARTICLE COMPONENT ════════════════════════
function Particles() {
  const particles = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 4 + 2,
    duration: Math.random() * 4 + 3,
    delay: Math.random() * 3,
    color: ['#4F8EF7','#A855F7','#10B981','#F59E0B'][Math.floor(Math.random()*4)]
  }))
  return (
    <div style={{ position:'absolute', inset:0, overflow:'hidden', borderRadius:20, pointerEvents:'none' }}>
      <style>{`
        @keyframes particleFloat {
          0%   { transform: translateY(0) scale(1); opacity: 0.6; }
          50%  { transform: translateY(-30px) scale(1.2); opacity: 1; }
          100% { transform: translateY(-60px) scale(0.8); opacity: 0; }
        }
      `}</style>
      {particles.map(p => (
        <div key={p.id} style={{
          position:'absolute',
          left: `${p.x}%`, top: `${p.y}%`,
          width: p.size, height: p.size,
          borderRadius: '50%',
          background: p.color,
          boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
          animation: `particleFloat ${p.duration}s ${p.delay}s ease-in-out infinite`,
          opacity: 0.6
        }} />
      ))}
    </div>
  )
}

// ══ NAV CONFIG ════════════════════════════════
const NAV = [
  { section: 'Main' },
  { id: 'home',     icon: '🏠', label: 'Dashboard' },
  { id: 'notes',    icon: '📚', label: 'Notes' },
  { id: 'pyq',      icon: '📋', label: 'PYQ Papers' },
  { id: 'pyq_analysis', icon: '📊', label: 'PYQ Analysis' },
  { id: 'syllabus', icon: '📗', label: 'Syllabus' },
  { id: 'attendance', icon: '🧾', label: 'Attendance' },
  { id: 'marks', icon: '📝', label: 'Marks' },
  { id: 'hall_ticket', icon: '🎫', label: 'Hall Ticket' },
  { id: 'scholarships', icon: '🎓', label: 'Scholarships' },
  { section: 'Explore' },
  { id: 'faculty',  icon: '👨‍🏫', label: 'Faculty' },
  { id: 'events',    icon: '🎉', label: 'Events' },
  { id: 'ai_chat',    icon: '🤖', label: 'AI Chat' },
  { id: 'about',    icon: '🏛️', label: 'About College' },
  { section: 'Account' },
  { id: 'profile',  icon: '👤', label: 'My Profile' },
]

// ══ SIDEBAR ═══════════════════════════════════
function Sidebar({ active, onNav, onLogout, user, open, onClose }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setTimeout(() => setMounted(true), 50) }, [])

  return (
    <>
      <style>{`
        @keyframes sidebarIn {
          from { opacity:0; transform: translateX(-30px); }
          to   { opacity:1; transform: translateX(0); }
        }
        @keyframes navItemIn {
          from { opacity:0; transform: translateX(-16px); }
          to   { opacity:1; transform: translateX(0); }
        }
        @keyframes userPillIn {
          from { opacity:0; transform: scale(0.9); }
          to   { opacity:1; transform: scale(1); }
        }
        .sb-nav-item {
          transition: all 0.25s cubic-bezier(0.34,1.56,0.64,1) !important;
        }
        .sb-nav-item:hover {
          background: rgba(255,255,255,0.08) !important;
          color: rgba(255,255,255,0.95) !important;
          transform: translateX(5px) !important;
          border-color: rgba(255,255,255,0.1) !important;
        }
        .sb-logout:hover {
          background: rgba(244,63,94,0.12) !important;
          color: #f87171 !important;
          transform: translateX(5px) !important;
        }
        .sb-theme-btn:hover {
          background: rgba(255,255,255,0.1) !important;
          border-color: rgba(255,255,255,0.15) !important;
        }
        @media(max-width:768px) {
          .sb-aside {
            transform: ${open ? 'translateX(0)' : 'translateX(-100%)'} !important;
            transition: transform 0.35s cubic-bezier(0.4,0,0.2,1) !important;
          }
          .main-area { margin-left: 0 !important; }
        }
      `}</style>

      {/* Mobile overlay */}
      {open && (
        <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.55)', zIndex:98, backdropFilter:'blur(6px)', animation:'fadeIn 0.2s ease' }} />
      )}

      <aside className="sb-aside" style={{
        width:256, flexShrink:0,
        background:'var(--sidebar-bg)',
        borderRight:'1px solid rgba(255,255,255,0.05)',
        display:'flex', flexDirection:'column',
        position:'fixed', top:0, left:0, bottom:0, zIndex:99,
        animation: mounted ? 'sidebarIn 0.5s cubic-bezier(0.34,1.56,0.64,1) both' : 'none',
        boxShadow:'4px 0 24px rgba(0,0,0,0.2)'
      }}>
        {/* Logo area */}
        <div style={{ padding:'22px 18px', borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16, animation: mounted ? 'navItemIn 0.5s 0.1s ease both' : 'none' }}>
            <img src={sblogo} alt="logo" style={{ width:38, height:38, borderRadius:'50%', border:'2px solid rgba(255,255,255,0.2)', objectFit:'cover' }} />
            <div>
              <div style={{ fontFamily:'Outfit', fontWeight:800, fontSize:13, color:'#fff' }}>Sharanbasva Uni</div>
              <div style={{ fontSize:10, color:'rgba(255,255,255,0.35)', letterSpacing:'0.06em' }}>Student Portal</div>
            </div>
          </div>
          {/* User pill */}
          <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', background:'rgba(255,255,255,0.05)', borderRadius:12, border:'1px solid rgba(255,255,255,0.07)', animation: mounted ? 'userPillIn 0.5s 0.2s cubic-bezier(0.34,1.56,0.64,1) both' : 'none' }}>
            <div style={{ width:36, height:36, borderRadius:'50%', background:'linear-gradient(135deg,#4F8EF7,#A855F7)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Outfit', fontWeight:900, fontSize:14, color:'#fff', flexShrink:0, boxShadow:'0 2px 10px rgba(79,142,247,0.4)' }}>
              {user?.name?.[0]?.toUpperCase() || 'S'}
            </div>
            <div style={{ overflow:'hidden' }}>
              <div style={{ fontWeight:700, fontSize:13, color:'#fff', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user?.name || 'Student'}</div>
              <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)', marginTop:1 }}>Sem {user?.semester} · BCA</div>
            </div>
          </div>
        </div>

        {/* Nav items */}
        <nav style={{ flex:1, padding:'14px 10px', overflowY:'auto' }}>
          {NAV.map((item, i) => item.section ? (
            <div key={i} style={{ fontSize:10, fontWeight:700, color:'rgba(255,255,255,0.22)', letterSpacing:'0.14em', textTransform:'uppercase', padding:'12px 10px 6px', animation: mounted ? `navItemIn 0.4s ${0.15 + i*0.04}s ease both` : 'none' }}>
              {item.section}
            </div>
          ) : (
            <button key={item.id} className="sb-nav-item"
              onClick={() => { onNav(item.id); onClose() }}
              style={{
                display:'flex', alignItems:'center', gap:10,
                width:'100%', padding:'10px 12px',
                background: active === item.id ? 'rgba(79,142,247,0.15)' : 'transparent',
                border: active === item.id ? '1px solid rgba(79,142,247,0.25)' : '1px solid transparent',
                borderRadius:10, cursor:'pointer', textAlign:'left',
                color: active === item.id ? '#4F8EF7' : 'rgba(255,255,255,0.5)',
                fontSize:13, fontWeight: active === item.id ? 700 : 500,
                marginBottom:2,
                animation: mounted ? `navItemIn 0.4s ${0.15 + i*0.04}s ease both` : 'none'
              }}
            >
              <span style={{ fontSize:16, width:20, textAlign:'center' }}>{item.icon}</span>
              {item.label}
              {active === item.id && (
                <div style={{ marginLeft:'auto', width:6, height:6, borderRadius:'50%', background:'#4F8EF7', boxShadow:'0 0 8px #4F8EF7' }} />
              )}
            </button>
          ))}

          <button className="sb-nav-item sb-logout"
            onClick={onLogout}
            style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'10px 12px', background:'transparent', border:'1px solid transparent', borderRadius:10, cursor:'pointer', textAlign:'left', color:'rgba(244,63,94,0.6)', fontSize:13, fontWeight:500, marginTop:8 }}
          >
            <span style={{ fontSize:16, width:20, textAlign:'center' }}>🚪</span>
            Logout
          </button>
        </nav>

        {/* Theme toggle */}
        <div style={{ padding:'12px 14px', borderTop:'1px solid rgba(255,255,255,0.05)' }}>
          <button className="sb-theme-btn"
            onClick={() => {
              const t = document.documentElement.getAttribute('data-theme')
              document.documentElement.setAttribute('data-theme', t === 'dark' ? 'light' : 'dark')
            }}
            style={{ width:'100%', padding:'10px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, color:'rgba(255,255,255,0.6)', fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, transition:'all 0.2s' }}
          >
            🌙 Toggle Theme
          </button>
        </div>
      </aside>
    </>
  )
}

// ══ TOPBAR ════════════════════════════════════
function Topbar({ title, onMenuClick, semester, prevTitle }) {
  const [animKey, setAnimKey] = useState(0)
  useEffect(() => { setAnimKey(k => k + 1) }, [title])

  return (
    <header style={{ background:'var(--topbar-bg)', backdropFilter:'blur(20px)', borderBottom:'1px solid var(--border)', padding:'14px 24px', display:'flex', alignItems:'center', justifyContent:'space-between', position:'sticky', top:0, zIndex:50, boxShadow:'0 2px 12px rgba(0,0,0,0.08)' }}>
      <style>{`
        @keyframes titleSlide {
          from { opacity:0; transform: translateY(-8px); }
          to   { opacity:1; transform: translateY(0); }
        }
      `}</style>
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <button onClick={onMenuClick} className="hamburger-btn"
          style={{ width:38, height:38, borderRadius:10, background:'var(--surface)', border:'1px solid var(--border2)', color:'var(--text2)', cursor:'pointer', fontSize:18, display:'none', alignItems:'center', justifyContent:'center' }}
        >☰</button>
        <style>{`@media(max-width:768px){.hamburger-btn{display:flex!important}}`}</style>
        <h1 key={animKey} style={{ fontFamily:'Outfit', fontSize:20, fontWeight:900, color:'var(--text)', letterSpacing:'-0.02em', animation:'titleSlide 0.3s ease both' }}>
          {title}
        </h1>
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
        <span style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'5px 12px', borderRadius:100, fontSize:12, fontWeight:600, background:'rgba(79,142,247,0.1)', color:'#4F8EF7', border:'1px solid rgba(79,142,247,0.2)' }}>
          Semester {semester}
        </span>
        <span style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'5px 12px', borderRadius:100, fontSize:12, fontWeight:600, background:'rgba(168,85,247,0.1)', color:'#A855F7', border:'1px solid rgba(168,85,247,0.2)' }}>
          🤖 AI Active
        </span>
      </div>
    </header>
  )
}

// ══ STAT CARD with COUNT-UP ═══════════════════
function StatCard({ icon, target, label, grad, delay }) {
  const count = useCountUp(target, 1400, delay)
  const [show, setShow] = useState(false)
  const [hovered, setHovered] = useState(false)
  useEffect(() => { setTimeout(() => setShow(true), delay) }, [])

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background:'var(--surface)', border:'1px solid var(--border)',
        borderRadius:18, padding:'22px', position:'relative', overflow:'hidden',
        opacity: show ? 1 : 0,
        transform: show ? (hovered ? 'translateY(-6px) scale(1.02)' : 'translateY(0)') : 'translateY(24px)',
        transition:'all 0.5s cubic-bezier(0.34,1.56,0.64,1)',
        boxShadow: hovered ? '0 16px 40px rgba(0,0,0,0.18)' : '0 2px 8px rgba(0,0,0,0.06)',
        cursor:'default'
      }}
    >
      <div style={{ position:'absolute', top:0, left:0, right:0, height:3, background:grad, borderRadius:'18px 18px 0 0' }} />
      <div style={{ position:'absolute', top:-20, right:-20, width:80, height:80, borderRadius:'50%', background: hovered ? 'rgba(79,142,247,0.06)' : 'transparent', transition:'all 0.4s' }} />
      <div style={{ fontSize:28, marginBottom:12 }}>{icon}</div>
      <div style={{ fontFamily:'Outfit', fontSize:34, fontWeight:900, color:'var(--text)', lineHeight:1, marginBottom:6,
        background: hovered ? grad : 'none',
        WebkitBackgroundClip: hovered ? 'text' : 'unset',
        WebkitTextFillColor: hovered ? 'transparent' : 'var(--text)',
        transition:'all 0.3s'
      }}>
        {count}{typeof target === 'number' && target > 10 ? '+' : ''}
      </div>
      <div style={{ fontSize:13, color:'var(--text2)' }}>{label}</div>
    </div>
  )
}

// ══ ANNOUNCEMENT CARD ═════════════════════════
function AnnCard({ title, body, by, date, color, delay }) {
  const [show, setShow] = useState(false)
  const [hov, setHov] = useState(false)
  useEffect(() => { setTimeout(() => setShow(true), delay) }, [])
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background:'var(--surface)', border:'1px solid var(--border)',
        borderLeft:`4px solid ${color}`, borderRadius:14,
        padding:'18px 20px', marginBottom:10,
        opacity: show ? 1 : 0,
        transform: show ? (hov ? 'translateX(8px)' : 'translateX(0)') : 'translateX(-24px)',
        transition: show ? 'all 0.4s cubic-bezier(0.34,1.56,0.64,1)' : `opacity 0.5s ${delay}ms ease, transform 0.5s ${delay}ms ease`,
        boxShadow: hov ? `0 4px 20px rgba(0,0,0,0.1), -2px 0 12px ${color}22` : 'none',
        cursor:'default'
      }}
    >
      <div style={{ fontFamily:'Outfit', fontWeight:700, fontSize:15, color:'var(--text)', marginBottom:6 }}>{title}</div>
      <div style={{ fontSize:13, color:'var(--text2)', lineHeight:1.6, marginBottom:10 }}>{body}</div>
      <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:11, color:'var(--text3)' }}>
        <span style={{ padding:'2px 8px', borderRadius:100, background:`${color}18`, color, fontWeight:600 }}>{by}</span>
        <span>·</span><span>{date}</span>
      </div>
    </div>
  )
}

// ══ PAGE TRANSITION WRAPPER ═══════════════════
function PageTransition({ children, tabKey }) {
  const [animKey, setAnimKey] = useState(tabKey)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    setVisible(false)
    const t = setTimeout(() => { setAnimKey(tabKey); setVisible(true) }, 120)
    return () => clearTimeout(t)
  }, [tabKey])

  return (
    <div style={{
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(12px)',
      transition:'all 0.35s cubic-bezier(0.4,0,0.2,1)'
    }}>
      {children}
    </div>
  )
}

// ══ COUNTDOWN TIMER WIDGET ═══════════════════
function CountdownTimer() {
  const targetDate = useMemo(() => {
    // Mock target date set for Internal Exams: 15 days from now
    const d = new Date()
    d.setDate(d.getDate() + 15)
    d.setHours(9, 0, 0, 0)
    return d
  }, [])

  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 })

  useEffect(() => {
    const updateTime = () => {
      const difference = targetDate.getTime() - Date.now()
      if (difference <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 })
        return
      }
      const days = Math.floor(difference / (1000 * 60 * 60 * 24))
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24)
      const minutes = Math.floor((difference / 1000 / 60) % 60)
      const seconds = Math.floor((difference / 1000) % 60)
      setTimeLeft({ days, hours, minutes, seconds })
    }

    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [targetDate])

  return (
    <div style={{
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 16,
      padding: '14px 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      flexWrap: 'wrap',
      marginBottom: 24,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      backdropFilter: 'blur(12px)'
    }}>
      <div>
        <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 14, color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>⏱️</span> Semester Internal Exams (IA-1) Countdown
        </div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>Preparation time remaining for BCA internal assessments.</div>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        {[
          { label: 'Days', val: timeLeft.days },
          { label: 'Hrs', val: timeLeft.hours },
          { label: 'Min', val: timeLeft.minutes },
          { label: 'Sec', val: timeLeft.seconds }
        ].map(t => (
          <div key={t.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 44 }}>
            <div style={{
              fontFamily: 'Outfit',
              fontWeight: 900,
              fontSize: 16,
              color: '#fff',
              background: 'rgba(255,255,255,0.05)',
              border: `1px solid rgba(255,255,255,0.08)`,
              borderRadius: 8,
              width: 38,
              height: 34,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 2px 10px rgba(0,0,0,0.2)`
            }}>
              {String(t.val).padStart(2, '0')}
            </div>
            <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.4)', marginTop: 3, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{t.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ══ HOME TAB ══════════════════════════════════
function HomeTab({ user }) {
  const token = localStorage.getItem('token')
  const semester = Number(user?.semester || 0)
  const [stats, setStats] = useState({ notes: 0, pyq: 0 })
  const [announcements, setAnnouncements] = useState([])
  const [loadingAnn, setLoadingAnn] = useState(true)
  const [lowAttendanceList, setLowAttendanceList] = useState([])
  const [loadingAttendance, setLoadingAttendance] = useState(true)

  useEffect(() => {
    if (!token || !semester) return
    const headers = { Authorization: `Bearer ${token}` }
    
    // Fetch stats & announcements
    ;(async () => {
      try {
        const [notesRes, pyqRes, annRes] = await Promise.all([
          fetch(`/api/notes?semester=${semester}`, { headers }),
          fetch(`/api/pyq?semester=${semester}`, { headers }),
          fetch('/api/announcements', { headers }),
        ])
        const [notes, pyq, ann] = await Promise.all([
          notesRes.json(), pyqRes.json(), annRes.json(),
        ])
        setStats({
          notes: Array.isArray(notes) ? notes.length : 0,
          pyq: Array.isArray(pyq) ? pyq.length : 0,
        })
        setAnnouncements(Array.isArray(ann) ? ann.slice(0, 5) : [])
      } catch {
        setAnnouncements([])
      } finally {
        setLoadingAnn(false)
      }
    })()

    // Fetch attendance to calculate low attendance warnings
    ;(async () => {
      try {
        const res = await fetch('/api/attendance/my', { headers })
        const data = await res.json()
        if (res.ok && Array.isArray(data)) {
          const list = data.map(r => {
            const pct = r.total ? ((r.present + r.late * 0.5) / r.total) * 100 : 0
            return { ...r, pct }
          })
          const below75 = list.filter(r => r.pct < 75)
          setLowAttendanceList(below75)
        }
      } catch (err) {
        console.error('Failed to load attendance warning:', err)
      } finally {
        setLoadingAttendance(false)
      }
    })()
  }, [token, semester])

  const formatDate = (d) => {
    try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) }
    catch { return '' }
  }

  return (
    <div>
      {/* Welcome Banner with Particles */}
      <div style={{ background:'linear-gradient(135deg,#0d1b3e 0%,#1a2e6e 60%,#0d1b3e 100%)', borderRadius:20, padding:'32px', marginBottom:24, border:'1px solid rgba(79,142,247,0.25)', position:'relative', overflow:'hidden', boxShadow:'0 8px 32px rgba(13,27,62,0.4)' }}>
        <Particles />
        {/* Glow orbs */}
        <div style={{ position:'absolute', top:-60, right:-60, width:200, height:200, borderRadius:'50%', background:'radial-gradient(circle, rgba(79,142,247,0.15), transparent)', pointerEvents:'none' }} />
        <div style={{ position:'absolute', bottom:-40, left:40, width:150, height:150, borderRadius:'50%', background:'radial-gradient(circle, rgba(168,85,247,0.1), transparent)', pointerEvents:'none' }} />
        <div style={{ position:'relative', zIndex:1 }}>
          <div style={{ fontSize:13, color:'rgba(255,255,255,0.5)', marginBottom:8, display:'flex', alignItems:'center', gap:8 }}>
            <span style={{ width:8, height:8, borderRadius:'50%', background:'#10B981', display:'inline-block', boxShadow:'0 0 8px #10B981', animation:'pulse 2s infinite' }} />
            Welcome back
          </div>
          <style>{`@keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.4)} }`}</style>
          <div style={{ fontFamily:'Outfit', fontSize:'clamp(22px,4vw,30px)', fontWeight:900, color:'#fff', marginBottom:8, letterSpacing:'-0.02em' }}>
            Hello, {user?.name?.split(' ')[0] || 'Student'}! 👋
          </div>
          <div style={{ fontSize:14, color:'rgba(255,255,255,0.5)', display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
            <span>Semester {user?.semester}</span>
            <span style={{ opacity:0.3 }}>·</span>
            <span>BCA Department</span>
            <span style={{ opacity:0.3 }}>·</span>
            <span>Sharanbasva University</span>
          </div>
        </div>
      </div>

      {/* Countdown Timer Widget */}
      <CountdownTimer />

      {/* Low Attendance Critical Warning Banner */}
      {!loadingAttendance && lowAttendanceList.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(244,63,94,0.1) 0%, rgba(244,63,94,0.03) 100%)',
          border: '1px solid rgba(244,63,94,0.22)',
          borderRadius: 20,
          padding: '20px 24px',
          marginBottom: 28,
          position: 'relative',
          boxShadow: '0 8px 30px rgba(244,63,94,0.06)',
          animation: 'fadeUp 0.5s ease both'
        }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div style={{ fontSize: 24, background: 'rgba(244,63,94,0.12)', padding: '8px 10px', borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>⚠️</div>
            <div style={{ flex: 1, minWidth: 260 }}>
              <div style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 16, color: '#f87171', marginBottom: 6 }}>
                Critical Attendance Alert (Below 75%)
              </div>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', lineHeight: 1.5, marginBottom: 14 }}>
                University regulations mandate at least <b>75% attendance</b> in all courses to remain eligible for Semester examinations and Hall Ticket downloads. You are currently below this requirement in <b>{lowAttendanceList.length} subject{lowAttendanceList.length > 1 ? 's' : ''}</b>.
              </p>
              
              <div style={{ display: 'grid', gap: 10 }}>
                {lowAttendanceList.map(item => {
                  const currentAttended = item.present + item.late * 0.5
                  const needed = Math.ceil(3 * item.total - 4 * currentAttended)
                  return (
                    <div key={item.subject} style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid rgba(255,255,255,0.05)',
                      borderRadius: 12,
                      padding: '10px 14px',
                      flexWrap: 'wrap',
                      gap: 8
                    }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 13, color: '#fff' }}>{item.subject}</div>
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>
                          Conducted: {item.total} · Attended: {item.present} (Present) + {item.late} (Late)
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ fontSize: 12, color: 'rgba(244,63,94,0.85)', fontWeight: 800 }}>
                          Attend next <b>{needed > 0 ? needed : 0}</b> classes consecutively
                        </div>
                        <span style={{
                          padding: '4px 10px',
                          borderRadius: 8,
                          background: 'rgba(244,63,94,0.12)',
                          border: '1px solid rgba(244,63,94,0.25)',
                          color: '#f87171',
                          fontWeight: 900,
                          fontSize: 11
                        }}>
                          {item.pct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stat Cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:14, marginBottom:32 }}>
        <StatCard icon="📚" target={stats.notes} label="Notes Available"   grad="linear-gradient(135deg,#4F8EF7,#A855F7)" delay={100} />
        <StatCard icon="📋" target={stats.pyq} label="PYQ Papers"        grad="linear-gradient(135deg,#10B981,#06B6D4)" delay={200} />
        <StatCard icon="📖" target={semester} label="Your Semester" grad="linear-gradient(135deg,#A855F7,#06B6D4)" delay={300} />
        <StatCard icon="🤖" target="AI" label="Study Assistant"   grad="linear-gradient(135deg,#F59E0B,#F43F5E)" delay={400} />
      </div>

      {/* Announcements */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
        <div>
          <div style={{ fontFamily:'Outfit', fontSize:18, fontWeight:800, color:'var(--text)' }}>Announcements</div>
          <div style={{ fontSize:12, color:'var(--text3)', marginTop:2 }}>Latest from admin & faculty</div>
        </div>
        {announcements.length > 0 && (
          <span style={{ padding:'4px 12px', background:'rgba(79,142,247,0.1)', border:'1px solid rgba(79,142,247,0.2)', borderRadius:100, fontSize:11, color:'var(--blue)', fontWeight:600 }}>
            {announcements.length} active
          </span>
        )}
      </div>
      {loadingAnn ? (
        <div style={{ color:'var(--text3)', fontSize:13, padding:20 }}>Loading announcements…</div>
      ) : announcements.length === 0 ? (
        <div style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:14, padding:24, textAlign:'center', color:'var(--text3)', fontSize:13 }}>
          No announcements yet for your semester.
        </div>
      ) : (
        announcements.map((a, i) => (
          <AnnCard
            key={a._id}
            title={`📢 ${a.title}`}
            body={a.body}
            by={a.posted_by_role === 'faculty' ? 'Faculty' : 'Admin'}
            date={formatDate(a.createdAt)}
            color={['#4F8EF7', '#A855F7', '#10B981', '#F59E0B'][i % 4]}
            delay={500 + i * 120}
          />
        ))
      )}
    </div>
  )
}

// ══ COMING SOON ═══════════════════════════════
function ComingSoon({ icon, title }) {
  const [hov, setHov] = useState(false)
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:320, gap:16 }}>
      <div style={{ fontSize:60, animation:'bounce 2s ease-in-out infinite' }}>{icon}</div>
      <style>{`@keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }`}</style>
      <div style={{ fontFamily:'Outfit', fontSize:22, fontWeight:800, color:'var(--text)' }}>{title}</div>
      <div style={{ fontSize:14, color:'var(--text3)' }}>Building this in the next step!</div>
      <div
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{ padding:'8px 20px', background: hov ? 'rgba(79,142,247,0.2)' : 'rgba(79,142,247,0.1)', border:'1px solid rgba(79,142,247,0.2)', borderRadius:100, fontSize:12, color:'var(--blue)', fontWeight:600, transition:'all 0.3s', transform: hov ? 'scale(1.05)' : 'scale(1)', cursor:'default' }}
      >
        🚧 In Progress
      </div>
    </div>
  )
}

// ══ MAIN EXPORT ═══════════════════════════════
const PAGE_TITLES = { home:'Dashboard', notes:'Notes', pyq:'PYQ Papers', pyq_analysis:'PYQ Analysis', syllabus:'Syllabus', attendance:'Attendance', marks:'Marks', hall_ticket:'Hall Ticket', scholarships:'Scholarships', events:'Events', ai_chat:'AI Chat', faculty:'Faculty Directory', about:'About College', profile:'My Profile' }

export default function StudentDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [active, setActive] = useState('home')
  const [mobOpen, setMobOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/') }

  const renderTab = () => {
    switch(active) {
      case 'home':     return <HomeTab user={user} />
      case 'notes':   return <Notes />
      case 'faculty': return <FacultyDirectory />
      case 'pyq':      return <PYQ />
      case 'pyq_analysis': return <PYQAnalysis />
      case 'syllabus': return <Syllabus />
      case 'attendance': return <Attendance />
      case 'marks': return <Marks />
      case 'hall_ticket': return <HallTicket />
      case 'scholarships': return <Scholarships />
      case 'events': return <Events />
      case 'ai_chat': return <AIChat />
      case 'about':    return <AboutCollege />
      case 'profile':  return <StudentProfile />
      default:         return <HomeTab user={user} />
    }
  }

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'var(--bg)' }}>
      <Sidebar active={active} onNav={setActive} onLogout={handleLogout} user={user} open={mobOpen} onClose={() => setMobOpen(false)} />

      <div className="main-area" style={{ flex:1, marginLeft:256, display:'flex', flexDirection:'column', minHeight:'100vh' }}>
        <Topbar title={PAGE_TITLES[active]} onMenuClick={() => setMobOpen(true)} semester={user?.semester} />
        <main style={{ flex:1, padding:'28px', maxWidth:1100 }}>
          <PageTransition tabKey={active}>
            {renderTab()}
          </PageTransition>
        </main>
      </div>
    </div>
  )
}