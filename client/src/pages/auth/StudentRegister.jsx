import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import sblogo from '../../assets/sblogo.jpeg'

// Password strength checker
const checkPassword = (pwd, usn) => {
  const rules = [
    { id: 'len',     label: 'At least 8 characters',            pass: pwd.length >= 8 },
    { id: 'upper',   label: 'At least 1 uppercase letter',      pass: /[A-Z]/.test(pwd) },
    { id: 'lower',   label: 'At least 1 lowercase letter',      pass: /[a-z]/.test(pwd) },
    { id: 'num',     label: 'At least 1 number',                pass: /[0-9]/.test(pwd) },
    { id: 'special', label: 'At least 1 special char (@#$!%)',  pass: /[@#$!%^&*]/.test(pwd) },
    { id: 'usn',     label: 'Cannot contain your USN',          pass: !usn || !pwd.toUpperCase().includes(usn.toUpperCase()) },
  ]
  const passed = rules.filter(r => r.pass).length
  const strength = passed <= 2 ? 'Weak' : passed <= 4 ? 'Medium' : passed === 5 ? 'Strong' : 'Very Strong'
  const color    = passed <= 2 ? '#F43F5E' : passed <= 4 ? '#F59E0B' : '#10B981'
  return { rules, passed, strength, color }
}

export default function StudentRegister() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    full_name: '', email: '', usn: '',
    phone: '', semester: '', password: '', confirm: ''
  })
  const [usnStatus,  setUsnStatus]  = useState(null)   // {valid, message, suggestedSemester}
  const [usnLoading, setUsnLoading] = useState(false)
  const [showPwd,    setShowPwd]    = useState(false)
  const [error,      setError]      = useState('')
  const [success,    setSuccess]    = useState('')
  const [loading,    setLoading]    = useState(false)

  const update = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  // Live USN validation with debounce
  useEffect(() => {
    if (form.usn.length < 8) { setUsnStatus(null); return }
    const timer = setTimeout(async () => {
      setUsnLoading(true)
      try {
        const res  = await fetch('/api/auth/validate-usn', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usn: form.usn })
        })
        const data = await res.json()
        setUsnStatus(data)
        if (data.valid && data.suggestedSemester && !form.semester) {
          setForm(f => ({ ...f, semester: String(data.suggestedSemester) }))
        }
      } catch { setUsnStatus(null) }
      setUsnLoading(false)
    }, 600)
    return () => clearTimeout(timer)
  }, [form.usn])

  const pwdCheck = checkPassword(form.password, form.usn)

  const handleSubmit = async () => {
    if (!form.full_name || !form.email || !form.usn || !form.semester || !form.password || !form.confirm)
      return setError('Please fill all required fields')
    if (!usnStatus?.valid)
      return setError('Please enter a valid USN first')
    if (form.password !== form.confirm)
      return setError('Passwords do not match')
    if (pwdCheck.passed < 5)
      return setError('Password does not meet all requirements')

    setLoading(true); setError('')
    try {
      const res  = await fetch('/api/auth/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name, email: form.email,
          usn: form.usn, phone: form.phone,
          semester: Number(form.semester), password: form.password
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)
      setSuccess(data.message)
    } catch (err) { setError(err.message) }
    setLoading(false)
  }

  const inp = { width:'100%', padding:'11px 14px', background:'var(--input-bg)', border:'1.5px solid var(--border)', borderRadius:10, color:'var(--text)', fontSize:13, outline:'none', fontFamily:'Plus Jakarta Sans', boxSizing:'border-box', transition:'border-color 0.2s' }
  const lbl = { display:'block', fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:7 }

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', display:'flex', flexDirection:'column' }}>
      <style>{`
        @keyframes cardIn { from{opacity:0;transform:scale(0.95) translateY(20px)} to{opacity:1;transform:scale(1) translateY(0)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        .reg-input:focus { border-color: #4F8EF7 !important; box-shadow: 0 0 0 4px rgba(79,142,247,0.1) !important; }
        @media(max-width:520px){ .reg-grid{grid-template-columns:1fr!important} .reg-card{padding:24px 16px!important} }
      `}</style>

      {/* Header */}
      <header style={{ background:'linear-gradient(135deg,#0a1628,#0d1b3e)', borderBottom:'3px solid rgba(79,142,247,0.4)', padding:'14px 24px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <img src={sblogo} alt="logo" style={{ width:44, height:44, borderRadius:'50%', border:'2px solid rgba(255,255,255,0.3)', objectFit:'cover' }} />
          <div>
            <div style={{ fontFamily:'Outfit', fontWeight:800, fontSize:15, color:'#fff' }}>Sharanbasva University</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.5)' }}>Student Registration</div>
          </div>
        </div>
        <button onClick={() => navigate('/student/login')} style={{ background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.15)', color:'rgba(255,255,255,0.8)', padding:'8px 14px', borderRadius:8, cursor:'pointer', fontSize:13 }}>← Back</button>
      </header>

      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'28px 16px' }}>
        <div className="reg-card" style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:24, padding:'36px', width:'100%', maxWidth:520, boxShadow:'0 20px 60px rgba(0,0,0,0.2)', animation:'cardIn 0.5s ease both' }}>

          <div style={{ height:4, borderRadius:4, background:'linear-gradient(135deg,#4F8EF7,#A855F7)', marginBottom:24 }} />

          <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:24 }}>
            <div style={{ width:52, height:52, borderRadius:16, background:'rgba(79,142,247,0.1)', border:'1px solid rgba(79,142,247,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24 }}>👨‍🎓</div>
            <div>
              <h2 style={{ fontFamily:'Outfit', fontSize:22, fontWeight:900, color:'var(--text)', marginBottom:2 }}>Student Registration</h2>
              <p style={{ fontSize:13, color:'var(--text2)' }}>Account requires admin approval after signup</p>
            </div>
          </div>

          {/* Success state */}
          {success ? (
            <div style={{ textAlign:'center', padding:'20px 0' }}>
              <div style={{ fontSize:48, marginBottom:16 }}>⏳</div>
              <div style={{ fontFamily:'Outfit', fontSize:20, fontWeight:800, color:'var(--text)', marginBottom:10 }}>Registration Submitted!</div>
              <div style={{ background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.25)', borderRadius:12, padding:'14px', fontSize:13, color:'#F59E0B', lineHeight:1.6, marginBottom:20 }}>
                {success}
              </div>
              <button onClick={() => navigate('/student/login')} style={{ padding:'12px 24px', background:'linear-gradient(135deg,#4F8EF7,#A855F7)', color:'#fff', border:'none', borderRadius:10, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'Outfit' }}>
                Go to Login
              </button>
            </div>
          ) : (
            <>
              {error && <div style={{ background:'rgba(244,63,94,0.08)', border:'1px solid rgba(244,63,94,0.25)', borderRadius:10, padding:'10px 14px', fontSize:13, color:'#f87171', marginBottom:16 }}>❌ {error}</div>}

              <div className="reg-grid" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 16px' }}>

                {/* Full Name */}
                <div style={{ gridColumn:'1/-1', marginBottom:14 }}>
                  <label style={lbl}>Full Name *</label>
                  <input className="reg-input" style={inp} type="text" placeholder="Your full name" value={form.full_name} onChange={update('full_name')} />
                </div>

                {/* USN — with live validation */}
                <div style={{ gridColumn:'1/-1', marginBottom:14 }}>
                  <label style={lbl}>USN * <span style={{ color:'var(--text3)', fontWeight:400, textTransform:'none', letterSpacing:0 }}>(e.g. SG23BCA160)</span></label>
                  <div style={{ position:'relative' }}>
                    <input className="reg-input" style={{ ...inp, paddingRight:40, borderColor: usnStatus ? (usnStatus.valid ? '#10B981' : '#F43F5E') : 'var(--border)' }}
                      type="text" placeholder="SG23BCA160"
                      value={form.usn}
                      onChange={e => { update('usn')(e); setUsnStatus(null) }}
                    />
                    <span style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', fontSize:16 }}>
                      {usnLoading ? <span style={{ width:14, height:14, border:'2px solid var(--border)', borderTopColor:'var(--blue)', borderRadius:'50%', display:'inline-block', animation:'spin 0.7s linear infinite' }} /> : usnStatus ? (usnStatus.valid ? '✅' : '❌') : ''}
                    </span>
                  </div>
                  {usnStatus && (
                    <div style={{ fontSize:12, marginTop:6, color: usnStatus.valid ? '#10B981' : '#f87171', display:'flex', alignItems:'center', gap:4 }}>
                      {usnStatus.valid ? `✓ ${usnStatus.message} — Semester ${usnStatus.suggestedSemester} suggested` : `✗ ${usnStatus.message}`}
                    </div>
                  )}
                </div>

                {/* Semester */}
                <div style={{ marginBottom:14 }}>
                  <label style={lbl}>Semester *</label>
                  <select className="reg-input" style={{ ...inp, cursor:'pointer' }} value={form.semester} onChange={update('semester')}>
                    <option value="">Select</option>
                    {[1,2,3,4,5,6].map(s => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </div>

                {/* Phone */}
                <div style={{ marginBottom:14 }}>
                  <label style={lbl}>Phone</label>
                  <input className="reg-input" style={inp} type="text" placeholder="10-digit number" value={form.phone} onChange={update('phone')} />
                </div>

                {/* Email */}
                <div style={{ gridColumn:'1/-1', marginBottom:14 }}>
                  <label style={lbl}>Email *</label>
                  <input className="reg-input" style={inp} type="email" placeholder="you@email.com" value={form.email} onChange={update('email')} />
                </div>

                {/* Password */}
                <div style={{ gridColumn:'1/-1', marginBottom:8 }}>
                  <label style={lbl}>Password *</label>
                  <div style={{ position:'relative' }}>
                    <input className="reg-input" style={{ ...inp, paddingRight:44 }} type={showPwd?'text':'password'} placeholder="Create strong password" value={form.password} onChange={update('password')} />
                    <button onClick={() => setShowPwd(s => !s)} style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', fontSize:16, color:'var(--text3)' }}>
                      {showPwd ? '🙈' : '👁️'}
                    </button>
                  </div>

                  {/* Password strength */}
                  {form.password && (
                    <div style={{ marginTop:10 }}>
                      {/* Strength bar */}
                      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                        <div style={{ flex:1, height:4, borderRadius:4, background:'var(--border)', overflow:'hidden' }}>
                          <div style={{ height:'100%', width:`${(pwdCheck.passed/6)*100}%`, background:pwdCheck.color, borderRadius:4, transition:'all 0.3s' }} />
                        </div>
                        <span style={{ fontSize:11, fontWeight:700, color:pwdCheck.color }}>{pwdCheck.strength}</span>
                      </div>
                      {/* Rules list */}
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:4 }}>
                        {pwdCheck.rules.map(rule => (
                          <div key={rule.id} style={{ display:'flex', alignItems:'center', gap:5, fontSize:11, color: rule.pass ? '#10B981' : 'var(--text3)' }}>
                            <span>{rule.pass ? '✓' : '○'}</span>
                            <span>{rule.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div style={{ gridColumn:'1/-1', marginBottom:20 }}>
                  <label style={lbl}>Confirm Password *</label>
                  <input className="reg-input"
                    style={{ ...inp, borderColor: form.confirm && (form.password === form.confirm ? '#10B981' : '#F43F5E') }}
                    type="password" placeholder="Repeat password"
                    value={form.confirm} onChange={update('confirm')}
                  />
                  {form.confirm && form.password !== form.confirm && (
                    <div style={{ fontSize:12, color:'#f87171', marginTop:4 }}>✗ Passwords do not match</div>
                  )}
                  {form.confirm && form.password === form.confirm && (
                    <div style={{ fontSize:12, color:'#10B981', marginTop:4 }}>✓ Passwords match</div>
                  )}
                </div>
              </div>

              <button onClick={handleSubmit} disabled={loading}
                style={{ width:'100%', padding:14, background: loading ? 'var(--surface2)' : 'linear-gradient(135deg,#4F8EF7,#A855F7)', color: loading ? 'var(--text3)' : '#fff', border:'none', borderRadius:12, fontSize:16, fontWeight:700, fontFamily:'Outfit', cursor: loading?'not-allowed':'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow: loading ? 'none' : '0 4px 20px rgba(79,142,247,0.3)', transition:'all 0.3s' }}
              >
                {loading ? <><span style={{ width:16, height:16, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', display:'inline-block', animation:'spin 0.7s linear infinite' }} />Submitting...</> : 'Submit Registration →'}
              </button>

              <div style={{ textAlign:'center', marginTop:14, fontSize:13, color:'var(--text3)' }}>
                Already have account?{' '}
                <span onClick={() => navigate('/student/login')} style={{ color:'var(--blue)', fontWeight:700, cursor:'pointer' }}>Login here</span>
              </div>
            </>
          )}
        </div>
      </div>

      <footer style={{ background:'linear-gradient(135deg,#0a1628,#0d1b3e)', borderTop:'3px solid rgba(79,142,247,0.4)', padding:'14px', textAlign:'center', fontSize:13, color:'rgba(255,255,255,0.5)' }}>
        Made with ❤️ by <span style={{ color:'#fff', fontWeight:700 }}>Taibaz Khanam</span>
      </footer>
    </div>
  )
}

