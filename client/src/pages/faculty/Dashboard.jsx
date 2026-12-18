import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import sblogo from '../../assets/sblogo.jpeg'
import './faculty.css'
import UploadNotes from './UploadNotes'
import MyUploads from './MyUploads'
import MyProfile from './MyProfile'
import UploadPYQ from './UploadPYQ'
import UploadSyllabus from './UploadSyllabus'
import FacultyAnnouncements from './Announcements'
import MarkAttendance from './MarkAttendance'
import EnterMarks from './EnterMarks'
import ViewStudents from './ViewStudents'
import { apiFetch, authHeaders } from '../../utils/api'

const NAV = [
  { section: 'Overview' },
  { id: 'home', icon: '🏠', label: 'Dashboard' },
  { id: 'my_students', icon: '👨‍🎓', label: 'My Students' },
  { section: 'Teaching' },
  { id: 'upload_notes', icon: '📚', label: 'Upload Notes' },
  { id: 'upload_pyq', icon: '📋', label: 'Upload PYQ' },
  { id: 'upload_syllabus', icon: '📗', label: 'Upload Syllabus' },
  { id: 'my_uploads', icon: '📁', label: 'My Uploads' },
  { section: 'Classroom' },
  { id: 'mark_attendance', icon: '✅', label: 'Attendance' },
  { id: 'enter_marks', icon: '📝', label: 'Marks' },
  { id: 'announcements', icon: '📢', label: 'Announcements' },
  { section: 'Account' },
  { id: 'profile', icon: '👤', label: 'My Profile' },
]

const TITLES = {
  home: 'Dashboard',
  my_students: 'My Students',
  upload_notes: 'Upload Notes',
  upload_pyq: 'Upload PYQ',
  upload_syllabus: 'Upload Syllabus',
  my_uploads: 'My Uploads',
  mark_attendance: 'Attendance',
  enter_marks: 'Marks',
  announcements: 'Announcements',
  profile: 'My Profile',
}

function HomeTab({ user, stats, onNav }) {
  const u = stats?.uploads || {}
  const cards = [
    { icon: '📚', label: 'Notes', value: u.notes ?? 0, nav: 'my_uploads' },
    { icon: '📋', label: 'PYQ', value: u.pyq ?? 0, nav: 'my_uploads' },
    { icon: '📗', label: 'Syllabus', value: u.syllabus ?? 0, nav: 'my_uploads' },
    { icon: '👨‍🎓', label: 'Students', value: stats?.students ?? 0, nav: 'my_students' },
    { icon: '📢', label: 'Announcements', value: stats?.announcements ?? 0, nav: 'announcements' },
  ]

  return (
    <div>
      <div className="fac-card" style={{ marginBottom: 20, background: 'linear-gradient(135deg,#1a0a3e,#1e1040)', border: '1px solid rgba(168,85,247,0.25)' }}>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>Faculty Portal · ScholarNexus</div>
        <div style={{ fontFamily: 'Outfit', fontSize: 26, fontWeight: 900, color: '#fff' }}>
          Welcome, {user?.name?.split(' ')[0] || 'Faculty'} 👋
        </div>
        <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, marginTop: 8, maxWidth: 520 }}>
          Upload materials, mark attendance, enter & publish marks, and notify your semesters.
        </p>
        {!stats?.profile_complete && (
          <button type="button" className="fac-btn fac-btn-primary" style={{ marginTop: 14 }} onClick={() => onNav('profile')}>
            Complete your profile (subjects & semesters) →
          </button>
        )}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
          {[
            { label: 'Mark attendance', id: 'mark_attendance' },
            { label: 'Enter marks', id: 'enter_marks' },
            { label: 'Upload notes', id: 'upload_notes' },
          ].map(b => (
            <button key={b.id} type="button" className="fac-btn fac-btn-ghost" style={{ color: '#c084fc', borderColor: 'rgba(168,85,247,0.3)' }} onClick={() => onNav(b.id)}>
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 14 }}>
        {cards.map(c => (
          <button key={c.label} type="button" className="fac-card" style={{ cursor: 'pointer', textAlign: 'left' }} onClick={() => onNav(c.nav)}>
            <div style={{ fontSize: 26 }}>{c.icon}</div>
            <div style={{ fontFamily: 'Outfit', fontSize: 28, fontWeight: 900, color: 'var(--text)' }}>{c.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>{c.label}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function FacultyDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [active, setActive] = useState('home')
  const [mobOpen, setMobOpen] = useState(false)
  const [stats, setStats] = useState(null)
  const token = user?.token || localStorage.getItem('token')

  const loadStats = useCallback(async () => {
    try {
      const data = await apiFetch('/api/faculty/dashboard-stats', {
        headers: authHeaders(token, false),
      })
      setStats(data)
    } catch { /* ignore */ }
  }, [token])

  useEffect(() => { loadStats() }, [loadStats])

  const renderTab = () => {
    switch (active) {
      case 'home': return <HomeTab user={user} stats={stats} onNav={setActive} />
      case 'my_students': return <ViewStudents />
      case 'upload_notes': return <UploadNotes />
      case 'my_uploads': return <MyUploads />
      case 'upload_pyq': return <UploadPYQ />
      case 'upload_syllabus': return <UploadSyllabus />
      case 'announcements': return <FacultyAnnouncements />
      case 'mark_attendance': return <MarkAttendance />
      case 'enter_marks': return <EnterMarks />
      case 'profile': return <MyProfile />
      default: return <HomeTab user={user} stats={stats} onNav={setActive} />
    }
  }

  return (
    <div className="fac-root" style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>
      {mobOpen && <div role="presentation" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 98 }} onClick={() => setMobOpen(false)} />}
      <aside className={`fac-sidebar ${mobOpen ? 'open' : ''}`}>
        <div style={{ padding: '20px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <img src={sblogo} alt="" style={{ width: 40, height: 40, borderRadius: '50%' }} />
            <div>
              <div style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 14, color: '#fff' }}>ScholarNexus</div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>Faculty Portal</div>
            </div>
          </div>
          <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: 12 }}>
            {user?.name || 'Faculty'}
          </div>
        </div>
        <nav style={{ flex: 1, padding: 10, overflowY: 'auto' }}>
          {NAV.map((item, i) => item.section ? (
            <div key={i} style={{ fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.25)', letterSpacing: '0.12em', textTransform: 'uppercase', padding: '12px 10px 6px' }}>
              {item.section}
            </div>
          ) : (
            <button key={item.id} type="button" className={`fac-nav-btn ${active === item.id ? 'active' : ''}`} onClick={() => { setActive(item.id); setMobOpen(false) }}>
              <span>{item.icon}</span> {item.label}
            </button>
          ))}
          <button type="button" className="fac-nav-btn" style={{ marginTop: 8, color: 'rgba(244,63,94,0.75)' }} onClick={() => { logout(); navigate('/') }}>
            🚪 Logout
          </button>
        </nav>
      </aside>

      <div className="fac-main">
        <header style={{ position: 'sticky', top: 0, zIndex: 50, padding: '14px 22px', borderBottom: '1px solid var(--border)', background: 'var(--topbar-bg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="fac-btn fac-btn-ghost" style={{ display: 'none' }} onClick={() => setMobOpen(true)} id="fac-mob-menu">☰</button>
            <h1 style={{ fontFamily: 'Outfit', fontSize: 20, fontWeight: 900, color: 'var(--text)', margin: 0 }}>{TITLES[active]}</h1>
          </div>
          <span className="chip chip-violet">👨‍🏫 Faculty</span>
        </header>
        <main style={{ padding: 24, maxWidth: 1100, flex: 1 }}>{renderTab()}</main>
      </div>
      <style>{`@media(max-width:768px){#fac-mob-menu{display:inline-flex!important}}`}</style>
    </div>
  )
}
