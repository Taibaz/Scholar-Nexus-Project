import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

function Spinner({ label = 'Loading…', color = '#4F8EF7' }) {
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

function NoteCard({ note, onDownload, delay = 0 }) {
  const [show, setShow] = useState(false)
  const [open, setOpen] = useState(false)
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
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(135deg,#4F8EF7,#A855F7)' }} />

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: 'Outfit', fontSize: 16, fontWeight: 900, color: 'var(--text)', marginBottom: 8, lineHeight: 1.2 }}>
            {note.title}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="chip chip-blue">📘 {note.subject}</span>
            <span className="chip chip-violet">📦 Module {note.module}</span>
            <span className="chip chip-green">⬇️ {note.downloads || 0}</span>
          </div>
        </div>

        <button
          onClick={() => onDownload(note)}
          style={{
            padding: '10px 14px',
            borderRadius: 12,
            border: 'none',
            background: 'linear-gradient(135deg,#4F8EF7,#A855F7)',
            color: '#fff',
            fontWeight: 900,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            boxShadow: '0 10px 26px rgba(79,142,247,0.25)',
            transition: 'all 0.25s cubic-bezier(0.34,1.56,0.64,1)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.transform = 'translateY(-2px)'
            e.currentTarget.style.boxShadow = '0 16px 34px rgba(79,142,247,0.35)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.transform = 'translateY(0)'
            e.currentTarget.style.boxShadow = '0 10px 26px rgba(79,142,247,0.25)'
          }}
        >
          Download
        </button>
      </div>

      <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
        <button
          onClick={() => setOpen(o => !o)}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: open ? 'rgba(168,85,247,0.10)' : 'rgba(255,255,255,0.02)',
            color: open ? '#A855F7' : 'var(--text2)',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            transition: 'all 0.25s',
          }}
        >
          <span>🤖 AI Summary</span>
          <span style={{ opacity: 0.75 }}>{open ? '▲' : '▼'}</span>
        </button>

        {open && (
          <div style={{ marginTop: 10, fontSize: 13, color: 'var(--text2)', lineHeight: 1.65, background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.16)', borderRadius: 12, padding: 12, animation: 'fadeUp 0.35s ease both' }}>
            {note.ai_summary ? note.ai_summary : 'No AI summary available yet.'}
          </div>
        )}
      </div>
    </div>
  )
}

export default function Notes() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const semester = Number(user?.semester || localStorage.getItem('semester') || 0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notes, setNotes] = useState([])
  const [subjects, setSubjects] = useState([])

  const [filters, setFilters] = useState({ subject: 'All', module: 'All', q: '' })
  const [downloading, setDownloading] = useState('')

  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const subRes = await fetch(`/api/notes/subjects/${semester}`, { headers })
        const subJson = await subRes.json()
        if (subRes.ok && Array.isArray(subJson)) setSubjects(['All', ...subJson])

        const res = await fetch(`/api/notes?semester=${semester}`, { headers })
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load notes')
        if (!mounted) return
        setNotes(Array.isArray(data) ? data : [])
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

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    return notes.filter(n => {
      if (filters.subject !== 'All' && n.subject !== filters.subject) return false
      if (filters.module !== 'All' && Number(n.module) !== Number(filters.module)) return false
      if (q && !String(n.title || '').toLowerCase().includes(q)) return false
      return true
    })
  }, [notes, filters])

  const download = async (note) => {
    try {
      setDownloading(note._id)
      await fetch(`/api/notes/${note._id}/download`, {
        method: 'PATCH',
        headers,
      })
      setNotes(prev => prev.map(n => (n._id === note._id ? { ...n, downloads: (n.downloads || 0) + 1 } : n)))
    } finally {
      setDownloading('')
      window.open(resolveFileUrl(note.file_url), '_blank', 'noopener,noreferrer')
    }
  }

  if (loading) return <Spinner label="Loading notes..." />

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>📚 Notes</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Semester {semester} notes with AI summaries.</div>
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
            {(subjects.length ? subjects : ['All']).map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Module</div>
          <select className="input" value={filters.module} onChange={e => setFilters(f => ({ ...f, module: e.target.value }))}>
            <option value="All">All</option>
            {[1, 2, 3, 4, 5].map(m => (
              <option key={m} value={m}>
                Module {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Search</div>
          <input className="input" placeholder="Search by title…" value={filters.q} onChange={e => setFilters(f => ({ ...f, q: e.target.value }))} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18 }}>
          <div style={{ fontSize: 48, marginBottom: 10 }}>📭</div>
          <div style={{ fontFamily: 'Outfit', fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>No notes found</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>Try changing filters or search.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 14 }}>
          {filtered.map((n, i) => (
            <div key={n._id} style={{ position: 'relative' }}>
              {downloading === n._id && (
                <div style={{ position: 'absolute', inset: 0, borderRadius: 18, background: 'rgba(0,0,0,0.25)', zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(8px)' }}>
                  <div style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(15,23,41,0.75)', border: '1px solid var(--border)', color: 'var(--text2)', fontSize: 13, fontWeight: 800 }}>
                    Opening download…
                  </div>
                </div>
              )}
              <NoteCard note={n} onDownload={download} delay={i * 70} />
            </div>
          ))}
        </div>
      )}

      <style>{`
        @media(max-width:768px){
          .input { font-size: 14px; }
          div[style*="grid-template-columns: 1fr 1fr 1fr"]{ grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  )
}

