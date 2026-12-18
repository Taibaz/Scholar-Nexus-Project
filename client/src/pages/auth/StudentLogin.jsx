
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import sblogo from '../../assets/sblogo.jpeg'

export default function StudentLogin() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => { setTimeout(() => setVisible(true), 80) }, [])

  const handleSubmit = async () => {
    if (!form.email || !form.password) return setError('Please fill all fields')
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, role: 'student' })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)
      login(data)
      navigate('/student/dashboard')
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Cannot reach server. Is the backend running on port 5000?' : err.message)
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>

      <style>{`
        @keyframes cardIn {
          from { opacity:0; transform:scale(0.93) translateY(24px); }
          to   { opacity:1; transform:scale(1) translateY(0); }
        }
        @keyframes orbFloat {
          0%,100% { transform:translate(0,0) scale(1); }
          50% { transform:translate(20px,-20px) scale(1.05); }
        }
        .login-btn { transition: all 0.3s cubic-bezier(0.34,1.56,0.64,1) !important; }
        .login-btn:hover:not(:disabled) { transform: translateY(-3px) !important; box-shadow: 0 12px 32px rgba(79,142,247,0.45) !important; }
        .login-btn:active:not(:disabled) { transform: translateY(0) !important; }
        .input:focus { background: rgba(79,142,247,0.06) !important; }
        .back-btn { transition: all 0.2s ease; }
        .back-btn:hover { background: rgba(255,255,255,0.2) !important; }
      `}</style>

      {/* Orbs */}
      <div style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:0 }}>
        <div style={{ position:'absolute', width:400, height:400, borderRadius:'50%', background:'rgba(79,142,247,0.08)', filter:'blur(70px)', top:-100, right:-80, animation:'orbFloat 7s ease-in-out infinite' }} />
        <div style={{ position:'absolute', width:300, height:300, borderRadius:'50%', background:'rgba(168,85,247,0.06)', filter:'blur(70px)', bottom:-60, left:-60, animation:'orbFloat 9s ease-in-out infinite', animationDelay:'-4s' }} />
      </div>

      {/* Header */}
      <header style={{ position:'relative', zIndex:10, background:'linear-gradient(135deg,#0a1628,#0d1b3e)', borderBottom:'3px solid rgba(79,142,247,0.35)', padding:'14px 28px', display:'flex', alignItems:'center', justifyContent:'space-between', boxShadow:'0 4px 24px rgba(0,0,0,0.3)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <img src={sblogo} alt="logo" style={{ width:44, height:44, borderRadius:'50%', border:'2px solid rgba(255,255,255,0.25)', objectFit:'cover' }} />
          <div>
            <div style={{ fontFamily:'Outfit', fontWeight:800, fontSize:15, color:'#fff' }}>Sharanbasva University</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.45)', letterSpacing:'0.06em' }}>BCA Department Portal</div>
          </div>
        </div>
        <button className="back-btn" onClick={() => navigate('/')} style={{ background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.15)', color:'rgba(255,255,255,0.8)', padding:'8px 16px', borderRadius:10, cursor:'pointer', fontSize:13, display:'flex', alignItems:'center', gap:6 }}>
          ← Back
        </button>
      </header>

      {/* Card */}
      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'28px 16px', position:'relative', zIndex:1 }}>
        <div style={{
          background:'var(--surface)', border:'1px solid var(--border2)',
          borderRadius:28, padding:'44px 40px',
          width:'100%', maxWidth:420,
          boxShadow:'0 24px 80px rgba(0,0,0,0.25)',
          animation: visible ? 'cardIn 0.55s cubic-bezier(0.34,1.56,0.64,1) both' : 'none'
        }}>

          {/* Gradient bar */}
          <div style={{ height:4, borderRadius:4, background:'linear-gradient(135deg,#4F8EF7,#A855F7)', marginBottom:32 }} />

          {/* Icon + Title */}
          <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:28 }}>
            <div style={{ width:58, height:58, borderRadius:18, background:'rgba(79,142,247,0.1)', border:'1px solid rgba(79,142,247,0.25)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:26, flexShrink:0 }}>
              👨‍🎓
            </div>
            <div>
              <h2 style={{ fontFamily:'Outfit', fontSize:26, fontWeight:900, color:'var(--text)', letterSpacing:'-0.02em', marginBottom:4 }}>
                Student Login
              </h2>
              <p style={{ fontSize:13, color:'var(--text2)' }}>Sign in to access your dashboard</p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{ background:'rgba(244,63,94,0.08)', border:'1px solid rgba(244,63,94,0.25)', borderRadius:12, padding:'11px 14px', fontSize:13, color:'#f87171', marginBottom:18, display:'flex', alignItems:'center', gap:8 }}>
              ❌ {error}
            </div>
          )}

          {/* Email Field */}
          <div style={{ marginBottom:16 }}>
            <label style={{ display:'block', fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:8 }}>
              USN or Email
            </label>
            <input
              className="input"
              type="text"
              placeholder="22BCA001 or you@sbu.edu"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              onKeyPress={e => e.key === 'Enter' && handleSubmit()}
            />
          </div>

          {/* Password Field */}
          <div style={{ marginBottom:28 }}>
            <label style={{ display:'block', fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:8 }}>
              Password
            </label>
            <div style={{ position:'relative' }}>
              <input
                className="input"
                type={showPwd ? 'text' : 'password'}
                placeholder="Your password"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                onKeyPress={e => e.key === 'Enter' && handleSubmit()}
                style={{ paddingRight:48 }}
              />
              <button
                onClick={() => setShowPwd(s => !s)}
                style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', fontSize:18, color:'var(--text3)', padding:0, lineHeight:1 }}
              >
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            className="login-btn"
            onClick={handleSubmit}
            disabled={loading}
            style={{
              width:'100%', padding:'15px', marginBottom:16,
              background: loading ? 'var(--surface2)' : 'linear-gradient(135deg,#4F8EF7,#A855F7)',
              color: loading ? 'var(--text3)' : '#fff',
              border:'none', borderRadius:14,
              fontSize:16, fontWeight:700, fontFamily:'Outfit',
              cursor: loading ? 'not-allowed' : 'pointer',
              display:'flex', alignItems:'center', justifyContent:'center', gap:8,
              boxShadow: loading ? 'none' : '0 4px 20px rgba(79,142,247,0.3)'
            }}
          >
            {loading ? (
              <>
                <span style={{ width:16, height:16, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', display:'inline-block', animation:'spin 0.7s linear infinite' }} />
                Logging in...
              </>
            ) : 'Login to Dashboard →'}
          </button>
          <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>

          <div style={{ textAlign:'center', fontSize:13, color:'var(--text3)' }}>
            New student?{' '}
            <span onClick={() => navigate('/student/register')} style={{ color:'var(--blue)', fontWeight:700, cursor:'pointer', textDecoration:'underline', textDecorationColor:'transparent', transition:'all 0.2s' }}>
              Register here
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer style={{ position:'relative', zIndex:10, background:'linear-gradient(135deg,#0a1628,#0d1b3e)', borderTop:'3px solid rgba(79,142,247,0.35)', padding:'14px', textAlign:'center', fontSize:13, color:'rgba(255,255,255,0.45)' }}>
        Made with ❤️ by <span style={{ color:'#fff', fontWeight:700 }}>Taibaz Khanam</span>
      </footer>
    </div>
  )
}