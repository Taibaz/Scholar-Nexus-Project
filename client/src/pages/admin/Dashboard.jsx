import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import sblogo from '../../assets/sblogo.jpeg'
import './admin.css'
import { apiJson, authHeaders, downloadTemplate } from './adminApi'

const NAV = [
  { id: 'home', icon: '🏠', label: 'Dashboard' },
  { id: 'analytics', icon: '📊', label: 'Analytics' },
  { id: 'students', icon: '👨‍🎓', label: 'Students' },
  { id: 'faculty', icon: '👨‍🏫', label: 'Faculty' },
  { id: 'subjects', icon: '📘', label: 'Subjects' },
  { id: 'assignments', icon: '📋', label: 'Faculty Assignments' },
  { id: 'scholarships', icon: '🎓', label: 'Scholarships' },
  { id: 'updates', icon: '📣', label: 'Events & News' },
]

const SEMS = [1, 2, 3, 4, 5, 6]
const TITLES = {
  home: 'Dashboard',
  analytics: 'Analytics',
  students: 'Students',
  faculty: 'Faculty',
  subjects: 'Subjects',
  assignments: 'Faculty Assignments',
  scholarships: 'Scholarships',
  updates: 'Events & Announcements',
}

function BulkUpload({ token, endpoint, semester, onDone, label }) {
  const [file, setFile] = useState(null)
  const [drag, setDrag] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [err, setErr] = useState('')

  const upload = async () => {
    if (!file) return setErr('Choose a file first')
    setLoading(true)
    setErr('')
    setResult(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      if (semester) fd.append('semester', String(semester))
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Upload failed')
      setResult(data)
      setFile(null)
      onDone?.()
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="adm-card" style={{ marginTop: 14 }}>
      <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 16, color: 'var(--text)', marginBottom: 8 }}>{label}</h3>
      <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 14 }}>
        Upload .xlsx, .xls, or .csv {semester ? `for Semester ${semester}` : ''}. Download the template first.
      </p>
      <div
        className={`adm-upload-zone ${drag ? 'drag' : ''}`}
        onDragOver={e => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]) }}
        onClick={() => document.getElementById(`file-${endpoint}`)?.click()}
      >
        <input id={`file-${endpoint}`} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={e => setFile(e.target.files?.[0] || null)} />
        <div style={{ fontSize: 36, marginBottom: 8 }}>📤</div>
        <div style={{ fontWeight: 700, color: 'var(--text)' }}>{file ? file.name : 'Drop file here or click to browse'}</div>
      </div>
      {err && <div className="adm-alert adm-alert-error" style={{ marginTop: 12 }}>{err}</div>}
      {result && (
        <div className="adm-alert adm-alert-success" style={{ marginTop: 12 }}>
          {result.message}
          {result.errors?.length > 0 && (
            <ul style={{ marginTop: 8, paddingLeft: 18, fontSize: 12 }}>
              {result.errors.slice(0, 8).map((e, i) => <li key={i}>Row {e.row}: {e.message}</li>)}
            </ul>
          )}
        </div>
      )}
      <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
        <button type="button" className="adm-btn adm-btn-primary" disabled={loading} onClick={upload}>
          {loading ? 'Uploading…' : 'Upload to database'}
        </button>
      </div>
    </div>
  )
}

function HomeSection({ analytics, onNav }) {
  const t = analytics?.totals || {}
  const u = analytics?.uploads || {}
  const cards = [
    { label: 'Students', value: t.students ?? 0, icon: '👨‍🎓', action: 'students' },
    { label: 'Faculty', value: t.faculty ?? 0, icon: '👨‍🏫', action: 'faculty' },
    { label: 'Pending', value: t.pendingStudents ?? 0, icon: '⏳', action: 'students' },
    { label: 'Notes', value: u.notes ?? 0, icon: '📚', action: 'analytics' },
    { label: 'PYQ', value: u.pyq ?? 0, icon: '📋', action: 'analytics' },
    { label: 'Syllabus', value: u.syllabus ?? 0, icon: '📗', action: 'analytics' },
  ]
  return (
    <div>
      <div className="adm-card" style={{ marginBottom: 20, background: 'linear-gradient(135deg,#1a1208,#0f172a)', border: '1px solid rgba(245,158,11,0.2)' }}>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', marginBottom: 6 }}>ScholarNexus Admin</div>
        <div style={{ fontFamily: 'Outfit', fontSize: 26, fontWeight: 900, color: '#fff' }}>Department control center</div>
        <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, marginTop: 8, maxWidth: 520 }}>
          Manage students, faculty, subjects, events and announcements. Use Excel bulk upload for fast semester-wise onboarding.
        </p>
      </div>
      <div className="adm-stat-grid">
        {cards.map(c => (
          <button key={c.label} type="button" className="adm-stat" style={{ cursor: 'pointer', textAlign: 'left' }} onClick={() => onNav(c.action)}>
            <div style={{ fontSize: 24 }}>{c.icon}</div>
            <div className="adm-stat-value">{c.value}</div>
            <div className="adm-stat-label">{c.label}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

function AnalyticsSection({ analytics }) {
  if (!analytics) return <div style={{ color: 'var(--text3)' }}>Loading analytics…</div>
  const maxSem = Math.max(...(analytics.studentsBySemester || []).map(s => s.count), 1)
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="adm-stat-grid">
        <div className="adm-stat"><div className="adm-stat-value">{analytics.totals?.students ?? 0}</div><div className="adm-stat-label">Total students</div></div>
        <div className="adm-stat"><div className="adm-stat-value">{analytics.totals?.faculty ?? 0}</div><div className="adm-stat-label">Total faculty</div></div>
        <div className="adm-stat"><div className="adm-stat-value">{analytics.totals?.pendingStudents ?? 0}</div><div className="adm-stat-label">Pending approval</div></div>
      </div>
      <div className="adm-card">
        <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, marginBottom: 14, color: 'var(--text)' }}>Students by semester</h3>
        {(analytics.studentsBySemester || []).map(s => (
          <div key={s.semester} className="adm-bar-row">
            <span style={{ width: 52, fontSize: 12, fontWeight: 700, color: 'var(--text2)' }}>Sem {s.semester}</span>
            <div className="adm-bar-track"><div className="adm-bar-fill" style={{ width: `${(s.count / maxSem) * 100}%` }} /></div>
            <span style={{ width: 32, textAlign: 'right', fontWeight: 800, color: 'var(--text)' }}>{s.count}</span>
          </div>
        ))}
      </div>
      <div className="adm-card">
        <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, marginBottom: 10, color: 'var(--text)' }}>Attendance defaulters (&lt;75%)</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          {(analytics.defaulters || []).length === 0 && <span style={{ color: 'var(--text3)', fontSize: 13 }}>No defaulters 🎉</span>}
          {(analytics.defaulters || []).slice(0, 25).map(d => (
            <div key={d._id} style={{ fontSize: 13, color: 'var(--text2)' }}>{d.full_name} · {d.usn} · Sem {d.semester}</div>
          ))}
        </div>
      </div>
      <div className="adm-card">
        <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, marginBottom: 10, color: 'var(--text)' }}>Recent registrations</h3>
        {(analytics.recentRegistrations || []).map(r => (
          <div key={r._id} style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 6 }}>
            {r.full_name} · {r.usn} · Sem {r.semester} · <span style={{ color: r.status === 'approved' ? '#10b981' : '#f59e0b' }}>{r.status}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function StudentsSection({ token, refresh }) {
  const [tab, setTab] = useState('roster')
  const [sem, setSem] = useState(1)
  const [rows, setRows] = useState([])
  const [pending, setPending] = useState([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ full_name: '', email: '', usn: '', phone: '', password: '', semester: 1 })
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [sRes, pRes] = await Promise.all([
        fetch(`/api/admin/students?semester=${sem}`, { headers: authHeaders(token, false) }),
        fetch('/api/admin/pending-students', { headers: authHeaders(token, false) }),
      ])
      const s = await sRes.json()
      const p = await pRes.json()
      setRows(Array.isArray(s) ? s : [])
      setPending(Array.isArray(p) ? p : [])
    } finally {
      setLoading(false)
    }
  }, [token, sem])

  useEffect(() => { load() }, [load])

  const filtered = rows.filter(r =>
    `${r.full_name} ${r.usn || ''} ${r.email || ''}`.toLowerCase().includes(q.toLowerCase())
  )

  const addOne = async () => {
    setErr('')
    try {
      await apiJson('/api/admin/students', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ ...form, semester: Number(form.semester) }),
      })
      setShowAdd(false)
      setForm({ full_name: '', email: '', usn: '', phone: '', password: '', semester: sem })
      load()
      refresh()
    } catch (e) {
      setErr(e.message)
    }
  }

  const remove = async id => {
    if (!confirm('Remove this student?')) return
    await fetch(`/api/admin/students/${id}`, { method: 'DELETE', headers: authHeaders(token, false) })
    load()
    refresh()
  }

  const approve = async (id, action) => {
    await apiJson(`/api/admin/approve-student/${id}`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ action }),
    })
    load()
    refresh()
  }

  return (
    <div>
      <div className="adm-tabs">
        {['roster', 'pending', 'bulk'].map(t => (
          <button key={t} type="button" className={`adm-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t === 'roster' ? 'Semester roster' : t === 'pending' ? `Pending (${pending.length})` : 'Bulk upload'}
          </button>
        ))}
      </div>

      {tab === 'roster' && (
        <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            {SEMS.map(s => (
              <button key={s} type="button" className={`adm-sem-pill ${sem === s ? 'active' : ''}`} onClick={() => setSem(s)}>Sem {s}</button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder="Search name, USN, email…" value={q} onChange={e => setQ(e.target.value)} />
            <button type="button" className="adm-btn adm-btn-ghost" onClick={() => downloadTemplate('/api/admin/students/template', 'students_template.csv', token).catch(e => alert(e.message))}>⬇ Template</button>
            <button type="button" className="adm-btn adm-btn-primary" onClick={() => { setForm(f => ({ ...f, semester: sem })); setShowAdd(s => !s) }}>+ Add student</button>
          </div>
          {showAdd && (
            <div className="adm-card" style={{ marginBottom: 14 }}>
              {err && <div className="adm-alert adm-alert-error">{err}</div>}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
                {['full_name', 'email', 'usn', 'phone', 'password'].map(k => (
                  <input key={k} className="input" placeholder={k.replace('_', ' ')} type={k === 'password' ? 'password' : 'text'} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} />
                ))}
                <select className="input" value={form.semester} onChange={e => setForm(f => ({ ...f, semester: Number(e.target.value) }))}>
                  {SEMS.map(s => <option key={s} value={s}>Sem {s}</option>)}
                </select>
              </div>
              <button type="button" className="adm-btn adm-btn-primary" style={{ marginTop: 12 }} onClick={addOne}>Save student</button>
            </div>
          )}
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Name</th><th>USN</th><th>Email</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {loading ? <tr><td colSpan={5}>Loading…</td></tr> : filtered.length === 0 ? <tr><td colSpan={5}>No students in Sem {sem}</td></tr> : filtered.map(r => (
                  <tr key={r._id}>
                    <td style={{ color: 'var(--text)', fontWeight: 700 }}>{r.full_name}</td>
                    <td>{r.usn}</td>
                    <td>{r.email}</td>
                    <td><span className="chip chip-green">{r.status}</span></td>
                    <td><button type="button" className="adm-btn adm-btn-danger" onClick={() => remove(r._id)}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'pending' && (
        <div style={{ display: 'grid', gap: 10 }}>
          {pending.length === 0 && <div className="adm-card" style={{ color: 'var(--text3)' }}>No pending registrations</div>}
          {pending.map(r => (
            <div key={r._id} className="adm-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 800, color: 'var(--text)' }}>{r.full_name}</div>
                <div style={{ fontSize: 12, color: 'var(--text3)' }}>{r.usn} · {r.email} · Sem {r.semester}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="adm-btn adm-btn-primary" onClick={() => approve(r._id, 'approved')}>Approve</button>
                <button type="button" className="adm-btn adm-btn-danger" onClick={() => approve(r._id, 'rejected')}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'bulk' && (
        <>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            {SEMS.map(s => (
              <button key={s} type="button" className={`adm-sem-pill ${sem === s ? 'active' : ''}`} onClick={() => setSem(s)}>Upload to Sem {s}</button>
            ))}
          </div>
          <button type="button" className="adm-btn adm-btn-ghost" style={{ marginBottom: 8 }} onClick={() => downloadTemplate('/api/admin/students/template', 'students_template.csv', token).catch(e => alert(e.message))}>⬇ Download Excel template</button>
          <BulkUpload token={token} endpoint="/api/admin/students/bulk" semester={sem} onDone={() => { load(); refresh() }} label="Mass upload students" />
        </>
      )}
    </div>
  )
}

function FacultySection({ token, refresh }) {
  const [rows, setRows] = useState([])
  const [tab, setTab] = useState('list')
  const [form, setForm] = useState({ full_name: '', email: '', password: '', fac_code: '', designation: 'Assistant Professor', phone: '' })
  const [pwdModal, setPwdModal] = useState(null)
  const [newPwd, setNewPwd] = useState('')
  const [err, setErr] = useState('')

  const load = async () => {
    const d = await apiJson('/api/admin/faculty', { headers: authHeaders(token, false) })
    setRows(Array.isArray(d) ? d : [])
  }
  useEffect(() => { load() }, [])

  const add = async () => {
    setErr('')
    try {
      await apiJson('/api/admin/faculty', { method: 'POST', headers: authHeaders(token), body: JSON.stringify(form) })
      setForm({ full_name: '', email: '', password: '', fac_code: '', designation: 'Assistant Professor', phone: '' })
      load()
      refresh()
    } catch (e) {
      setErr(e.message)
    }
  }

  const setPassword = async () => {
    try {
      await apiJson(`/api/admin/faculty/${pwdModal}/password`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ password: newPwd }),
      })
      setPwdModal(null)
      setNewPwd('')
      alert('Password updated — share with faculty for login')
    } catch (e) {
      alert(e.message)
    }
  }

  const remove = async id => {
    if (!confirm('Remove faculty?')) return
    await fetch(`/api/admin/faculty/${id}`, { method: 'DELETE', headers: authHeaders(token, false) })
    load()
    refresh()
  }

  return (
    <div>
      <div className="adm-tabs">
        <button type="button" className={`adm-tab ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>Faculty list</button>
        <button type="button" className={`adm-tab ${tab === 'add' ? 'active' : ''}`} onClick={() => setTab('add')}>Add faculty</button>
        <button type="button" className={`adm-tab ${tab === 'bulk' ? 'active' : ''}`} onClick={() => setTab('bulk')}>Bulk upload</button>
      </div>

      {tab === 'add' && (
        <div className="adm-card">
          <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 14 }}>Faculty login only — set their password here. They cannot self-register.</p>
          {err && <div className="adm-alert adm-alert-error">{err}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10 }}>
            {Object.keys(form).map(k => k === 'designation' ? (
              <select key={k} className="input" value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}>
                <option>Assistant Professor</option><option>Professor</option><option>HOD</option><option>Lab Instructor</option>
              </select>
            ) : (
              <input key={k} className="input" type={k === 'password' ? 'password' : 'text'} placeholder={k.replace('_', ' ')} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} />
            ))}
          </div>
          <button type="button" className="adm-btn adm-btn-primary" style={{ marginTop: 14 }} onClick={add}>Create faculty account</button>
        </div>
      )}

      {tab === 'bulk' && (
        <>
          <button type="button" className="adm-btn adm-btn-ghost" style={{ marginBottom: 8 }} onClick={() => downloadTemplate('/api/admin/faculty/template', 'faculty_template.csv', token).catch(e => alert(e.message))}>⬇ Download template</button>
          <BulkUpload token={token} endpoint="/api/admin/faculty/bulk" onDone={() => { load(); refresh() }} label="Mass upload faculty (with passwords)" />
        </>
      )}

      {tab === 'list' && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Name</th><th>Code</th><th>Email</th><th>Designation</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r._id}>
                  <td style={{ fontWeight: 700, color: 'var(--text)' }}>{r.full_name}</td>
                  <td>{r.fac_code}</td>
                  <td>{r.email}</td>
                  <td>{r.designation}</td>
                  <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setPwdModal(r._id)}>Reset password</button>
                    <button type="button" className="adm-btn adm-btn-danger" onClick={() => remove(r._id)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pwdModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 200, display: 'grid', placeItems: 'center', padding: 20 }} onClick={() => setPwdModal(null)}>
          <div className="adm-card" style={{ maxWidth: 400, width: '100%' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, marginBottom: 12 }}>Set new password</h3>
            <input className="input" type="password" placeholder="Min 8 characters" value={newPwd} onChange={e => setNewPwd(e.target.value)} />
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <button type="button" className="adm-btn adm-btn-primary" onClick={setPassword}>Save password</button>
              <button type="button" className="adm-btn adm-btn-ghost" onClick={() => setPwdModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SubjectsSection({ token }) {
  const [sem, setSem] = useState(1)
  const [rows, setRows] = useState([])
  const [faculty, setFaculty] = useState([])
  const [form, setForm] = useState({ subject_name: '', subject_code: '', semester: 1, credits: 4, type: 'Theory', academic_year: '2025-26', faculty_id: '' })
  const [tab, setTab] = useState('list')

  const load = async () => {
    const [s, f] = await Promise.all([
      fetch(`/api/admin/subjects?semester=${sem}`, { headers: authHeaders(token, false) }).then(r => r.json()),
      fetch('/api/admin/faculty', { headers: authHeaders(token, false) }).then(r => r.json()),
    ])
    setRows(Array.isArray(s) ? s : [])
    setFaculty(Array.isArray(f) ? f : [])
  }
  useEffect(() => { load() }, [sem])

  const add = async () => {
    await apiJson('/api/admin/subjects', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ ...form, semester: Number(form.semester), faculty_id: form.faculty_id || undefined }),
    })
    setForm({ subject_name: '', subject_code: '', semester: sem, credits: 4, type: 'Theory', academic_year: '2025-26', faculty_id: '' })
    load()
  }

  const del = async id => {
    if (!confirm('Delete subject?')) return
    await fetch(`/api/admin/subjects/${id}`, { method: 'DELETE', headers: authHeaders(token, false) })
    load()
  }

  return (
    <div>
      <div className="adm-tabs">
        <button type="button" className={`adm-tab ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>By semester</button>
        <button type="button" className={`adm-tab ${tab === 'add' ? 'active' : ''}`} onClick={() => setTab('add')}>Add subject</button>
        <button type="button" className={`adm-tab ${tab === 'bulk' ? 'active' : ''}`} onClick={() => setTab('bulk')}>Bulk upload</button>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {SEMS.map(s => <button key={s} type="button" className={`adm-sem-pill ${sem === s ? 'active' : ''}`} onClick={() => setSem(s)}>Sem {s}</button>)}
      </div>

      {tab === 'add' && (
        <div className="adm-card">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 10 }}>
            <input className="input" placeholder="Subject name" value={form.subject_name} onChange={e => setForm(f => ({ ...f, subject_name: e.target.value }))} />
            <input className="input" placeholder="Subject code" value={form.subject_code} onChange={e => setForm(f => ({ ...f, subject_code: e.target.value }))} />
            <input className="input" type="number" placeholder="Credits" value={form.credits} onChange={e => setForm(f => ({ ...f, credits: Number(e.target.value) }))} />
            <select className="input" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}><option>Theory</option><option>Lab</option></select>
            <input className="input" placeholder="Academic year" value={form.academic_year} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))} />
            <select className="input" value={form.faculty_id} onChange={e => setForm(f => ({ ...f, faculty_id: e.target.value }))}>
              <option value="">Assign faculty (optional)</option>
              {faculty.map(f => <option key={f._id} value={f._id}>{f.full_name}</option>)}
            </select>
          </div>
          <button type="button" className="adm-btn adm-btn-primary" style={{ marginTop: 12 }} onClick={add}>Add subject</button>
        </div>
      )}

      {tab === 'bulk' && (
        <>
          <button type="button" className="adm-btn adm-btn-ghost" style={{ marginBottom: 8 }} onClick={() => downloadTemplate('/api/admin/subjects/template', 'subjects_template.csv', token).catch(e => alert(e.message))}>⬇ Download template</button>
          <BulkUpload token={token} endpoint="/api/admin/subjects/bulk" onDone={load} label="Mass upload subjects (semester per row)" />
        </>
      )}

      {tab === 'list' && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Subject</th><th>Code</th><th>Type</th><th>Faculty</th><th>Credits</th><th></th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r._id}>
                  <td style={{ fontWeight: 700, color: 'var(--text)' }}>{r.subject_name}</td>
                  <td>{r.subject_code}</td>
                  <td>{r.type}</td>
                  <td>{r.faculty_id?.full_name || '—'}</td>
                  <td>{r.credits}</td>
                  <td><button type="button" className="adm-btn adm-btn-danger" onClick={() => del(r._id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function UpdatesSection({ token }) {
  const [sub, setSub] = useState('events')
  const [events, setEvents] = useState([])
  const [ann, setAnn] = useState([])
  const [evForm, setEvForm] = useState({ title: '', description: '', date: '', venue: '', poster_url: '', registration_link: '' })
  const [anForm, setAnForm] = useState({ title: '', body: '', target_semester: '' })

  const load = async () => {
    const [e, a] = await Promise.all([
      fetch('/api/admin/events', { headers: authHeaders(token, false) }).then(r => r.json()),
      fetch('/api/admin/announcements', { headers: authHeaders(token, false) }).then(r => r.json()),
    ])
    setEvents(Array.isArray(e) ? e : [])
    setAnn(Array.isArray(a) ? a : [])
  }
  useEffect(() => { load() }, [])

  return (
    <div>
      <div className="adm-tabs">
        <button type="button" className={`adm-tab ${sub === 'events' ? 'active' : ''}`} onClick={() => setSub('events')}>Events</button>
        <button type="button" className={`adm-tab ${sub === 'announcements' ? 'active' : ''}`} onClick={() => setSub('announcements')}>Announcements</button>
      </div>

      {sub === 'events' && (
        <>
          <div className="adm-card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, marginBottom: 12 }}>Create event</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input className="input" placeholder="Title" value={evForm.title} onChange={e => setEvForm(f => ({ ...f, title: e.target.value }))} />
              <input className="input" type="date" value={evForm.date} onChange={e => setEvForm(f => ({ ...f, date: e.target.value }))} />
              <input className="input" placeholder="Venue" value={evForm.venue} onChange={e => setEvForm(f => ({ ...f, venue: e.target.value }))} />
              <input className="input" placeholder="Poster URL" value={evForm.poster_url} onChange={e => setEvForm(f => ({ ...f, poster_url: e.target.value }))} />
              <input className="input" placeholder="Registration link" style={{ gridColumn: '1 / -1' }} value={evForm.registration_link} onChange={e => setEvForm(f => ({ ...f, registration_link: e.target.value }))} />
              <textarea className="input" rows={3} style={{ gridColumn: '1 / -1' }} placeholder="Description" value={evForm.description} onChange={e => setEvForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <button type="button" className="adm-btn adm-btn-primary" style={{ marginTop: 12 }} onClick={async () => {
              await apiJson('/api/admin/events', { method: 'POST', headers: authHeaders(token), body: JSON.stringify(evForm) })
              setEvForm({ title: '', description: '', date: '', venue: '', poster_url: '', registration_link: '' })
              load()
            }}>Publish event</button>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {events.map(r => (
              <div key={r._id} className="adm-card" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--text)' }}>{r.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)' }}>{new Date(r.date).toLocaleDateString()} · {r.venue || 'TBA'}</div>
                </div>
                <button type="button" className="adm-btn adm-btn-danger" onClick={async () => { await fetch(`/api/admin/events/${r._id}`, { method: 'DELETE', headers: authHeaders(token, false) }); load() }}>Delete</button>
              </div>
            ))}
          </div>
        </>
      )}

      {sub === 'announcements' && (
        <>
          <div className="adm-card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, marginBottom: 12 }}>Post announcement</h3>
            <input className="input" placeholder="Title" value={anForm.title} onChange={e => setAnForm(f => ({ ...f, title: e.target.value }))} style={{ marginBottom: 10 }} />
            <textarea className="input" rows={4} placeholder="Message body" value={anForm.body} onChange={e => setAnForm(f => ({ ...f, body: e.target.value }))} style={{ marginBottom: 10 }} />
            <input className="input" placeholder="Target semester (blank = all)" value={anForm.target_semester} onChange={e => setAnForm(f => ({ ...f, target_semester: e.target.value }))} style={{ marginBottom: 10 }} />
            <button type="button" className="adm-btn adm-btn-primary" onClick={async () => {
              await apiJson('/api/admin/announcements', {
                method: 'POST',
                headers: authHeaders(token),
                body: JSON.stringify({ ...anForm, target_semester: anForm.target_semester ? Number(anForm.target_semester) : undefined }),
              })
              setAnForm({ title: '', body: '', target_semester: '' })
              load()
            }}>Post announcement</button>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {ann.map(r => (
              <div key={r._id} className="adm-card">
                <div style={{ fontWeight: 800, color: 'var(--text)' }}>{r.title}</div>
                <p style={{ fontSize: 13, color: 'var(--text2)', marginTop: 6 }}>{r.body}</p>
                <button type="button" className="adm-btn adm-btn-danger" style={{ marginTop: 10 }} onClick={async () => { await fetch(`/api/admin/announcements/${r._id}`, { method: 'DELETE', headers: authHeaders(token, false) }); load() }}>Delete</button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function ScholarshipsSection({ token }) {
  const [tab, setTab] = useState('list')
  const [scholarships, setScholarships] = useState([])
  const [applications, setApplications] = useState([])
  const [form, setForm] = useState({ name: '', provider: '', amount: '', eligibility: '', last_date: '', apply_link: '', description: '' })
  const [editing, setEditing] = useState(null)
  const [err, setErr] = useState('')

  const load = async () => {
    const [s, a] = await Promise.all([
      fetch('/api/admin/scholarships', { headers: authHeaders(token, false) }).then(r => r.json()),
      fetch('/api/admin/scholarships/applications', { headers: authHeaders(token, false) }).then(r => r.json()),
    ])
    setScholarships(Array.isArray(s) ? s : [])
    setApplications(Array.isArray(a) ? a : [])
  }
  useEffect(() => { load() }, [])

  const save = async () => {
    setErr('')
    try {
      if (editing) {
        await apiJson(`/api/admin/scholarships/${editing}`, {
          method: 'PUT',
          headers: authHeaders(token),
          body: JSON.stringify({ ...form, amount: Number(form.amount) }),
        })
      } else {
        await apiJson('/api/admin/scholarships', {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify({ ...form, amount: Number(form.amount) }),
        })
      }
      setForm({ name: '', provider: '', amount: '', eligibility: '', last_date: '', apply_link: '', description: '' })
      setEditing(null)
      load()
    } catch (e) {
      setErr(e.message)
    }
  }

  const edit = s => {
    setEditing(s._id)
    setForm({
      name: s.name,
      provider: s.provider,
      amount: s.amount,
      eligibility: s.eligibility || '',
      last_date: new Date(s.last_date).toISOString().split('T')[0],
      apply_link: s.apply_link || '',
      description: s.description || '',
    })
  }

  const del = async id => {
    if (!confirm('Delete this scholarship?')) return
    await fetch(`/api/admin/scholarships/${id}`, { method: 'DELETE', headers: authHeaders(token, false) })
    load()
  }

  const updateApplication = async (id, data) => {
    try {
      await apiJson(`/api/admin/scholarships/applications/${id}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(data),
      })
      load()
    } catch (e) {
      alert(e.message)
    }
  }

  return (
    <div>
      <div className="adm-tabs">
        <button type="button" className={`adm-tab ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>Scholarships</button>
        <button type="button" className={`adm-tab ${tab === 'applications' ? 'active' : ''}`} onClick={() => setTab('applications')}>Applications</button>
      </div>

      {tab === 'list' && (
        <>
          <div className="adm-card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, marginBottom: 12 }}>{editing ? 'Edit Scholarship' : 'Add Scholarship'}</h3>
            {err && <div className="adm-alert adm-alert-error" style={{ marginBottom: 12 }}>{err}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
              <input className="input" placeholder="Scholarship Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <input className="input" placeholder="Provider" value={form.provider} onChange={e => setForm(f => ({ ...f, provider: e.target.value }))} />
              <input className="input" type="number" placeholder="Amount" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              <input className="input" type="date" placeholder="Last Date" value={form.last_date} onChange={e => setForm(f => ({ ...f, last_date: e.target.value }))} />
              <input className="input" placeholder="Apply Link" value={form.apply_link} onChange={e => setForm(f => ({ ...f, apply_link: e.target.value }))} />
              <input className="input" placeholder="Eligibility" value={form.eligibility} onChange={e => setForm(f => ({ ...f, eligibility: e.target.value }))} />
              <textarea className="input" placeholder="Description" style={{ gridColumn: '1 / -1' }} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button type="button" className="adm-btn adm-btn-primary" onClick={save}>{editing ? 'Update' : 'Add'}</button>
              {editing && <button type="button" className="adm-btn adm-btn-ghost" onClick={() => { setEditing(null); setForm({ name: '', provider: '', amount: '', eligibility: '', last_date: '', apply_link: '', description: '' }) }}>Cancel</button>}
            </div>
          </div>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead><tr><th>Name</th><th>Provider</th><th>Amount</th><th>Last Date</th><th></th></tr></thead>
              <tbody>
                {scholarships.length === 0 ? <tr><td colSpan={5}>No scholarships yet</td></tr> : scholarships.map(s => (
                  <tr key={s._id}>
                    <td style={{ fontWeight: 700, color: 'var(--text)' }}>{s.name}</td>
                    <td>{s.provider}</td>
                    <td>₹{s.amount.toLocaleString()}</td>
                    <td>{new Date(s.last_date).toLocaleDateString()}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="adm-btn adm-btn-ghost" onClick={() => edit(s)}>Edit</button>
                      <button type="button" className="adm-btn adm-btn-danger" onClick={() => del(s._id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'applications' && (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Student</th><th>Scholarship</th><th>Status</th><th>Amount Received</th><th></th></tr></thead>
            <tbody>
              {applications.length === 0 ? <tr><td colSpan={5}>No applications yet</td></tr> : applications.map(a => (
                <tr key={a._id}>
                  <td style={{ fontWeight: 700, color: 'var(--text)' }}>{a.student_id?.full_name} ({a.student_id?.usn})</td>
                  <td>{a.scholarship_id?.name}</td>
                  <td>
                    <select className="input" style={{ padding: '4px 8px', fontSize: 12 }} value={a.status} onChange={e => updateApplication(a._id, { status: e.target.value })}>
                      {['Applied', 'Under Review', 'Approved', 'Rejected'].map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </td>
                  <td>
                    <input className="input" style={{ width: 100, padding: '4px 8px', fontSize: 12 }} type="number" value={a.amount_received} onChange={e => updateApplication(a._id, { amount_received: Number(e.target.value) })} />
                  </td>
                  <td></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function FacultyAssignmentsSection({ token }) {
  const [assignments, setAssignments] = useState([])
  const [faculty, setFaculty] = useState([])
  const [subjects, setSubjects] = useState([])
  const [form, setForm] = useState({ faculty_id: '', semester: 1, subject_id: '', academic_year: '2025-26' })
  const [err, setErr] = useState('')

  const load = async () => {
    const [a, f, s] = await Promise.all([
      fetch('/api/admin/faculty-assignments', { headers: authHeaders(token, false) }).then(r => r.json()),
      fetch('/api/admin/faculty', { headers: authHeaders(token, false) }).then(r => r.json()),
      fetch('/api/admin/subjects', { headers: authHeaders(token, false) }).then(r => r.json()),
    ])
    setAssignments(Array.isArray(a) ? a : [])
    setFaculty(Array.isArray(f) ? f : [])
    setSubjects(Array.isArray(s) ? s : [])
  }
  useEffect(() => { load() }, [])

  const assign = async () => {
    setErr('')
    try {
      await apiJson('/api/admin/faculty-assignments', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ ...form, semester: Number(form.semester) }),
      })
      setForm({ faculty_id: '', semester: 1, subject_id: '', academic_year: '2025-26' })
      load()
    } catch (e) {
      setErr(e.message)
    }
  }

  const remove = async id => {
    if (!confirm('Remove this assignment?')) return
    await fetch(`/api/admin/faculty-assignments/${id}`, { method: 'DELETE', headers: authHeaders(token, false) })
    load()
  }

  return (
    <div>
      <div className="adm-card" style={{ marginBottom: 16 }}>
        <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, marginBottom: 12 }}>Assign Faculty</h3>
        {err && <div className="adm-alert adm-alert-error" style={{ marginBottom: 12 }}>{err}</div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
          <select className="input" value={form.faculty_id} onChange={e => setForm(f => ({ ...f, faculty_id: e.target.value }))}>
            <option value="">Select faculty</option>
            {faculty.map(f => <option key={f._id} value={f._id}>{f.full_name} ({f.fac_code})</option>)}
          </select>
          <select className="input" value={form.semester} onChange={e => setForm(f => ({ ...f, semester: Number(e.target.value) }))}>
            {SEMS.map(s => <option key={s} value={s}>Sem {s}</option>)}
          </select>
          <select className="input" value={form.subject_id} onChange={e => setForm(f => ({ ...f, subject_id: e.target.value }))}>
            <option value="">Select subject</option>
            {subjects.filter(s => s.semester === form.semester).map(s => <option key={s._id} value={s._id}>{s.subject_name} ({s.subject_code})</option>)}
          </select>
          <input className="input" placeholder="Academic year" value={form.academic_year} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))} />
        </div>
        <button type="button" className="adm-btn adm-btn-primary" style={{ marginTop: 12 }} onClick={assign}>Assign</button>
      </div>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th>Faculty</th><th>Subject</th><th>Semester</th><th>Year</th><th></th></tr></thead>
          <tbody>
            {assignments.length === 0 ? <tr><td colSpan={5}>No assignments yet</td></tr> : assignments.map(a => (
              <tr key={a._id}>
                <td style={{ fontWeight: 700, color: 'var(--text)' }}>{a.faculty_id?.full_name || '—'}</td>
                <td>{a.subject_id?.subject_name || '—'} ({a.subject_id?.subject_code || '—'})</td>
                <td>Sem {a.semester}</td>
                <td>{a.academic_year}</td>
                <td><button type="button" className="adm-btn adm-btn-danger" onClick={() => remove(a._id)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [active, setActive] = useState('home')
  const [mobOpen, setMobOpen] = useState(false)
  const token = user?.token || localStorage.getItem('token')
  const [analytics, setAnalytics] = useState(null)

  const refreshAnalytics = useCallback(async () => {
    try {
      const d = await apiJson('/api/admin/analytics', { headers: authHeaders(token, false) })
      setAnalytics(d)
    } catch { /* ignore */ }
  }, [token])

  useEffect(() => { refreshAnalytics() }, [refreshAnalytics])

  const render = () => {
    switch (active) {
      case 'home': return <HomeSection analytics={analytics} onNav={setActive} />
      case 'analytics': return <AnalyticsSection analytics={analytics} />
      case 'students': return <StudentsSection token={token} refresh={refreshAnalytics} />
      case 'faculty': return <FacultySection token={token} refresh={refreshAnalytics} />
      case 'subjects': return <SubjectsSection token={token} />
      case 'assignments': return <FacultyAssignmentsSection token={token} />
      case 'scholarships': return <ScholarshipsSection token={token} />
      case 'updates': return <UpdatesSection token={token} />
      default: return <HomeSection analytics={analytics} onNav={setActive} />
    }
  }

  return (
    <div className="adm-root" style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>
      {mobOpen && <div role="presentation" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 98 }} onClick={() => setMobOpen(false)} />}
      <aside className={`adm-sidebar ${mobOpen ? 'open' : ''}`}>
        <div className="adm-brand">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <img src={sblogo} alt="" style={{ width: 40, height: 40, borderRadius: '50%' }} />
            <div>
              <div className="adm-brand-title">ScholarNexus</div>
              <div className="adm-brand-sub">Admin Console</div>
            </div>
          </div>
          <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: 12 }}>
            {user?.name || 'Administrator'}
          </div>
        </div>
        <nav className="adm-nav">
          {NAV.map(item => (
            <button key={item.id} type="button" className={`adm-nav-btn ${active === item.id ? 'active' : ''}`} onClick={() => { setActive(item.id); setMobOpen(false) }}>
              <span>{item.icon}</span> {item.label}
            </button>
          ))}
          <button type="button" className="adm-nav-btn" style={{ marginTop: 8, color: 'rgba(244,63,94,0.75)' }} onClick={() => { logout(); navigate('/') }}>
            🚪 Logout
          </button>
        </nav>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="adm-hamburger" onClick={() => setMobOpen(true)}>☰</button>
            <h1 style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)', margin: 0 }}>{TITLES[active]}</h1>
          </div>
          <span className="chip chip-amber">🔐 Admin</span>
        </header>
        <main className="adm-page">{render()}</main>
      </div>
    </div>
  )
}
