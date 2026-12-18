import { useEffect, useMemo, useState } from 'react'
import { useFacultyOptions } from '../../hooks/useFacultyOptions'
import { apiFetch, authHeaders } from '../../utils/api'

export default function MarkAttendance() {
  const { subjects, semesters, token } = useFacultyOptions()
  const headers = useMemo(() => authHeaders(token), [token])

  const [view, setView] = useState('mark')
  const [mode, setMode] = useState('manual')
  const [subject, setSubject] = useState('')
  const [semester, setSemester] = useState(1)
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [topic, setTopic] = useState('')
  const [cancelReason, setCancelReason] = useState('')
  const [students, setStudents] = useState([])
  const [statusById, setStatusById] = useState({})
  const [sessions, setSessions] = useState([])
  const [selectedSession, setSelectedSession] = useState(null)
  const [sheetEntries, setSheetEntries] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [file, setFile] = useState(null)

  useEffect(() => {
    if (subjects.length && !subject) setSubject(subjects[0])
    if (semesters.length) setSemester(semesters[0])
  }, [subjects, semesters])

  const loadStudents = async () => {
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const data = await apiFetch(`/api/attendance/students/${semester}`, { headers })
      setStudents(Array.isArray(data) ? data : [])
      const base = {}
      ;(Array.isArray(data) ? data : []).forEach(s => { base[s._id] = 'P' })
      setStatusById(base)

      const sheet = await apiFetch(
        `/api/attendance/sheet/${encodeURIComponent(subject)}/${date}`,
        { headers }
      )
      if (sheet.session?.session_type === 'cancelled') {
        setError(`This date is marked cancelled: ${sheet.session.cancel_reason || 'No reason'}`)
        setStudents([])
        return
      }
      if (sheet.entries?.length) {
        const fromSheet = {}
        sheet.entries.forEach(e => {
          const id = e.student_id?._id || e.student_id
          if (id) fromSheet[String(id)] = e.status
        })
        setStatusById(prev => ({ ...prev, ...fromSheet }))
        setMessage('Loaded existing attendance for this date — you can edit and save again.')
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const loadHistory = async () => {
    setLoading(true)
    setError('')
    try {
      const q = new URLSearchParams({ subject, semester: String(semester) })
      const data = await apiFetch(`/api/attendance/sessions?${q}`, { headers })
      setSessions(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (view === 'history' && subject) loadHistory()
  }, [view, subject, semester])

  const openSession = async (sess) => {
    setSelectedSession(sess)
    setLoading(true)
    setError('')
    try {
      // Use the attendance data already included in the session
      if (sess.attendance) {
        setSheetEntries(sess.attendance || [])
      } else {
        const d = new Date(sess.date).toISOString().slice(0, 10)
        const data = await apiFetch(
          `/api/attendance/sheet/${encodeURIComponent(sess.subject)}/${d}`,
          { headers }
        )
        setSheetEntries(data.entries || [])
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const setAll = (v) => {
    const next = {}
    students.forEach(s => { next[s._id] = v })
    setStatusById(next)
  }

  const save = async () => {
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const entries = students.map(s => ({ student_id: s._id, status: statusById[s._id] || 'P' }))
      await apiFetch('/api/attendance/mark', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ subject, semester: Number(semester), date, entries, topic }),
      })
      setMessage('Attendance saved successfully')
      if (view === 'history') loadHistory()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const downloadTemplate = async () => {
    try {
      const res = await fetch('/api/attendance/template', { headers: { Authorization: `Bearer ${token}` } })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'attendance_template.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Could not download template')
    }
  }

  const uploadExcel = async () => {
    if (!file) return setError('Choose an Excel/CSV file')
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('subject', subject)
      fd.append('semester', String(semester))
      fd.append('date', date)
      fd.append('topic', topic)
      const res = await fetch('/api/attendance/bulk-file', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Upload failed')
      setMessage(data.message + (data.errors?.length ? ` (${data.skipped} skipped)` : ''))
      setFile(null)
      setMode('manual')
      await loadStudents()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const cancelClass = async () => {
    if (!confirm('Mark this class as cancelled? Student attendance will not be counted for this date.')) return
    setLoading(true)
    setError('')
    setMessage('')
    try {
      await apiFetch('/api/attendance/cancel', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          subject,
          semester: Number(semester),
          date,
          cancel_reason: cancelReason || 'Class cancelled',
          topic,
        }),
      })
      setMessage('Class marked as cancelled')
      setStudents([])
      if (view === 'history') loadHistory()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const reopenSession = async (sess) => {
    setLoading(true)
    setError('')
    try {
      const d = new Date(sess.date).toISOString().slice(0, 10)
      await apiFetch('/api/attendance/reopen', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ subject: sess.subject, date: d }),
      })
      setMessage('Session reopened — mark attendance from the Mark tab')
      loadHistory()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const sessionBadge = (s) => {
    if (s.session_type === 'cancelled') {
      return { label: 'Cancelled', color: '#94A3B8', bg: 'rgba(148,163,184,0.15)' }
    }
    return { label: 'Held', color: '#10B981', bg: 'rgba(16,185,129,0.12)' }
  }

  return (
    <div>
      <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)', marginBottom: 4 }}>✅ Attendance</div>
      <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 14 }}>
        Mark today&apos;s class, review past sessions, or cancel a class (holiday / no class).
      </div>

      <div className="fac-tabs" style={{ marginBottom: 14 }}>
        <button type="button" className={`fac-tab ${view === 'mark' ? 'active' : ''}`} onClick={() => setView('mark')}>Mark class</button>
        <button type="button" className={`fac-tab ${view === 'history' ? 'active' : ''}`} onClick={() => setView('history')}>Class history</button>
      </div>

      {view === 'mark' && (
        <div className="fac-tabs" style={{ marginBottom: 14 }}>
          <button type="button" className={`fac-tab ${mode === 'manual' ? 'active' : ''}`} onClick={() => setMode('manual')}>Manual entry</button>
          <button type="button" className={`fac-tab ${mode === 'bulk' ? 'active' : ''}`} onClick={() => setMode('bulk')}>Bulk Excel</button>
        </div>
      )}

      {error && <div className="fac-alert-err">{error}</div>}
      {message && <div className="fac-alert-ok">{message}</div>}

      <div className="fac-card" style={{ marginBottom: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
        <select className="input" value={subject} onChange={e => setSubject(e.target.value)}>
          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input" value={semester} onChange={e => setSemester(Number(e.target.value))}>
          {semesters.map(s => <option key={s} value={s}>Sem {s}</option>)}
        </select>
        {view === 'mark' && (
          <>
            <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} />
            <input className="input" placeholder="Topic (optional)" value={topic} onChange={e => setTopic(e.target.value)} />
          </>
        )}
        {view === 'mark' ? (
          <button type="button" className="fac-btn fac-btn-primary" onClick={loadStudents} disabled={loading || !subject}>
            Load roster
          </button>
        ) : (
          <button type="button" className="fac-btn fac-btn-ghost" onClick={loadHistory} disabled={loading}>
            Refresh history
          </button>
        )}
      </div>

      {view === 'mark' && mode === 'manual' && (
        <>
          {students.length > 0 && (
            <>
              <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setAll('P')} style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid rgba(16,185,129,0.25)', background: 'rgba(16,185,129,0.1)', color: '#10B981', fontWeight: 800, cursor: 'pointer' }}>All Present</button>
                <button type="button" onClick={() => setAll('A')} style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.1)', color: '#F43F5E', fontWeight: 800, cursor: 'pointer' }}>All Absent</button>
                <button type="button" onClick={() => setAll('L')} style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid rgba(245,158,11,0.25)', background: 'rgba(245,158,11,0.1)', color: '#F59E0B', fontWeight: 800, cursor: 'pointer' }}>All Late</button>
              </div>
              <div style={{ display: 'grid', gap: 8 }}>
                {students.map(s => (
                  <div key={s._id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ minWidth: 200 }}>
                      <div style={{ color: 'var(--text)', fontWeight: 800, fontSize: 13 }}>{s.full_name}</div>
                      <div style={{ color: 'var(--text3)', fontSize: 12 }}>{s.usn}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {['P', 'A', 'L'].map(v => (
                        <button key={v} type="button" onClick={() => setStatusById(prev => ({ ...prev, [s._id]: v }))} style={{ width: 36, height: 30, borderRadius: 8, border: '1px solid var(--border)', background: statusById[s._id] === v ? (v === 'P' ? 'rgba(16,185,129,0.2)' : v === 'A' ? 'rgba(244,63,94,0.2)' : 'rgba(245,158,11,0.2)') : 'var(--surface)', color: statusById[s._id] === v ? (v === 'P' ? '#10B981' : v === 'A' ? '#F43F5E' : '#F59E0B') : 'var(--text2)', fontWeight: 900, cursor: 'pointer' }}>{v}</button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                <button type="button" className="fac-btn fac-btn-primary" onClick={save} disabled={loading}>
                  {loading ? 'Saving…' : 'Save attendance'}
                </button>
              </div>
            </>
          )}

          <div className="fac-card" style={{ marginTop: 16, borderColor: 'rgba(148,163,184,0.35)' }}>
            <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 8 }}>Cancel class for this date</div>
            <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 10 }}>
              Use when class did not happen (holiday, strike, faculty unavailable). Students will see it as cancelled and it won&apos;t reduce their %.
            </div>
            <input className="input" placeholder="Reason (e.g. Holiday, Exam week)" value={cancelReason} onChange={e => setCancelReason(e.target.value)} style={{ marginBottom: 8 }} />
            <button type="button" className="fac-btn fac-btn-danger" onClick={cancelClass} disabled={loading || !subject}>
              Mark class cancelled
            </button>
          </div>
        </>
      )}

      {view === 'mark' && mode === 'bulk' && (
        <div className="fac-card">
          <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 12 }}>
            Template columns: <b>usn</b>, <b>status</b> (P/A/L). Subject, semester, and date come from the selectors above.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <button type="button" className="fac-btn fac-btn-ghost" onClick={downloadTemplate}>⬇ Download template</button>
          </div>
          <div
            className={`fac-upload-zone ${file ? 'drag' : ''}`}
            onClick={() => document.getElementById('attendance-file')?.click()}
          >
            <input id="attendance-file" type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={e => setFile(e.target.files?.[0] || null)} />
            <div style={{ fontSize: 32 }}>📊</div>
            <div style={{ fontWeight: 700, color: 'var(--text)' }}>{file ? file.name : 'Drop Excel/CSV or click to browse'}</div>
          </div>
          <button type="button" className="fac-btn fac-btn-primary" style={{ marginTop: 14 }} disabled={loading} onClick={uploadExcel}>
            {loading ? 'Uploading…' : 'Upload attendance from file'}
          </button>
        </div>
      )}

      {view === 'history' && (
        <div style={{ display: 'grid', gridTemplateColumns: selectedSession ? '1fr 1fr' : '1fr', gap: 14 }}>
          <div style={{ display: 'grid', gap: 8 }}>
            {sessions.length === 0 && !loading && (
              <div className="fac-card" style={{ color: 'var(--text3)', fontSize: 13 }}>No sessions yet for {subject} — mark or cancel a class first.</div>
            )}
            {sessions.map(s => {
              const b = sessionBadge(s)
              const d = new Date(s.date).toLocaleDateString()
              const attendanceRate = s.total_students > 0 
                ? Math.round((s.present_count / s.total_students) * 100) 
                : 0
              return (
                <button
                  key={s._id}
                  type="button"
                  className="fac-card"
                  style={{ textAlign: 'left', cursor: 'pointer', border: selectedSession?._id === s._id ? '2px solid var(--accent)' : undefined }}
                  onClick={() => openSession(s)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontWeight: 800, color: 'var(--text)' }}>{d}</div>
                    <span style={{ fontSize: 11, fontWeight: 800, padding: '4px 8px', borderRadius: 8, background: b.bg, color: b.color }}>{b.label}</span>
                  </div>
                  {s.session_type === 'regular' ? (
                    <>
                      <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 6 }}>
                        P {s.present_count} · A {s.absent_count} · L {s.late_count} · Total {s.total_students}
                        {s.topic ? ` · ${s.topic}` : ''}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>
                        Attendance: {attendanceRate}%
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 6 }}>{s.cancel_reason || 'Cancelled'}</div>
                  )}
                  {s.session_type === 'cancelled' && (
                    <button
                      type="button"
                      className="fac-btn fac-btn-ghost"
                      style={{ marginTop: 8 }}
                      onClick={e => { e.stopPropagation(); reopenSession(s) }}
                    >
                      Reopen & mark later
                    </button>
                  )}
                </button>
              )
            })}
          </div>

          {selectedSession && (
            <div className="fac-card">
              <div style={{ fontWeight: 800, marginBottom: 8 }}>
                {new Date(selectedSession.date).toLocaleDateString()} — {selectedSession.subject}
              </div>
              {selectedSession.session_type === 'cancelled' ? (
                <p style={{ fontSize: 13, color: 'var(--text2)' }}>{selectedSession.cancel_reason}</p>
              ) : sheetEntries.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text3)' }}>No student records (counts only: P {selectedSession.present_count})</p>
              ) : (
                <>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 12 }}>
                    {sheetEntries.length} students · P {sheetEntries.filter(e => e.status === 'P').length} · A {sheetEntries.filter(e => e.status === 'A').length} · L {sheetEntries.filter(e => e.status === 'L').length}
                  </div>
                  <div style={{ display: 'grid', gap: 6, maxHeight: 400, overflow: 'auto' }}>
                    {sheetEntries.map(e => (
                      <div key={e._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, padding: '8px 10px', background: 'var(--surface)', borderRadius: 8, border: '1px solid var(--border)' }}>
                        <div>
                          <span style={{ fontWeight: 700, color: 'var(--text)' }}>{e.student_id?.full_name}</span>
                          <span style={{ color: 'var(--text3)', marginLeft: 8 }}>({e.student_id?.usn})</span>
                        </div>
                        <span style={{ fontWeight: 900, padding: '4px 8px', borderRadius: 6, background: e.status === 'P' ? 'rgba(16,185,129,0.15)' : e.status === 'A' ? 'rgba(244,63,94,0.15)' : 'rgba(245,158,11,0.15)', color: e.status === 'P' ? '#10B981' : e.status === 'A' ? '#F43F5E' : '#F59E0B' }}>{e.status}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
