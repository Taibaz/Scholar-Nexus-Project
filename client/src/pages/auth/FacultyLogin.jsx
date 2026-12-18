import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import sblogo from '../../assets/sblogo.jpeg'

export default function FacultyLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)

  const handleSubmit = async () => {
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, role: 'faculty' })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)
      login(data)
      navigate('/faculty/dashboard')
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Cannot reach server. Is the backend running on port 5000?' : err.message)
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: 'linear-gradient(135deg, #0a1628, #0d1b3e)', borderBottom: '3px solid rgba(168,85,247,0.4)', padding: '16px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img src={sblogo} alt="logo" style={{ width: 48, height: 48, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)' }} />
          <div>
            <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 16, color: '#fff' }}>Sharanbasva University</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>Faculty Portal</div>
          </div>
        </div>
        <button onClick={() => navigate('/')} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}>← Back</button>
      </header>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24, padding: '44px 40px', width: '100%', maxWidth: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', animation: 'cardIn 0.5s ease both' }}>
          <style>{`@keyframes cardIn { from{opacity:0;transform:scale(0.95) translateY(20px)} to{opacity:1;transform:scale(1) translateY(0)} }`}</style>

          <div style={{ width: 64, height: 64, borderRadius: 18, background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, marginBottom: 20 }}>👨‍🏫</div>

          <h2 style={{ fontFamily: 'Outfit', fontSize: 28, fontWeight: 900, color: 'var(--text)', marginBottom: 6 }}>Faculty Login</h2>
          <p style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 28 }}>Sign in with your Faculty Code or Email</p>

          {error && <div style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#f87171', marginBottom: 16 }}>❌ {error}</div>}

          <div style={{ marginBottom: 14 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 7 }}>Faculty Code or Email</label>
            <input className="input" type="text" placeholder="FAC001 or faculty@sbu.edu" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 7 }}>Password</label>
            <div style={{ position: 'relative' }}>
              <input className="input" type={showPwd ? 'text' : 'password'} placeholder="Your password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} onKeyPress={e => e.key === 'Enter' && handleSubmit()} style={{ paddingRight: 44 }} />
              <span onClick={() => setShowPwd(!showPwd)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', fontSize: 16, color: 'var(--text3)' }}>{showPwd ? '🙈' : '👁️'}</span>
            </div>
          </div>

          <button onClick={handleSubmit} disabled={loading} style={{ width: '100%', padding: 14, background: 'linear-gradient(135deg, #A855F7, #06B6D4)', color: '#fff', border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 700, fontFamily: 'Outfit', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Logging in...' : 'Login to Dashboard →'}
          </button>
        </div>
      </div>

      <footer style={{ background: 'linear-gradient(135deg, #0a1628, #0d1b3e)', borderTop: '3px solid rgba(168,85,247,0.4)', padding: '14px', textAlign: 'center', fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
        Made with ❤️ by <span style={{ color: '#fff', fontWeight: 700 }}>Taibaz Khanam</span>
      </footer>
    </div>
  )
}