import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

const API_BASE_URL = 'http://localhost:5000'

function resolveFileUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  if (url.startsWith('/')) return `${API_BASE_URL}${url}`
  return `${API_BASE_URL}/${url}`
}

export default function PYQAnalysis() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const semester = Number(user?.semester || localStorage.getItem('semester') || 0)
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [loading, setLoading] = useState(false)
  const [loadingSubjects, setLoadingSubjects] = useState(true)
  const [error, setError] = useState('')
  const [subjects, setSubjects] = useState([])
  const [selectedSubject, setSelectedSubject] = useState('')
  const [pyqCount, setPyqCount] = useState(0)
  const [pyqs, setPyqs] = useState([])
  const [analysis, setAnalysis] = useState(null)
  const [cached, setCached] = useState(false)

  // Load subjects
  const loadSubjects = async () => {
    console.log('PYQAnalysis - loadSubjects called, semester:', semester)
    if (!semester) return
    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/pyq/subjects?semester=${semester}`, { headers })
      const data = await res.json()
      console.log('PYQAnalysis - subjects loaded:', data)
      if (Array.isArray(data)) {
        setSubjects(data)
        if (data.length > 0) setSelectedSubject(data[0])
      }
    } catch (e) {
      console.error('PYQAnalysis - Load subjects error:', e)
    } finally {
      setLoadingSubjects(false)
    }
  }

  // Load PYQ count and list when subject changes
  useEffect(() => {
    console.log('PYQAnalysis - selectedSubject changed:', selectedSubject)
    if (!selectedSubject || !semester) {
      setPyqCount(0)
      setPyqs([])
      return
    }
    const loadCountAndList = async () => {
      try {
        console.log('PYQAnalysis - loading count and list for:', semester, selectedSubject)
        const [countRes, listRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/ai/pyq/count?semester=${semester}&subject=${encodeURIComponent(selectedSubject)}`, { headers }),
          fetch(`${API_BASE_URL}/api/ai/pyq/list?semester=${semester}&subject=${encodeURIComponent(selectedSubject)}`, { headers })
        ])
        const countData = await countRes.json()
        const listData = await listRes.json()
        console.log('PYQAnalysis - countData:', countData, 'listData:', listData)
        setPyqCount(countData.count || 0)
        setPyqs(Array.isArray(listData) ? listData : [])
      } catch (e) {
        console.error('PYQAnalysis - Load count/list error:', e)
        setPyqCount(0)
        setPyqs([])
      }
    }
    loadCountAndList()
  }, [selectedSubject, semester])

  useEffect(() => {
    loadSubjects()
  }, [])

  const handleAnalyze = async () => {
    console.log('PYQAnalysis - handleAnalyze called for subject:', selectedSubject)
    if (!selectedSubject) {
      setError('Please select a subject first')
      return
    }
    setLoading(true)
    setError('')
    setAnalysis(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/pyq-analysis`, {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ semester, subject: selectedSubject })
      })
      const data = await res.json()
      console.log('PYQAnalysis - analyze response:', data)
      if (!res.ok) throw new Error(data.message || 'Failed to analyze PYQ')
      setAnalysis(data.analysis)
      setCached(data.cached || false)
    } catch (e) {
      console.error('PYQAnalysis - Analyze error:', e)
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const renderList = (title, items, icon) => (
    <div className="card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <span style={{ fontSize: '24px' }}>{icon}</span>
        <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '18px', color: 'var(--text)', margin: 0 }}>{title}</h3>
      </div>
      <ul style={{ listStyle: 'disc', margin: '0 0 0 20px', padding: 0, display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text2)', fontSize: '14px', lineHeight: '1.6' }}>
        {Array.isArray(items) ? items.map((item, i) => (
          <li key={i}>{typeof item === 'string' ? item : JSON.stringify(item)}</li>
        )) : [JSON.stringify(items)].map((item, i) => <li key={i}>{item}</li>)}
      </ul>
    </div>
  )

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <div style={{ fontFamily: 'Outfit', fontSize: '22px', fontWeight: 900, color: 'var(--text)' }}>📊 PYQ Analysis</div>
        <div style={{ fontSize: '13px', color: 'var(--text3)', marginTop: '4px' }}>Analyze all uploaded previous year question papers for your subjects</div>
      </div>

      {error && <div style={{ marginBottom: '12px', padding: '10px 14px', borderRadius: '12px', border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: '13px' }}>❌ {error}</div>}

      {/* Controls */}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '18px', padding: '20px', marginBottom: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '16px', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text)', marginBottom: '8px', fontSize: '14px' }}>Select Subject</label>
            {loadingSubjects ? (
              <div style={{ height: '42px', display: 'flex', alignItems: 'center', color: 'var(--text3)', fontSize: '13px' }}>Loading...</div>
            ) : (
              <select
                className="input"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
              >
                {subjects.length === 0 ? (
                  <option value="">No subjects with PYQs</option>
                ) : (
                  subjects.map(s => <option key={s} value={s}>{s}</option>)
                )}
              </select>
            )}
          </div>
          <div>
            <label style={{ display: 'block', fontFamily: 'Outfit', fontWeight: 700, color: 'var(--text)', marginBottom: '8px', fontSize: '14px' }}>Available PYQ Papers</label>
            <div style={{ height: '42px', display: 'flex', alignItems: 'center', padding: '0 16px', background: 'var(--bg)', borderRadius: '10px', color: 'var(--text2)', fontSize: '14px', fontWeight: 600 }}>
              📄 {pyqCount} {pyqCount === 1 ? 'paper' : 'papers'}
            </div>
          </div>
          <button
            disabled={loading || !selectedSubject || pyqCount === 0}
            onClick={handleAnalyze}
            style={{
              padding: '12px 20px',
              borderRadius: '12px',
              border: 'none',
              background: 'linear-gradient(135deg,#A855F7,#6366F1)',
              color: '#fff',
              fontWeight: 900,
              cursor: loading || !selectedSubject || pyqCount === 0 ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s',
              boxShadow: '0 4px 12px rgba(100,116,139,0.3)'
            }}
          >
            {loading ? '🔍 Analyzing...' : '📊 Analyze'}
          </button>
        </div>

        {/* Uploaded PYQ Filenames List */}
        {pyqs.length > 0 && (
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
            <h4 style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '14px', color: 'var(--text)', margin: '0 0 8px 0' }}>📁 Uploaded PYQ Papers:</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(250px,1fr))', gap: '8px' }}>
              {pyqs.map(pyq => (
                <div key={pyq._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', background: 'var(--bg)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '16px' }}>📄</span>
                  <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <div style={{ fontSize: '13px', color: 'var(--text)', fontWeight: 600 }}>{pyq.title}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text3)' }}>{pyq.year} · {pyq.exam_type}</div>
                  </div>
                  <button
                    onClick={() => window.open(resolveFileUrl(pyq.file_url), '_blank', 'noopener,noreferrer')}
                    style={{ padding: '4px 8px', border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--surface)', color: 'var(--text2)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Download
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Analysis Results */}
      {analysis && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          {cached && <div style={{ marginBottom: '12px', padding: '10px 14px', borderRadius: '12px', border: '1px solid rgba(79,142,247,0.25)', background: 'rgba(79,142,247,0.08)', color: '#4f8ef7', fontSize: '13px' }}>💾 Using cached analysis</div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: '20px' }}>
            <style>{`
              @keyframes fadeIn {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
              }
            `}</style>

            {/* Frequently Asked Topics */}
            {analysis.frequently_asked_topics && renderList('Frequently Asked Topics', analysis.frequently_asked_topics, '🔥')}

            {/* Repeated Units */}
            {analysis.repeated_units && renderList('Repeated Units', analysis.repeated_units, '📚')}

            {/* Important Questions */}
            {analysis.important_questions && renderList('Important Questions', analysis.important_questions, '❓')}

            {/* Preparation Focus Areas */}
            {analysis.preparation_focus_areas && renderList('Preparation Focus Areas', analysis.preparation_focus_areas, '🎯')}

            {/* Exam Trend */}
            {analysis.exam_trend && (
              <div className="card" style={{ padding: '20px', gridColumn: '1 / -1' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                  <span style={{ fontSize: '24px' }}>📈</span>
                  <h3 style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: '18px', color: 'var(--text)', margin: 0 }}>Exam Trend</h3>
                </div>
                <p style={{ color: 'var(--text2)', fontSize: '14px', lineHeight: '1.6', margin: 0 }}>
                  {typeof analysis.exam_trend === 'string' ? analysis.exam_trend : JSON.stringify(analysis.exam_trend)}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
