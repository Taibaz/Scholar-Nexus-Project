import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

export default function Timetable() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const semester = Number(user?.semester || localStorage.getItem('semester') || 0)
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rows, setRows] = useState([])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`/api/timetable/${semester}`, { headers })
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load timetable')
        if (!mounted) return
        setRows(Array.isArray(data) ? data : [])
      } catch (e) {
        if (mounted) setError(e.message)
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [headers, semester])

  if (loading) return <div style={{ minHeight: 220, display: 'grid', placeItems: 'center', color: 'var(--text3)' }}>Loading timetable...</div>

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>🗓️ Timetable</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Exam schedule for Semester {semester}.</div>
      </div>
      {error && <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>❌ {error}</div>}
      {rows.length === 0 ? (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 24, textAlign: 'center', color: 'var(--text3)' }}>No timetable entries</div>
      ) : (
        <div style={{ overflowX: 'auto', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18 }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr>
                {['Date', 'Time', 'Subject', 'Exam Type', 'Room', 'Academic Year'].map(h => (
                  <th key={h} style={{ textAlign: 'left', fontSize: 11, color: 'var(--text3)', fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '12px 10px', borderBottom: '1px solid var(--border)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r._id}>
                  <td style={{ padding: '10px', borderBottom: '1px solid var(--border)', color: 'var(--text2)', fontSize: 13 }}>{new Date(r.date).toLocaleDateString()}</td>
                  <td style={{ padding: '10px', borderBottom: '1px solid var(--border)', color: 'var(--text2)', fontSize: 13 }}>{r.time}</td>
                  <td style={{ padding: '10px', borderBottom: '1px solid var(--border)', color: 'var(--text)', fontSize: 13, fontWeight: 700 }}>{r.subject}</td>
                  <td style={{ padding: '10px', borderBottom: '1px solid var(--border)', color: 'var(--text2)', fontSize: 13 }}>{r.exam_type}</td>
                  <td style={{ padding: '10px', borderBottom: '1px solid var(--border)', color: 'var(--text2)', fontSize: 13 }}>{r.room || '-'}</td>
                  <td style={{ padding: '10px', borderBottom: '1px solid var(--border)', color: 'var(--text2)', fontSize: 13 }}>{r.academic_year}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

