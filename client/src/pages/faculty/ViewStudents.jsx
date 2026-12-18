import { useState } from 'react'
import { useFacultyOptions } from '../../hooks/useFacultyOptions'

export default function ViewStudents() {
  const { semesters, token } = useFacultyOptions()
  const [semester, setSemester] = useState(semesters[0] || 1)
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/faculty/students/${semester}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load')
      setRows(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const filtered = rows.filter(r =>
    `${r.full_name} ${r.usn} ${r.email}`.toLowerCase().includes(q.toLowerCase())
  )

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>👨‍🎓 My Students</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>View approved students by semester for attendance and marks.</div>
      </div>

      {error && <div className="fac-alert-err">{error}</div>}

      <div className="fac-card" style={{ marginBottom: 16, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <select className="input" value={semester} onChange={e => setSemester(Number(e.target.value))} style={{ maxWidth: 140 }}>
          {semesters.map(s => <option key={s} value={s}>Semester {s}</option>)}
        </select>
        <input className="input" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
        <button type="button" className="fac-btn fac-btn-primary" onClick={load} disabled={loading}>
          {loading ? 'Loading…' : 'Load roster'}
        </button>
      </div>

      {filtered.length > 0 && (
        <div className="fac-table-wrap">
          <table className="fac-table">
            <thead>
              <tr><th>USN</th><th>Name</th><th>Email</th><th>Phone</th></tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r._id}>
                  <td style={{ fontWeight: 700 }}>{r.usn}</td>
                  <td style={{ color: 'var(--text)', fontWeight: 700 }}>{r.full_name}</td>
                  <td>{r.email}</td>
                  <td>{r.phone || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && rows.length === 0 && (
        <div className="fac-card" style={{ textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>
          Select a semester and click Load roster.
        </div>
      )}
    </div>
  )
}
