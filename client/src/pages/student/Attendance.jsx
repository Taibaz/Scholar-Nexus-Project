import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

function pctFrom({ present, late, total }) {
  if (!total) return 0
  return ((present + late * 0.5) / total) * 100
}

function band(pct) {
  if (pct >= 75) return { label: 'Eligible', color: '#10B981', bg: 'rgba(16,185,129,0.10)', border: 'rgba(16,185,129,0.22)' }
  if (pct >= 65) return { label: 'At Risk', color: '#F59E0B', bg: 'rgba(245,158,11,0.10)', border: 'rgba(245,158,11,0.22)' }
  return { label: 'Not Eligible', color: '#F43F5E', bg: 'rgba(244,63,94,0.10)', border: 'rgba(244,63,94,0.22)' }
}

function Spinner({ label = 'Loading…', color = '#10B981' }) {
  return (
    <div style={{ minHeight: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <div style={{ width: 34, height: 34, border: '3px solid var(--border)', borderTopColor: color, borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ fontSize: 13, color: 'var(--text3)' }}>{label}</div>
    </div>
  )
}

export default function Attendance() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const semester = Number(user?.semester || localStorage.getItem('semester') || 0)
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rows, setRows] = useState([])
  const [openSubject, setOpenSubject] = useState('')
  const [details, setDetails] = useState({})
  const [detailsLoading, setDetailsLoading] = useState('')

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch('/api/attendance/my', { headers })
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load attendance')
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
  }, [headers])

  const overall = useMemo(() => {
    const list = rows.map(r => {
      const pct = pctFrom(r)
      return { ...r, pct }
    })
    const anyBelow75 = list.some(r => r.pct < 75)
    return { anyBelow75, list }
  }, [rows])

  const loadSubject = async (subject) => {
    if (details[subject]) return
    setDetailsLoading(subject)
    try {
      const res = await fetch(`/api/attendance/my/${encodeURIComponent(subject)}`, { headers })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load history')
      const records = Array.isArray(data) ? data : (data.records || [])
      const cancelled = data.cancelled_dates || {}
      const merged = [
        ...records,
        ...Object.entries(cancelled).map(([iso, reason]) => ({
          _id: `cancel-${iso}`,
          date: iso,
          status: '—',
          cancelled: true,
          reason,
        })),
      ].sort((a, b) => new Date(a.date) - new Date(b.date))
      setDetails(prev => ({ ...prev, [subject]: merged }))
    } finally {
      setDetailsLoading('')
    }
  }

  if (loading) return <Spinner label="Loading attendance..." />

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>🧾 Attendance</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>75% rule applied (Late = 0.5).</div>
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>
          ❌ {error}
        </div>
      )}

      {overall.anyBelow75 && (
        <div style={{ marginBottom: 14, padding: '12px 14px', borderRadius: 14, border: '1px solid rgba(245,158,11,0.25)', background: 'rgba(245,158,11,0.10)', color: '#F59E0B', fontSize: 13, fontWeight: 800 }}>
          ⚠️ Warning: You are below 75% in one or more subjects.
        </div>
      )}

      {overall.list.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18 }}>
          <div style={{ fontSize: 48, marginBottom: 10 }}>🗓️</div>
          <div style={{ fontFamily: 'Outfit', fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>No attendance records</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>Your faculty hasn’t marked attendance yet.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {overall.list.map((r, i) => {
            const pct = r.pct
            const b = band(pct)
            const open = openSubject === r.subject
            return (
              <div key={r.subject} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, overflow: 'hidden', animation: `fadeUp 0.4s ${i * 70}ms ease both` }}>
                <div style={{ padding: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 16, color: 'var(--text)', marginBottom: 6 }}>{r.subject}</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <span className="chip chip-green">P {r.present}</span>
                        <span className="chip chip-amber">L {r.late}</span>
                        <span className="chip chip-rose">A {r.absent}</span>
                        <span className="chip chip-blue">Total {r.total}</span>
                        {r.cancelled_days > 0 && <span className="chip" style={{ background: 'rgba(148,163,184,0.12)', color: '#94A3B8' }}>Cancelled {r.cancelled_days}</span>}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ padding: '6px 12px', borderRadius: 999, background: b.bg, border: `1px solid ${b.border}`, color: b.color, fontWeight: 900, fontSize: 12 }}>
                        {pct.toFixed(1)}% · {b.label}
                      </span>
                      <button
                        onClick={async () => {
                          const next = open ? '' : r.subject
                          setOpenSubject(next)
                          if (next) await loadSubject(next)
                        }}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 12,
                          border: '1px solid var(--border)',
                          background: open ? 'rgba(6,182,212,0.10)' : 'rgba(255,255,255,0.02)',
                          color: open ? '#06B6D4' : 'var(--text2)',
                          fontWeight: 900,
                          cursor: 'pointer',
                          transition: 'all 0.25s',
                        }}
                      >
                        {open ? 'Hide history' : 'View history'}
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: 12 }}>
                    <div style={{ height: 10, borderRadius: 999, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: `linear-gradient(135deg,${b.color},${b.color}88)`, transition: 'width 0.35s cubic-bezier(0.4,0,0.2,1)' }} />
                    </div>
                  </div>
                </div>

                {open && (
                  <div style={{ borderTop: '1px solid var(--border)', padding: 14, background: 'rgba(255,255,255,0.02)' }}>
                    {detailsLoading === r.subject ? (
                      <div style={{ fontSize: 13, color: 'var(--text3)' }}>Loading history…</div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 10 }}>
                        {(details[r.subject] || []).map((d) => (
                          <div key={d._id} style={{ padding: 10, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)' }}>
                            <div style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 900, marginBottom: 6 }}>
                              {new Date(d.date).toLocaleDateString()}
                            </div>
                            {d.cancelled ? (
                              <div style={{ fontSize: 12, color: '#94A3B8', fontWeight: 800 }}>Class cancelled · {d.reason}</div>
                            ) : (
                              <div style={{ fontSize: 12, color: 'var(--text3)' }}>Status: <b style={{ color: d.status === 'P' ? '#10B981' : d.status === 'L' ? '#F59E0B' : '#F43F5E' }}>{d.status}</b></div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

