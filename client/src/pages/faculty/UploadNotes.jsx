import { useState } from 'react'
import { useFacultyOptions } from '../../hooks/useFacultyOptions'

const MODULES = [1, 2, 3, 4, 5]

export default function UploadNotes() {
  const { subjects, semesters } = useFacultyOptions()
  const [form, setForm]       = useState({ semester:'', subject:'', module:'', title:'', file_url:'', file_name:'' })
  const [file, setFile]       = useState(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError]     = useState('')

  const update = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async () => {
    if (!form.semester || !form.subject || !form.module || !form.title || (!form.file_url && !file))
      return setError('Please fill all required fields (file URL or local file)')
    setLoading(true); setError(''); setSuccess('')
    try {
      const body = new FormData()
      body.append('semester', Number(form.semester))
      body.append('subject', form.subject)
      body.append('module', Number(form.module))
      body.append('title', form.title)
      if (form.file_url) body.append('file_url', form.file_url)
      if (form.file_name) body.append('file_name', form.file_name)
      if (file) body.append('file', file)
      const res = await fetch('/api/notes', {
        method:'POST',
        headers: { Authorization:`Bearer ${localStorage.getItem('token')}` },
        body,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message)
      setSuccess('Note uploaded successfully! Students can now download it.')
      setForm({ semester:'', subject:'', module:'', title:'', file_url:'', file_name:'' })
      setFile(null)
    } catch(err) { setError(err.message) }
    setLoading(false)
  }

  const inputStyle = { width:'100%', padding:'11px 14px', background:'var(--input-bg)', border:'1.5px solid var(--border)', borderRadius:10, color:'var(--text)', fontSize:13, outline:'none', fontFamily:'Plus Jakarta Sans', transition:'border-color 0.2s', boxSizing:'border-box' }
  const labelStyle = { display:'block', fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:7 }

  return (
    <div style={{ maxWidth:600 }}>
      <style>{`
        @keyframes cardIn { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        .upload-input:focus { border-color: #A855F7 !important; box-shadow: 0 0 0 4px rgba(168,85,247,0.1) !important; }
      `}</style>

      <div style={{ background:'var(--surface)', border:'1px solid var(--border)', borderRadius:20, padding:'32px', animation:'cardIn 0.4s ease both', boxShadow:'0 8px 32px rgba(0,0,0,0.08)' }}>
        <div style={{ height:4, borderRadius:4, background:'linear-gradient(135deg,#A855F7,#06B6D4)', marginBottom:28 }} />

        <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:28 }}>
          <div style={{ width:52, height:52, borderRadius:16, background:'rgba(168,85,247,0.1)', border:'1px solid rgba(168,85,247,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24 }}>📚</div>
          <div>
            <div style={{ fontFamily:'Outfit', fontSize:20, fontWeight:900, color:'var(--text)' }}>Upload Notes</div>
            <div style={{ fontSize:13, color:'var(--text2)' }}>Add notes for students to download</div>
          </div>
        </div>

        {error   && <div style={{ background:'rgba(244,63,94,0.08)', border:'1px solid rgba(244,63,94,0.25)', borderRadius:10, padding:'10px 14px', fontSize:13, color:'#f87171', marginBottom:16 }}>❌ {error}</div>}
        {success && <div style={{ background:'rgba(16,185,129,0.08)', border:'1px solid rgba(16,185,129,0.25)', borderRadius:10, padding:'10px 14px', fontSize:13, color:'#34d399', marginBottom:16 }}>✅ {success}</div>}

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 16px' }}>
          {/* Semester */}
          <div style={{ marginBottom:16 }}>
            <label style={labelStyle}>Semester *</label>
            <select className="upload-input" style={inputStyle} value={form.semester} onChange={update('semester')}>
              <option value="">Select</option>
              {semesters.map(s => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>

          {/* Module */}
          <div style={{ marginBottom:16 }}>
            <label style={labelStyle}>Module *</label>
            <select className="upload-input" style={inputStyle} value={form.module} onChange={update('module')}>
              <option value="">Select</option>
              {MODULES.map(m => <option key={m} value={m}>Module {m}</option>)}
            </select>
          </div>

          {/* Subject */}
          <div style={{ marginBottom:16, gridColumn:'1 / -1' }}>
            <label style={labelStyle}>Subject *</label>
            <select className="upload-input" style={inputStyle} value={form.subject} onChange={update('subject')}>
              <option value="">Select Subject</option>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Title */}
          <div style={{ marginBottom:16, gridColumn:'1 / -1' }}>
            <label style={labelStyle}>Note Title *</label>
            <input className="upload-input" style={inputStyle} type="text" placeholder="e.g. Introduction to ER Diagrams" value={form.title} onChange={update('title')} />
          </div>

          {/* File URL */}
          <div style={{ marginBottom:16, gridColumn:'1 / -1' }}>
            <label style={labelStyle}>File URL (optional if local file selected)</label>
            <input className="upload-input" style={inputStyle} type="url" placeholder="https://drive.google.com/..." value={form.file_url} onChange={update('file_url')} />
          </div>

          {/* Local file picker */}
          <div style={{ marginBottom:16, gridColumn:'1 / -1' }}>
            <label style={labelStyle}>Upload from device (any format)</label>
            <input className="upload-input" style={inputStyle} type="file" accept="*/*" onChange={e => setFile(e.target.files?.[0] || null)} />
          </div>

          {/* File Name */}
          <div style={{ marginBottom:24, gridColumn:'1 / -1' }}>
            <label style={labelStyle}>File Name <span style={{ color:'var(--text3)', fontWeight:400, textTransform:'none' }}>(optional)</span></label>
            <input className="upload-input" style={inputStyle} type="text" placeholder="DBMS_Module1.pdf" value={form.file_name} onChange={update('file_name')} />
          </div>
        </div>

        <div style={{ background:'rgba(168,85,247,0.06)', border:'1px solid rgba(168,85,247,0.15)', borderRadius:10, padding:'12px 16px', marginBottom:24, fontSize:12, color:'var(--text2)', lineHeight:1.6 }}>
          💡 <strong>Tip:</strong> You can either provide a direct file URL or choose a file from your device (any document format).
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{ width:'100%', padding:'14px', background: loading ? 'var(--surface2)' : 'linear-gradient(135deg,#A855F7,#06B6D4)', color: loading ? 'var(--text3)' : '#fff', border:'none', borderRadius:12, fontSize:16, fontWeight:700, fontFamily:'Outfit', cursor: loading?'not-allowed':'pointer', transition:'all 0.3s', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow: loading ? 'none' : '0 4px 20px rgba(168,85,247,0.3)' }}
          onMouseEnter={e => { if(!loading){ e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 8px 28px rgba(168,85,247,0.45)' }}}
          onMouseLeave={e => { e.currentTarget.style.transform='translateY(0)'; e.currentTarget.style.boxShadow=loading?'none':'0 4px 20px rgba(168,85,247,0.3)' }}
        >
          {loading ? (
            <><span style={{ width:16, height:16, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', display:'inline-block', animation:'spin 0.7s linear infinite' }} /> Uploading...</>
          ) : '📤 Upload Note'}
        </button>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  )
}