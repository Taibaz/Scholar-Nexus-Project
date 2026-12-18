import { useEffect, useState, useMemo } from 'react'
import { useAuth } from '../../context/AuthContext'

function daysLeft(date) {
  const now = new Date()
  const d = new Date(date)
  const diff = Math.ceil((d - now) / (1000 * 60 * 60 * 24))
  return diff
}

export default function Scholarships() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [scholarships, setScholarships] = useState([])
  const [myApplications, setMyApplications] = useState([])
  const [tab, setTab] = useState('available')
  const [busyId, setBusyId] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [sRes, aRes] = await Promise.all([
        fetch('/api/scholarships', { headers }),
        fetch('/api/scholarships/my', { headers }),
      ])
      
      if (!sRes.ok) {
        const err = await sRes.json()
        throw new Error(err.message || 'Failed to load scholarships')
      }
      if (!aRes.ok) {
        const err = await aRes.json()
        throw new Error(err.message || 'Failed to load applications')
      }
      
      const s = await sRes.json()
      const a = await aRes.json()
      setScholarships(Array.isArray(s) ? s : [])
      setMyApplications(Array.isArray(a) ? a : [])
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const apply = async (id) => {
    setBusyId(id)
    try {
      await fetch(`/api/scholarships/${id}/apply`, {
        method: 'POST',
        headers,
      })
      await load()
    } catch (e) {
      alert(e.message)
    } finally {
      setBusyId('')
    }
  }

  const isApplied = (scholarshipId) => {
    return myApplications.some(a => String(a.scholarship_id._id || a.scholarship_id) === String(scholarshipId))
  }

  const getApplication = (scholarshipId) => {
    return myApplications.find(a => String(a.scholarship_id._id || a.scholarship_id) === String(scholarshipId))
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved': return 'var(--green)'
      case 'Rejected': return 'var(--red)'
      case 'Under Review': return 'var(--amber)'
      default: return 'var(--text2)'
    }
  }

  if (loading) return <div style={{ minHeight: 220, display: 'grid', placeItems: 'center', color: 'var(--text3)' }}>Loading scholarships...</div>

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>🎓 Scholarships</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Apply for scholarships and track your applications.</div>
      </div>

      {error && <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>❌ {error}</div>}

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button onClick={() => setTab('available')} style={{ padding: '8px 16px', borderRadius: 12, border: tab === 'available' ? 'none' : '1px solid var(--border)', background: tab === 'available' ? 'linear-gradient(135deg,#4F8EF7,#A855F7)' : 'var(--surface)', color: tab === 'available' ? '#fff' : 'var(--text)', fontWeight: 700, cursor: 'pointer' }}>Available</button>
        <button onClick={() => setTab('my')} style={{ padding: '8px 16px', borderRadius: 12, border: tab === 'my' ? 'none' : '1px solid var(--border)', background: tab === 'my' ? 'linear-gradient(135deg,#4F8EF7,#A855F7)' : 'var(--surface)', color: tab === 'my' ? '#fff' : 'var(--text)', fontWeight: 700, cursor: 'pointer' }}>My Applications</button>
      </div>

      {tab === 'available' && (
        scholarships.length === 0 ? (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 24, textAlign: 'center', color: 'var(--text3)' }}>No scholarships available at the moment.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 14 }}>
            {scholarships.map((s, i) => {
              const dl = daysLeft(s.last_date)
              const applied = isApplied(s._id)
              const app = getApplication(s._id)
              return (
                <div key={s._id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, overflow: 'hidden', animation: `fadeUp 0.4s ${i * 60}ms ease both` }}>
                  <div style={{ padding: 16 }}>
                    <div style={{ fontFamily: 'Outfit', fontWeight: 900, color: 'var(--text)', fontSize: 18, marginBottom: 8 }}>{s.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 12 }}>{s.description}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                      <span className="chip chip-blue">Provider: {s.provider}</span>
                      <span className="chip chip-green">₹{s.amount.toLocaleString()}</span>
                      <span className={dl <= 3 ? 'chip chip-rose' : 'chip chip-amber'}>{dl >= 0 ? `${dl} days left` : 'Closed'}</span>
                    </div>
                    {s.eligibility && <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 12 }}>📋 {s.eligibility}</div>}
                    <div style={{ display: 'flex', gap: 8 }}>
                      {s.apply_link && <button onClick={() => window.open(s.apply_link, '_blank', 'noopener,noreferrer')} style={{ padding: '10px 14px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text2)', fontWeight: 700, cursor: 'pointer' }}>Open Apply Link</button>}
                      <button disabled={applied || busyId === s._id || dl < 0} onClick={() => apply(s._id)} style={{ padding: '10px 14px', borderRadius: 12, border: 'none', background: applied ? 'rgba(16,185,129,0.16)' : 'linear-gradient(135deg,#10B981,#06B6D4)', color: applied ? '#10B981' : '#fff', fontWeight: 900, cursor: (applied || dl < 0) ? 'default' : 'pointer' }}>
                        {applied ? `Applied - ${app?.status}` : busyId === s._id ? 'Applying...' : 'Apply Now'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      )}

      {tab === 'my' && (
        myApplications.length === 0 ? (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 24, textAlign: 'center', color: 'var(--text3)' }}>You haven't applied for any scholarships yet.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 14 }}>
            {myApplications.map((app, i) => {
              const s = app.scholarship_id
              return (
                <div key={app._id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, overflow: 'hidden', animation: `fadeUp 0.4s ${i * 60}ms ease both` }}>
                  <div style={{ padding: 16 }}>
                    <div style={{ fontFamily: 'Outfit', fontWeight: 900, color: 'var(--text)', fontSize: 18, marginBottom: 8 }}>{s.name}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                      <span className="chip chip-blue">Provider: {s.provider}</span>
                      <span className="chip chip-green">₹{s.amount.toLocaleString()}</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 13, color: 'var(--text3)' }}>Status:</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: getStatusColor(app.status) }}>{app.status}</span>
                      </div>
                      {app.amount_received > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 13, color: 'var(--text3)' }}>Amount Received:</span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--green)' }}>₹{app.amount_received.toLocaleString()}</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 13, color: 'var(--text3)' }}>Applied On:</span>
                        <span style={{ fontSize: 13, color: 'var(--text2)' }}>{new Date(app.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      )}
    </div>
  )
}
