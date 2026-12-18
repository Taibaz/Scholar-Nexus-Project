import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { apiFetch, authHeaders } from '../../utils/api'

export default function MyUploads() {
  const token = useAuth().user?.token || localStorage.getItem('token')
  const [tab, setTab] = useState('notes')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rows, setRows] = useState([])

  const tabs = [
    { id: 'notes', label: 'Notes' },
    { id: 'pyq', label: 'PYQ' },
    { id: 'syllabus', label: 'Syllabus' },
  ]

  const resolveFileUrl = (url) => {
    if (!url) return '#'
    if (url.startsWith('http://') || url.startsWith('https://')) return url
    // Handle local uploads - prepend server URL if it's a relative path
    const serverUrl = window.location.origin === 'http://localhost:5173' || window.location.origin === 'http://127.0.0.1:5173'
      ? 'http://localhost:5000'
      : window.location.origin
    return url.startsWith('/') ? `${serverUrl}${url}` : `${serverUrl}/${url}`
  }

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await apiFetch(`/api/faculty/uploads/${tab}`, {
        headers: authHeaders(token, false),
      })
      setRows(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e.message)
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [tab])

  const remove = async (id) => {
    if (!confirm('Delete this upload permanently?')) return
    try {
      await apiFetch(`/api/${tab}/${id}`, {
        method: 'DELETE',
        headers: authHeaders(token, false),
      })
      setRows(prev => prev.filter(r => r._id !== id))
    } catch (e) {
      setError(e.message)
    }
  }

  const getFileIcon = (tab) => {
    switch(tab) {
      case 'notes': return '📚'
      case 'pyq': return '📋'
      case 'syllabus': return '📗'
      default: return '📄'
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>📁 My Uploads</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>View, open, or delete your uploaded materials.</div>
      </div>

      <div className="fac-tabs">
        {tabs.map(t => (
          <button key={t.id} type="button" className={`fac-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="fac-alert-err">{error}</div>}

      {loading ? (
        <div className="fac-card" style={{ textAlign: 'center', color: 'var(--text3)', padding: 40 }}>Loading…</div>
      ) : rows.length === 0 ? (
        <div className="fac-card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>📂</div>
          <div style={{ fontWeight: 800, color: 'var(--text)' }}>No {tab} uploaded yet</div>
          <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 8 }}>Upload from Notes / PYQ / Syllabus tabs, then refresh here.</div>
          <button type="button" className="fac-btn fac-btn-ghost" style={{ marginTop: 12 }} onClick={load}>Refresh</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {rows.map(r => (
            <div key={r._id} className="fac-card" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ fontSize: 32 }}>{getFileIcon(tab)}</div>
                <div>
                  <div style={{ fontWeight: 800, color: 'var(--text)', fontSize: 15 }}>{r.title || r.subject}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>
                    {[r.subject && `📘 ${r.subject}`, r.module && `Mod ${r.module}`, r.year, r.exam_type, r.academic_year, r.semester && `Sem ${r.semester}`].filter(Boolean).join(' · ')}
                  </div>
                  {r.file_name && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>📎 {r.file_name}</div>}
                  {r.ai_summary && <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 8, fontStyle: 'italic' }}>🤖 {r.ai_summary.slice(0, 120)}…</div>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button type="button" className="fac-btn fac-btn-ghost" onClick={() => window.open(resolveFileUrl(r.file_url), '_blank')} disabled={!r.file_url}>
                  {r.file_url ? '📂 Open' : 'No file'}
                </button>
                <button type="button" className="fac-btn fac-btn-danger" onClick={() => remove(r._id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
