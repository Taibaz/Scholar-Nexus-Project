import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'

function Spinner({ label = 'Loading…', color = '#A855F7' }) {
  return (
    <div style={{ minHeight: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <div style={{ width: 34, height: 34, border: '3px solid var(--border)', borderTopColor: color, borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ fontSize: 13, color: 'var(--text3)' }}>{label}</div>
    </div>
  )
}

// BCA grading points mapper
function getGrade(pct) {
  if (pct >= 90) return { label: 'O', points: 10, color: '#10B981', text: 'Outstanding' }
  if (pct >= 80) return { label: 'A+', points: 9, color: '#06B6D4', text: 'Excellent' }
  if (pct >= 70) return { label: 'A', points: 8, color: '#4F8EF7', text: 'Very Good' }
  if (pct >= 60) return { label: 'B+', points: 7, color: '#A855F7', text: 'Good' }
  if (pct >= 50) return { label: 'B', points: 6, color: '#F59E0B', text: 'Above Average' }
  if (pct >= 40) return { label: 'C', points: 5, color: '#E11D48', text: 'Pass' }
  return { label: 'F', points: 0, color: '#EF4444', text: 'Fail' }
}

export default function Marks() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const semester = Number(user?.semester || localStorage.getItem('semester') || 0)
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rows, setRows] = useState([])
  const [selectedSubjectPredict, setSelectedSubjectPredict] = useState('')
  const [predictMarks, setPredictMarks] = useState(85)
  const [showPredictor, setShowPredictor] = useState(false)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch('/api/marks/my', { headers })
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load marks')
        if (!mounted) return
        setRows(Array.isArray(data) ? data : [])
      } catch (e) {
        if (mounted) setError(e.message)
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [headers])

  const bySubject = useMemo(() => {
    const map = new Map()
    for (const r of rows) {
      const key = r.subject
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(r)
    }
    const out = Array.from(map.entries()).map(([subject, items]) => {
      const totalObt = items.reduce((s, x) => s + Number(x.marks_obtained || 0), 0)
      const totalMax = items.reduce((s, x) => s + Number(x.max_marks || 0), 0)
      const percentage = totalMax ? (totalObt / totalMax) * 100 : 0
      return { subject, items, totalObt, totalMax, percentage }
    })
    return out.sort((a, b) => a.subject.localeCompare(b.subject))
  }, [rows])

  // Dynamic state for predicted future tests
  const [predictedGrades, setPredictedGrades] = useState({})

  useEffect(() => {
    if (bySubject.length > 0) {
      const initial = {}
      bySubject.forEach(s => {
        initial[s.subject] = s.percentage ? Math.round(s.percentage) : 75
      })
      setPredictedGrades(initial)
    }
  }, [bySubject])

  const estimatedGPA = useMemo(() => {
    const keys = Object.keys(predictedGrades)
    if (keys.length === 0) return 0
    let totalPoints = 0
    keys.forEach(k => {
      const pct = predictedGrades[k]
      totalPoints += getGrade(pct).points
    })
    return (totalPoints / keys.length).toFixed(2)
  }, [predictedGrades])

  const averagePercentage = useMemo(() => {
    if (bySubject.length === 0) return 0
    const total = bySubject.reduce((s, x) => s + x.percentage, 0)
    return total / bySubject.length
  }, [bySubject])

  if (loading) return <Spinner label="Loading published marks..." />

  return (
    <div>
      <div style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>📝 Subject Marks</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>View test grades and estimate semester exam outcomes.</div>
        </div>
        
        {bySubject.length > 0 && (
          <button
            onClick={() => setShowPredictor(s => !s)}
            style={{
              padding: '10px 16px',
              borderRadius: 12,
              border: 'none',
              background: 'linear-gradient(135deg, #A855F7, #4F8EF7)',
              color: '#fff',
              fontWeight: 900,
              cursor: 'pointer',
              boxShadow: '0 8px 20px rgba(168,85,247,0.25)',
              transition: 'all 0.25s'
            }}
          >
            {showPredictor ? '📊 View Real Marks' : '🔮 SGPA Grade Predictor'}
          </button>
        )}
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>
          ❌ {error}
        </div>
      )}

      {bySubject.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18 }}>
          <div style={{ fontSize: 48, marginBottom: 10 }}>📊</div>
          <div style={{ fontFamily: 'Outfit', fontSize: 18, fontWeight: 800, color: 'var(--text)' }}>No marks published yet</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>Marks will appear after faculty publishes internal assessment reports.</div>
        </div>
      ) : showPredictor ? (
        /* INTERACTIVE GPA PREDICTOR */
        <div style={{ animation: 'fadeUp 0.4s ease both' }}>
          <div style={{
            background: 'linear-gradient(135deg, rgba(168,85,247,0.12) 0%, rgba(79,142,247,0.04) 100%)',
            border: '1px solid rgba(168,85,247,0.22)',
            borderRadius: 20,
            padding: '24px',
            marginBottom: 24,
            backdropFilter: 'blur(12px)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, alignItems: 'center', marginBottom: 20 }}>
              <div>
                <h3 style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 18, color: '#fff', margin: 0 }}>🔮 Interactive Grade & GPA Forecaster</h3>
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 4, margin: 0 }}>Drag sliders to forecast upcoming marks and predict your final Semester Grade Points (SGPA).</p>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px 20px', borderRadius: 14, textAlign: 'center' }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#A855F7', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Predicted SGPA</div>
                <div style={{ fontSize: 32, fontWeight: 900, fontFamily: 'Outfit', color: '#fff', marginTop: 2 }}>{estimatedGPA} / 10</div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              {bySubject.map(s => {
                const curVal = predictedGrades[s.subject] || 0
                const grade = getGrade(curVal)
                return (
                  <div key={s.subject} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 16, padding: '16px 18px', display: 'grid', gridTemplateColumns: '1.2fr 1.5fr auto', gap: 14, alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13, color: '#fff' }}>{s.subject}</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>Current Score: {s.percentage.toFixed(1)}%</div>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>0%</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={curVal}
                        onChange={e => setPredictedGrades(prev => ({ ...prev, [s.subject]: Number(e.target.value) }))}
                        style={{ flex: 1, accentColor: '#A855F7', cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>100%</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, justifySelf: 'end' }}>
                      <span style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 14, color: '#fff', width: 40, textAlign: 'right' }}>{curVal}%</span>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: 8,
                        background: `${grade.color}15`,
                        border: `1px solid ${grade.color}30`,
                        color: grade.color,
                        fontWeight: 900,
                        fontSize: 12,
                        minWidth: 44,
                        textAlign: 'center'
                      }}>
                        {grade.label} ({grade.points} pts)
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        /* STANDARD DETAILED MARKS DISPLAY */
        <div>
          {/* Performance Summary Banner */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 24 }}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ fontSize: 30, background: 'rgba(79,142,247,0.1)', padding: 8, borderRadius: 12 }}>📈</div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.04em' }}>Aggregate Average</div>
                <div style={{ fontSize: 24, fontWeight: 900, fontFamily: 'Outfit', color: 'var(--text)', marginTop: 2 }}>{averagePercentage.toFixed(1)}%</div>
              </div>
            </div>
            
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 18, display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ fontSize: 30, background: 'rgba(16,185,129,0.1)', padding: 8, borderRadius: 12 }}>🎓</div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.04em' }}>Standing Grade</div>
                <div style={{ fontSize: 24, fontWeight: 900, fontFamily: 'Outfit', color: getGrade(averagePercentage).color, marginTop: 2 }}>
                  {getGrade(averagePercentage).label} ({getGrade(averagePercentage).text})
                </div>
              </div>
            </div>
          </div>

          {/* Cards */}
          <div style={{ display: 'grid', gap: 16 }}>
            {bySubject.map((s, i) => {
              const grade = getGrade(s.percentage)
              return (
                <div key={s.subject} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, overflow: 'hidden', animation: `fadeUp 0.4s ${i * 70}ms ease both` }}>
                  <div style={{ height: 4, background: `linear-gradient(135deg, ${grade.color}, ${grade.color}88)` }} />
                  <div style={{ padding: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
                      <div>
                        <div style={{ fontFamily: 'Outfit', fontSize: 17, fontWeight: 900, color: 'var(--text)', marginBottom: 6 }}>{s.subject}</div>
                        <div style={{ fontSize: 13, color: 'var(--text2)' }}>
                          Total Score: <b style={{ color: 'var(--text)' }}>{s.totalObt}</b> / <b style={{ color: 'var(--text3)' }}>{s.totalMax}</b> Max
                        </div>
                      </div>
                      
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span style={{
                          padding: '6px 12px',
                          borderRadius: 100,
                          background: `${grade.color}12`,
                          border: `1px solid ${grade.color}25`,
                          color: grade.color,
                          fontWeight: 900,
                          fontSize: 12
                        }}>
                          Grade {grade.label} ({s.percentage.toFixed(1)}%)
                        </span>
                        <span className="chip chip-violet">Sem {semester}</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ height: 8, borderRadius: 999, background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', overflow: 'hidden', marginBottom: 16 }}>
                      <div style={{ width: `${s.percentage}%`, height: '100%', background: `linear-gradient(135deg, ${grade.color}, ${grade.color}aa)`, transition: 'width 0.4s ease' }} />
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
                        <thead>
                          <tr>
                            {['Assessment / Test type', 'Marks Obtained', 'Max Weight', 'Success Rate'].map(h => (
                              <th key={h} style={{ textAlign: 'left', fontSize: 11, color: 'var(--text3)', fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {s.items
                            .sort((a, b) => String(a.test_type).localeCompare(String(b.test_type)))
                            .map(r => {
                              const p = r.max_marks ? (Number(r.marks_obtained) / Number(r.max_marks)) * 100 : 0
                              const subGrade = getGrade(p)
                              return (
                                <tr key={r._id}>
                                  <td style={{ padding: '10px 10px', fontSize: 13, color: 'var(--text)', fontWeight: 700, borderBottom: '1px solid var(--border)' }}>
                                    {r.test_type}
                                  </td>
                                  <td style={{ padding: '10px 10px', fontSize: 13, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>{r.marks_obtained}</td>
                                  <td style={{ padding: '10px 10px', fontSize: 13, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>{r.max_marks}</td>
                                  <td style={{ padding: '10px 10px', fontSize: 13, color: subGrade.color, fontWeight: 900, borderBottom: '1px solid var(--border)' }}>
                                    {p.toFixed(1)}% ({subGrade.label})
                                  </td>
                                </tr>
                              )
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
      
      {/* Dynamic inline styles for slider */}
      <style>{`
        input[type="range"]::-webkit-slider-thumb {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #A855F7;
          box-shadow: 0 0 10px rgba(168,85,247,0.5);
          cursor: pointer;
        }
      `}</style>
    </div>
  )
}

