import { useEffect, useMemo, useState } from 'react'
import { useFacultyOptions } from '../../hooks/useFacultyOptions'
import { apiFetch, authHeaders } from '../../utils/api'

const TEST_TYPES = ['Test 1', 'Test 2', 'Assignment', 'Internal']

function Alert({ type, children }) {
  if (!children) return null
  return <div className={type === 'ok' ? 'fac-alert-ok' : 'fac-alert-err'}>{children}</div>
}

export default function EnterMarks() {
  const { subjects, semesters, token } = useFacultyOptions()
  const headers = useMemo(() => ({
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }), [token])

  const [tab, setTab] = useState('manual')
  const [subject, setSubject] = useState(subjects[0] || '')
  const [semester, setSemester] = useState(semesters[0] || 1)
  const [testType, setTestType] = useState(TEST_TYPES[0])
  const [maxMarks, setMaxMarks] = useState(20)
  const [rows, setRows] = useState([])
  const [marksById, setMarksById] = useState({})
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [file, setFile] = useState(null)
  const [publishOnSave, setPublishOnSave] = useState(false)

  useEffect(() => {
    if (subjects.length && !subjects.includes(subject)) setSubject(subjects[0])
    if (semesters.length && !semesters.includes(semester)) setSemester(semesters[0])
  }, [subjects, semesters])

  const loadGrid = async () => {
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const q = new URLSearchParams({ subject, semester: String(semester), test_type: testType })
      const data = await apiFetch(`/api/marks/grid?${q}`, { headers: authHeaders(token, false) })
      setRows(data.marks || [])
      const base = {}
      ;(data.marks || []).forEach(m => {
        base[m.student_id] = m.marks_obtained != null ? String(m.marks_obtained) : ''
      })
      setMarksById(base)
      if (data.marks?.[0]?.max_marks) setMaxMarks(data.marks[0].max_marks)
      setMessage(`Loaded ${data.marks?.length || 0} students`)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const saveBulk = async (publish = publishOnSave) => {
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const entries = rows
        .map(r => {
          const v = marksById[r.student_id]
          if (v === '' || v == null) return null
          return { student_id: r.student_id, marks_obtained: Number(v) }
        })
        .filter(Boolean)
      if (!entries.length) throw new Error('Enter marks for at least one student')

      const res = await fetch('/api/marks/bulk', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          subject,
          semester: Number(semester),
          test_type: testType,
          max_marks: Number(maxMarks),
          entries,
          publish,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Save failed')
      setMessage(data.message + (data.errors?.length ? ` (${data.skipped} skipped)` : ''))
      await loadGrid()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const uploadExcel = async () => {
    if (!file) return setError('Choose an Excel/CSV file')
    if (!subject) return setError('Please select a subject')
    if (!semester) return setError('Please select a semester')
    if (!testType) return setError('Please select a test type')
    if (!maxMarks || maxMarks < 1) return setError('Please enter valid max marks')
    
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('subject', subject)
      fd.append('semester', String(semester))
      fd.append('test_type', testType)
      fd.append('max_marks', String(maxMarks))
      fd.append('publish', String(publishOnSave))
      const res = await fetch('/api/marks/bulk-file', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Upload failed')
      
      let msg = data.message
      if (data.errors && data.errors.length > 0) {
        msg += `. ${data.errors.length} errors: `
        msg += data.errors.slice(0, 5).map(e => `Row ${e.row}: ${e.message}`).join('; ')
        if (data.errors.length > 5) msg += `... and ${data.errors.length - 5} more`
      }
      if (data.skipped > 0) {
        msg += `. ${data.skipped} entries skipped.`
      }
      
      setMessage(msg)
      setFile(null)
      setTab('manual')
      await loadGrid()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const downloadTemplate = async () => {
    try {
      const res = await fetch('/api/marks/template', { headers: { Authorization: `Bearer ${token}` } })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'marks_template.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Could not download template')
    }
  }

  const publish = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/marks/publish/${encodeURIComponent(subject)}/${encodeURIComponent(testType)}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Publish failed')
      setMessage('Marks published — students can now see them')
      await loadGrid()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const unpublish = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/marks/unpublish/${encodeURIComponent(subject)}/${encodeURIComponent(testType)}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed')
      setMessage(data.message)
      await loadGrid()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const publishedCount = rows.filter(r => r.published).length

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>📝 Marks</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>
          Enter manually, bulk Excel upload, save draft, then publish for students.
        </div>
      </div>

      <Alert type="err">{error}</Alert>
      <Alert type="ok">{message}</Alert>

      <div className="fac-tabs">
        {[
          { id: 'manual', label: 'Manual entry' },
          { id: 'bulk', label: 'Bulk Excel' },
        ].map(t => (
          <button key={t.id} type="button" className={`fac-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="fac-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10 }}>
          <select className="input" value={subject} onChange={e => setSubject(e.target.value)}>
            {subjects.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="input" value={semester} onChange={e => setSemester(Number(e.target.value))}>
            {semesters.map(s => <option key={s} value={s}>Sem {s}</option>)}
          </select>
          <select className="input" value={testType} onChange={e => setTestType(e.target.value)}>
            {TEST_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <input className="input" type="number" min={1} value={maxMarks} onChange={e => setMaxMarks(e.target.value)} placeholder="Max marks" />
        </div>
        {tab === 'manual' && (
          <button type="button" className="fac-btn fac-btn-primary" style={{ marginTop: 12 }} disabled={loading} onClick={loadGrid}>
            {loading ? 'Loading…' : 'Load students'}
          </button>
        )}
      </div>

      {tab === 'bulk' && (
        <div className="fac-card">
          <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 12 }}>
            Template columns: <b>usn</b>, <b>marks_obtained</b>. Subject, semester, test type and max marks come from the selectors above.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <button type="button" className="fac-btn fac-btn-ghost" onClick={downloadTemplate}>⬇ Download template</button>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text2)' }}>
              <input type="checkbox" checked={publishOnSave} onChange={e => setPublishOnSave(e.target.checked)} />
              Publish immediately after upload
            </label>
          </div>
          <div
            className={`fac-upload-zone ${file ? 'drag' : ''}`}
            onClick={() => document.getElementById('marks-file')?.click()}
          >
            <input id="marks-file" type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={e => setFile(e.target.files?.[0] || null)} />
            <div style={{ fontSize: 32 }}>📊</div>
            <div style={{ fontWeight: 700, color: 'var(--text)' }}>{file ? file.name : 'Drop Excel/CSV or click to browse'}</div>
          </div>
          <button type="button" className="fac-btn fac-btn-primary" style={{ marginTop: 14 }} disabled={loading} onClick={uploadExcel}>
            {loading ? 'Uploading…' : 'Upload marks from file'}
          </button>
        </div>
      )}

      {tab === 'manual' && rows.length > 0 && (
        <>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' }}>
            <span className="chip chip-violet">{publishedCount} published</span>
            <span className="chip chip-blue">{rows.length} students</span>
          </div>
          <div className="fac-table-wrap">
            <table className="fac-table">
              <thead>
                <tr>
                  <th>USN</th>
                  <th>Name</th>
                  <th>Marks / {maxMarks}</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.student_id}>
                    <td>{r.usn}</td>
                    <td style={{ fontWeight: 700, color: 'var(--text)' }}>{r.full_name}</td>
                    <td>
                      <input
                        className="input"
                        type="number"
                        min={0}
                        max={maxMarks}
                        value={marksById[r.student_id] ?? ''}
                        onChange={e => setMarksById(prev => ({ ...prev, [r.student_id]: e.target.value }))}
                        style={{ maxWidth: 100 }}
                      />
                    </td>
                    <td>
                      {r.published ? <span className="chip chip-green">Published</span> : <span className="chip chip-amber">Draft</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
            <button type="button" className="fac-btn fac-btn-primary" disabled={loading} onClick={() => saveBulk(false)}>
              Save draft
            </button>
            <button type="button" className="fac-btn fac-btn-ghost" disabled={loading} onClick={publish}>
              Publish to students
            </button>
            <button type="button" className="fac-btn fac-btn-danger" disabled={loading} onClick={unpublish}>
              Unpublish
            </button>
          </div>
        </>
      )}
    </div>
  )
}
