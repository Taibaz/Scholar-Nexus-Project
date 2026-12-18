import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

const EXAM_TYPES = ['All', 'External', 'Internal']

function Spinner({ label = 'Loading…', color = '#10B981' }) {
  return (
    <div style={{ minHeight: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <div style={{ width: 34, height: 34, border: '3px solid var(--border)', borderTopColor: color, borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ fontSize: 13, color: 'var(--text3)' }}>{label}</div>
    </div>
  )
}

const API_BASE_URL = 'http://localhost:5000'

function resolveFileUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  if (url.startsWith('/')) return `${API_BASE_URL}${url}`
  return `${API_BASE_URL}/${url}`
}

function Card({ item, delay = 0 }) {
  const [show, setShow] = useState(false)
  const [hov, setHov] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShow(true), delay)
    return () => clearTimeout(t)
  }, [delay])

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 18,
        padding: 18,
        opacity: show ? 1 : 0,
        transform: show ? (hov ? 'translateY(-6px) scale(1.01)' : 'translateY(0)') : 'translateY(16px)',
        transition: 'all 0.45s cubic-bezier(0.34,1.56,0.64,1)',
        boxShadow: hov ? '0 16px 40px rgba(0,0,0,0.15)' : 'none',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(135deg,#10B981,#06B6D4)' }} />
      <div style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 16, color: 'var(--text)', marginBottom: 10 }}>{item.title}</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <span className="chip chip-blue">📘 {item.subject}</span>
        <span className="chip chip-green">🗓️ {item.year}</span>
        <span className="chip chip-violet">🧾 {item.exam_type}</span>
      </div>
      <button
        onClick={() => window.open(resolveFileUrl(item.file_url), '_blank', 'noopener,noreferrer')}
        style={{
          padding: '10px 14px',
          borderRadius: 12,
          border: 'none',
          background: 'linear-gradient(135deg,#10B981,#06B6D4)',
          color: '#fff',
          fontWeight: 900,
          cursor: 'pointer',
          boxShadow: '0 10px 26px rgba(16,185,129,0.22)',
          transition: 'all 0.25s cubic-bezier(0.34,1.56,0.64,1)',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.transform = 'translateY(-2px)'
          e.currentTarget.style.boxShadow = '0 16px 34px rgba(16,185,129,0.32)'
        }}
        onMouseLeave={e => {
          e.currentTarget.style.transform = 'translateY(0)'
          e.currentTarget.style.boxShadow = '0 10px 26px rgba(16,185,129,0.22)'
        }}
      >
        Download
      </button>
    </div>
  )
}

export default function PYQ() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const semester = Number(user?.semester || localStorage.getItem('semester') || 0)
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [filters, setFilters] = useState({ subject: 'All', year: 'All', exam_type: 'All' })

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`${API_BASE_URL}/api/pyq?semester=${semester}`, { headers })
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load PYQ')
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
  const years = useMemo(() => ['All', ...Array.from(new Set(items.map(i => i.year))).sort()], [items])

  const filtered = useMemo(() => {
    return items.filter(i => {
      if (filters.subject !== 'All' && i.subject !== filters.subject) return false
      if (filters.year !== 'All' && i.year !== filters.year) return false
      if (filters.exam_type !== 'All' && i.exam_type !== filters.exam_type) return false
      return true
    })
  }, [items, filters])

  if (loading) return <Spinner label="Loading PYQ papers..." />

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>📋 PYQ Papers</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Previous year question papers for Semester {semester}.</div>
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>
          ❌ {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Subject</div>
          <select className="input" value={filters.subject} onChange={e => setFilters(f => ({ ...f, subject: e.target.value }))}>
            {subjects.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Year</div>
          <select className="input" value={filters.year} onChange={e => setFilters(f => ({ ...f, year: e.target.value }))}>
            {years.map(y => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Exam type</div>
          <select className="input" value={filters.exam_type} onChange={e => setFilters(f => ({ ...f, exam_type: e.target.value }))}>
            {EXAM_TYPES.map(t => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18 }}>
          <div style={{ fontSize: 48, marginBottom: 10 }}>📄</div>
          <div style={{ fontFamily: 'Outfit', fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>No PYQ found</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>Try changing filters.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 14 }}>
          {filtered.map((it, i) => (
            <Card key={it._id} item={it} delay={i * 70} />
          ))}
        </div>
      )}

      <style>{`
        @media(max-width:768px){
          div[style*="grid-template-columns: 1fr 1fr 1fr"]{ grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}

