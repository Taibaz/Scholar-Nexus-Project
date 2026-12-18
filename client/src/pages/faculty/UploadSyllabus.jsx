import { useState } from 'react'
import { useFacultyOptions } from '../../hooks/useFacultyOptions'

export default function UploadSyllabus() {
  const { subjects, semesters } = useFacultyOptions()
  const [form, setForm] = useState({ semester: '', subject: '', academic_year: '', file_url: '', file_name: '' })
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const update = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async () => {
    if (!form.semester || !form.subject || !form.academic_year || (!form.file_url && !file)) {
      setError('Please fill all required fields')
      return
    }
    setLoading(true)
    setSuccess('')
    setError('')
    try {
      const body = new FormData()
      body.append('semester', Number(form.semester))
      body.append('subject', form.subject)
      body.append('academic_year', form.academic_year)
      if (form.file_url) body.append('file_url', form.file_url)
      if (form.file_name) body.append('file_name', form.file_name)
      if (file) body.append('file', file)
      const res = await fetch('/api/syllabus', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        body,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Upload failed')
      setSuccess('Syllabus uploaded successfully')
      setForm({ semester: '', subject: '', academic_year: '', file_url: '', file_name: '' })
      setFile(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 620 }}>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, padding: 24 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 20, fontWeight: 900, color: 'var(--text)', marginBottom: 4 }}>📗 Upload Syllabus</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 16 }}>Upload subject syllabus for students.</div>
        {error && <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>❌ {error}</div>}
        {success && <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(16,185,129,0.25)', background: 'rgba(16,185,129,0.08)', color: '#34d399', fontSize: 13 }}>✅ {success}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <select className="input" value={form.semester} onChange={update('semester')}><option value="">Semester</option>{semesters.map(s => <option key={s} value={s}>Semester {s}</option>)}</select>
          <input className="input" placeholder="Academic year (e.g. 2025-26)" value={form.academic_year} onChange={update('academic_year')} />
          <select className="input" value={form.subject} onChange={update('subject')} style={{ gridColumn: '1 / -1' }}><option value="">Subject</option>{subjects.map(s => <option key={s} value={s}>{s}</option>)}</select>
          <input className="input" placeholder="File URL (optional if local file selected)" value={form.file_url} onChange={update('file_url')} style={{ gridColumn: '1 / -1' }} />
          <input className="input" type="file" accept="*/*" onChange={e => setFile(e.target.files?.[0] || null)} style={{ gridColumn: '1 / -1' }} />
          <input className="input" placeholder="File name (optional)" value={form.file_name} onChange={update('file_name')} style={{ gridColumn: '1 / -1' }} />
        </div>

        <button onClick={submit} disabled={loading} style={{ marginTop: 14, width: '100%', padding: '12px 14px', borderRadius: 12, border: 'none', background: loading ? 'var(--surface2)' : 'linear-gradient(135deg,#4F8EF7,#06B6D4)', color: loading ? 'var(--text3)' : '#fff', fontWeight: 900, cursor: loading ? 'not-allowed' : 'pointer' }}>
          {loading ? 'Uploading...' : 'Upload Syllabus'}
        </button>
      </div>
    </div>
  )
}

