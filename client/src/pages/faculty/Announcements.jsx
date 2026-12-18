import { useEffect, useState } from 'react'
import { useFacultyOptions } from '../../hooks/useFacultyOptions'
import { apiFetch, authHeaders } from '../../utils/api'

export default function FacultyAnnouncements() {
  const { semesters, token } = useFacultyOptions()
  const [form, setForm] = useState({ title: '', body: '', target_semester: '' })
  const [history, setHistory] = useState([])
  const [loadErr, setLoadErr] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const load = async () => {
    setLoadErr('')
    try {
      const data = await apiFetch('/api/faculty/announcements', {
        headers: authHeaders(token, false),
      })
      setHistory(Array.isArray(data) ? data : [])
    } catch (e) {
      setLoadErr(e.message)
      setHistory([])
    }
  }

  useEffect(() => { load() }, [])

  const post = async () => {
    if (!form.title || !form.body) return setErr('Title and body are required')
    setLoading(true)
    setMsg('')
    setErr('')
    try {
      await apiFetch('/api/faculty/announcements', {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          ...form,
          target_semester: form.target_semester ? Number(form.target_semester) : undefined,
        }),
      })
      setMsg('Announcement posted successfully')
      setForm({ title: '', body: '', target_semester: '' })
      await load()
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  const remove = async (id) => {
    if (!confirm('Delete this announcement?')) return
    try {
      await apiFetch(`/api/faculty/announcements/${id}`, {
        method: 'DELETE',
        headers: authHeaders(token, false),
      })
      setHistory(prev => prev.filter(h => h._id !== id))
    } catch (e) {
      setErr(e.message)
    }
  }

  return (
    <div style={{ maxWidth: 800 }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>📢 Announcements</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>Post updates for your semesters or all BCA students.</div>
      </div>

      {loadErr && <div className="fac-alert-err">{loadErr}</div>}
      {err && <div className="fac-alert-err">{err}</div>}
      {msg && <div className="fac-alert-ok">{msg}</div>}

      <div className="fac-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'grid', gap: 10 }}>
          <input className="input" placeholder="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
          <textarea className="input" rows={5} placeholder="Message for students…" value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} />
          <select className="input" value={form.target_semester} onChange={e => setForm(f => ({ ...f, target_semester: e.target.value }))}>
            <option value="">All semesters</option>
            {semesters.map(s => <option key={s} value={s}>Semester {s} only</option>)}
          </select>
          <button type="button" className="fac-btn fac-btn-primary" style={{ justifySelf: 'start' }} disabled={loading} onClick={post}>
            {loading ? 'Posting…' : 'Post announcement'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 16, color: 'var(--text)' }}>Your recent posts</div>
        <button type="button" className="fac-btn fac-btn-ghost" onClick={load}>Refresh</button>
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        {history.length === 0 && !loadErr && (
          <div className="fac-card" style={{ color: 'var(--text3)', fontSize: 13 }}>No announcements yet.</div>
        )}
        {history.map(r => (
          <div key={r._id} className="fac-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 6 }}>{r.title}</div>
              <button type="button" className="fac-btn fac-btn-danger" style={{ padding: '4px 10px', fontSize: 11 }} onClick={() => remove(r._id)}>Delete</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, margin: 0 }}>{r.body}</p>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 10 }}>
              {new Date(r.createdAt).toLocaleString()}
              {r.target_semester ? ` · Sem ${r.target_semester}` : ' · All students'}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
