import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

function daysLeft(date) {
  const now = new Date()
  const d = new Date(date)
  const diff = Math.ceil((d - now) / (1000 * 60 * 60 * 24))
  return diff
}

export default function Events() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [events, setEvents] = useState([])
  const [busyId, setBusyId] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/events', { headers })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to load events')
      setEvents(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const register = async (id) => {
    setBusyId(id)
    try {
      const res = await fetch(`/api/events/${id}/register`, {
        method: 'POST',
        headers,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Registration failed')
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusyId('')
    }
  }

  if (loading) return <div style={{ minHeight: 220, display: 'grid', placeItems: 'center', color: 'var(--text3)' }}>Loading events...</div>

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>🎉 Events</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Register for upcoming department events.</div>
      </div>

      {error && <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>❌ {error}</div>}

      {events.length === 0 ? (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 24, textAlign: 'center', color: 'var(--text3)' }}>No events available</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 14 }}>
          {events.map((ev, i) => {
            const left = daysLeft(ev.date)
            const mine = (ev.registered_students || []).some(x => String(x) === String(localStorage.getItem('id')))
            return (
              <div key={ev._id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, overflow: 'hidden', animation: `fadeUp 0.4s ${i * 60}ms ease both` }}>
                {ev.poster_url ? <img src={ev.poster_url} alt={ev.title} style={{ width: '100%', height: 170, objectFit: 'cover' }} /> : <div style={{ height: 120, display: 'grid', placeItems: 'center', color: 'var(--text3)', background: 'var(--surface2)' }}>No poster</div>}
                <div style={{ padding: 16 }}>
                  <div style={{ fontFamily: 'Outfit', fontWeight: 900, color: 'var(--text)', fontSize: 16, marginBottom: 8 }}>{ev.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.55, marginBottom: 10 }}>{ev.description}</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                    <span className="chip chip-blue">{new Date(ev.date).toLocaleDateString()}</span>
                    <span className="chip chip-violet">{ev.venue || 'Venue TBA'}</span>
                    <span className={`chip ${left <= 3 ? 'chip-rose' : 'chip-green'}`}>{left >= 0 ? `${left} days left` : 'Ended'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button disabled={mine || busyId === ev._id} onClick={() => register(ev._id)} style={{ padding: '10px 14px', borderRadius: 12, border: 'none', background: mine ? 'rgba(16,185,129,0.16)' : 'linear-gradient(135deg,#10B981,#06B6D4)', color: mine ? '#10B981' : '#fff', fontWeight: 900, cursor: mine ? 'default' : 'pointer' }}>
                      {mine ? 'Registered' : busyId === ev._id ? 'Registering...' : 'Register'}
                    </button>
                    {ev.registration_link && <button onClick={() => window.open(ev.registration_link, '_blank', 'noopener,noreferrer')} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text2)', fontWeight: 700, cursor: 'pointer' }}>External Link</button>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

