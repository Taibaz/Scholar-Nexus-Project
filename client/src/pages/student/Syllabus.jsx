import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

function Spinner({ label = 'Loading syllabus...', color = '#06B6D4' }) {
  return (
    <div style={{ minHeight: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <div style={{ width: 34, height: 34, border: '3px solid var(--border)', borderTopColor: color, borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ fontSize: 13, color: 'var(--text3)' }}>{label}</div>
    </div>
  )
}

function resolveFileUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `${url.startsWith('/') ? '' : '/'}${url}`
}

export default function Syllabus() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const semester = Number(user?.semester || localStorage.getItem('semester') || 0)
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [subject, setSubject] = useState('All')

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`/api/syllabus?semester=${semester}`, { headers })
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load syllabus')
        if (!mounted) return
        setItems(Array.isArray(data) ? data : [])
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

  const subjects = useMemo(() => ['All', ...Array.from(new Set(items.map(i => i.subject))).sort()], [items])
  const filtered = useMemo(() => (subject === 'All' ? items : items.filter(i => i.subject === subject)), [items, subject])

  if (loading) return <Spinner />

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>📗 Syllabus</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Semester {semester} syllabus by subject.</div>
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>
          ❌ {error}
        </div>
      )}

      <div style={{ maxWidth: 280, marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Subject</div>
        <select className="input" value={subject} onChange={e => setSubject(e.target.value)}>
          {subjects.map(s => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18 }}>
          <div style={{ fontSize: 48, marginBottom: 10 }}>📘</div>
          <div style={{ fontFamily: 'Outfit', fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>No syllabus found</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>Faculty has not uploaded syllabus yet.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 14 }}>
          {filtered.map((syl, i) => (
            <div key={syl._id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 18, animation: `fadeUp 0.4s ${i * 70}ms ease both` }}>
              <div style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 16, color: 'var(--text)', marginBottom: 8 }}>{syl.subject}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                <span className="chip chip-blue">Semester {syl.semester}</span>
                <span className="chip chip-violet">{syl.academic_year}</span>
              </div>
              <button
                onClick={() => window.open(resolveFileUrl(syl.file_url), '_blank', 'noopener,noreferrer')}
                style={{ padding: '10px 14px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#06B6D4,#4F8EF7)', color: '#fff', fontWeight: 900, cursor: 'pointer' }}
              >
                Download
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

