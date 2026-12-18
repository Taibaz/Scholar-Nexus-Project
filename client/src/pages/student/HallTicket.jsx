import { useEffect, useMemo, useState } from 'react'
import { jsPDF } from 'jspdf'
import { useAuth } from '../../context/AuthContext'

function calcPct(r) {
  if (!r.total) return 0
  return ((r.present + r.late * 0.5) / r.total) * 100
}

export default function HallTicket() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attendance, setAttendance] = useState([])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const aRes = await fetch('/api/attendance/my', { headers })
        const a = await aRes.json()
        if (!aRes.ok) throw new Error(a.message || 'Failed to load attendance')
        if (!mounted) return
        setAttendance(Array.isArray(a) ? a : [])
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

  const analysis = useMemo(() => {
    const rows = attendance.map(r => ({ ...r, pct: calcPct(r) }))
    const short = rows.filter(r => r.pct < 75)
    return { rows, eligible: short.length === 0 && rows.length > 0, short }
  }, [attendance])

  const downloadPdf = () => {
    const doc = new jsPDF()
    const sem = user?.semester || localStorage.getItem('semester')
    
    // Set Header Fonts
    doc.setTextColor(15, 23, 42) // Slate-900
    doc.setFont("helvetica", "bold")
    doc.setFontSize(18)
    doc.text('SHARANBASVA UNIVERSITY', 105, 18, { align: 'center' })
    
    doc.setFontSize(10)
    doc.setFont("helvetica", "normal")
    doc.setTextColor(100, 116, 139) // Slate-500
    doc.text('ESTD: 2002 | KALABURAGI - 585103, KARNATAKA', 105, 24, { align: 'center' })
    
    doc.setFontSize(12)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(79, 142, 247) // Custom Blue
    doc.text('DEPARTMENT OF COMPUTER APPLICATIONS', 105, 30, { align: 'center' })
    
    doc.setFontSize(11)
    doc.setTextColor(15, 23, 42)
    doc.text(`SEMESTER EXAMINATION HALL TICKET - SEMESTER ${sem}`, 105, 36, { align: 'center' })
    
    // Draw separator line
    doc.setDrawColor(203, 213, 225) // Slate-300
    doc.setLineWidth(0.6)
    doc.line(14, 40, 196, 40)

    // Student profile box
    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(15, 23, 42)
    doc.text("CANDIDATE DETAILS", 14, 48)
    
    // Outer border for profile details
    doc.setDrawColor(226, 232, 240)
    doc.rect(14, 52, 182, 22)
    
    doc.setFont("helvetica", "normal")
    doc.text(`Name:`, 18, 58)
    doc.setFont("helvetica", "bold")
    doc.text(`${user?.name || ''}`, 38, 58)
    
    doc.setFont("helvetica", "normal")
    doc.text(`USN:`, 18, 64)
    doc.setFont("helvetica", "bold")
    doc.text(`${user?.usn || localStorage.getItem('usn') || '-'}`, 38, 64)

    doc.setFont("helvetica", "normal")
    doc.text(`Semester:`, 18, 70)
    doc.setFont("helvetica", "bold")
    doc.text(`Semester ${sem} (BCA)`, 38, 70)

    doc.setFont("helvetica", "normal")
    doc.text(`Exam Cycle:`, 110, 58)
    doc.setFont("helvetica", "bold")
    doc.text(`MAY / JUNE 2026`, 136, 58)

    doc.setFont("helvetica", "normal")
    doc.text(`Status:`, 110, 64)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(analysis.eligible ? 16 : 244, analysis.eligible ? 185 : 63, analysis.eligible ? 129 : 94) // Green/Red
    doc.text(analysis.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE', 136, 64)

    doc.setFont("helvetica", "normal")
    doc.setTextColor(15, 23, 42)
    doc.text(`Issue Date:`, 110, 70)
    doc.setFont("helvetica", "bold")
    doc.text(`${new Date().toLocaleDateString()}`, 136, 70)

    // Attendance details grid title
    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    doc.text("ATTENDANCE SUMMARIES & SUBJECT ELIGIBILITY", 14, 82)

    // Draw table header
    doc.setFillColor(79, 142, 247) // Blue header
    doc.rect(14, 86, 182, 8, "F")
    
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(9)
    doc.text("Subject Name", 18, 91.5)
    doc.text("Present Classes", 70, 91.5)
    doc.text("Total Classes", 100, 91.5)
    doc.text("Attendance %", 130, 91.5)
    doc.text("Eligibility", 165, 91.5)

    let y = 94
    analysis.rows.forEach((r, idx) => {
      // Alternating row background colors
      if (idx % 2 === 0) {
        doc.setFillColor(248, 250, 252) // slate 50
        doc.rect(14, y, 182, 8, "F")
      }
      
      // Draw grid lines
      doc.setDrawColor(241, 245, 249)
      doc.rect(14, y, 182, 8)
      
      doc.setTextColor(51, 65, 85)
      doc.setFont("helvetica", "normal")
      doc.text(r.subject, 18, y + 5)
      
      doc.text(String(r.present), 80, y + 5, { align: 'center' })
      doc.text(String(r.total), 110, y + 5, { align: 'center' })
      doc.text(`${r.pct.toFixed(1)}%`, 142, y + 5, { align: 'center' })
      
      doc.setFont("helvetica", "bold")
      if (r.pct >= 75) {
        doc.setTextColor(16, 185, 129) // green-500
        doc.text("ELIGIBLE", 170, y + 5)
      } else {
        doc.setTextColor(244, 63, 94) // rose-500
        doc.text("NOT ELIGIBLE", 165, y + 5)
      }
      
      y += 8
    })

    // Exam rules and guidelines
    y += 8
    doc.setDrawColor(226, 232, 240)
    doc.line(14, y, 196, y)
    
    y += 6
    doc.setFont("helvetica", "bold")
    doc.setFontSize(9)
    doc.setTextColor(15, 23, 42)
    doc.text("IMPORTANT RULES FOR CANDIDATES:", 14, y)
    
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(71, 85, 105)
    
    y += 5
    doc.text("1. Candidates must carry their college identity card along with this Hall Ticket to the examination hall.", 14, y)
    y += 4
    doc.text("2. Possessing mobile phones, smartwatches, calculators, or unauthorized materials in the hall constitutes malpractice.", 14, y)
    y += 4
    doc.text("3. Candidates should report to the examination center at least 30 minutes prior to the commencement of exams.", 14, y)
    y += 4
    doc.text("4. This hall ticket is valid only if the candidate meets the minimum 75% attendance threshold in all academic subjects.", 14, y)

    // Signatures
    y += 20
    doc.setFontSize(9)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(15, 23, 42)
    doc.text("Candidate's Signature", 22, y)
    doc.text("Head of Department", 96, y)
    doc.text("Controller of Examinations", 154, y)

    doc.save(`hall-ticket-sem-${sem}-${user?.usn || 'BCA'}.pdf`)
  }

  if (loading) return <div style={{ minHeight: 220, display: 'grid', placeItems: 'center', color: 'var(--text3)' }}>Loading hall ticket data...</div>

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>🎫 Hall Ticket</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Eligibility is based on 75% attendance in all subjects.</div>
      </div>
      {error && <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>❌ {error}</div>}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18, padding: 22, position: 'relative', overflow: 'hidden' }}>
        <div style={{ height: 4, background: analysis.eligible ? 'linear-gradient(135deg,#10B981,#06B6D4)' : 'linear-gradient(135deg,#F43F5E,#F59E0B)', position: 'absolute', top: 0, left: 0, right: 0 }} />
        
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          <span className={`chip ${analysis.eligible ? 'chip-green' : 'chip-rose'}`} style={{ padding: '6px 12px', fontWeight: 900, fontSize: 12 }}>
            {analysis.eligible ? 'OVERALL ELIGIBLE' : 'OVERALL NOT ELIGIBLE'}
          </span>
          <span className="chip chip-blue" style={{ padding: '6px 12px', fontWeight: 900, fontSize: 12 }}>Sem {user?.semester || localStorage.getItem('semester')}</span>
        </div>

        {!analysis.eligible && analysis.short.length > 0 && (
          <div style={{ marginBottom: 16, padding: '12px 14px', borderRadius: 12, background: 'rgba(244,63,94,0.06)', border: '1px solid rgba(244,63,94,0.15)', color: '#f87171', fontSize: 13, fontWeight: 700 }}>
            ❌ Reason: Short attendance in {analysis.short.length} subject(s): {analysis.short.map(s => `${s.subject} (${s.pct.toFixed(1)}%)`).join(', ')}
          </div>
        )}

        <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, marginBottom: 18 }}>
          {analysis.eligible ? (
            <span>🎉 Congratulations! Your attendance in all subjects is at or above the <b>75% requirement</b>. You are eligible to download your official semester hall ticket below.</span>
          ) : (
            <span>⚠️ You have low attendance (below 75%) in one or more subjects. To be eligible for the semester examinations, you must clear your attendance shortage. Hall ticket download is locked.</span>
          )}
        </p>

        {/* Detailed Table */}
        <div style={{ overflowX: 'auto', marginBottom: 20 }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr>
                {['Subject Name', 'Present Classes', 'Total Classes', 'Attendance Percentage', 'Eligibility Status'].map(h => (
                  <th key={h} style={{ textAlign: 'left', fontSize: 11, color: 'var(--text3)', fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {analysis.rows.map(r => (
                <tr key={r.subject}>
                  <td style={{ padding: '12px 12px', fontSize: 13, color: 'var(--text)', fontWeight: 800, borderBottom: '1px solid var(--border)' }}>{r.subject}</td>
                  <td style={{ padding: '12px 12px', fontSize: 13, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>{r.present}</td>
                  <td style={{ padding: '12px 12px', fontSize: 13, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>{r.total}</td>
                  <td style={{ padding: '12px 12px', fontSize: 13, color: r.pct >= 75 ? '#10B981' : '#F43F5E', fontWeight: 900, borderBottom: '1px solid var(--border)' }}>{r.pct.toFixed(1)}%</td>
                  <td style={{ padding: '12px 12px', borderBottom: '1px solid var(--border)' }}>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: 6,
                      fontSize: 10,
                      fontWeight: 900,
                      background: r.pct >= 75 ? 'rgba(16,185,129,0.1)' : 'rgba(244,63,94,0.1)',
                      border: r.pct >= 75 ? '1px solid rgba(16,185,129,0.2)' : '1px solid rgba(244,63,94,0.2)',
                      color: r.pct >= 75 ? '#10B981' : '#F43F5E'
                    }}>
                      {r.pct >= 75 ? 'ELIGIBLE' : 'NOT ELIGIBLE'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          disabled={!analysis.eligible}
          onClick={downloadPdf}
          style={{
            padding: '12px 18px',
            borderRadius: 12,
            border: 'none',
            background: analysis.eligible ? 'linear-gradient(135deg,#10B981,#06B6D4)' : 'var(--surface2)',
            color: analysis.eligible ? '#fff' : 'var(--text3)',
            fontWeight: 900,
            cursor: analysis.eligible ? 'pointer' : 'not-allowed',
            transition: 'all 0.3s',
            boxShadow: analysis.eligible ? '0 8px 24px rgba(16,185,129,0.3)' : 'none'
          }}
        >
          📥 Download Official Hall Ticket PDF
        </button>
      </div>
    </div>
  )
}

