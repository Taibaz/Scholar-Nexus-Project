import { useState, useEffect } from 'react'

const DESIGNATIONS = ['HOD', 'Professor', 'Assistant Professor', 'Lab Instructor', 'Clerk']
const DESIG_COLOR  = { 'HOD':'#F59E0B', 'Professor':'#A855F7', 'Assistant Professor':'#4F8EF7', 'Lab Instructor':'#10B981', 'Clerk':'#06B6D4' }

function FacultyCard({ fac, delay, onClick }) {
  const [show, setShow] = useState(false)
  const [hov,  setHov]  = useState(false)
  useEffect(() => { setTimeout(() => setShow(true), delay) }, [])
  const color = DESIG_COLOR[fac.designation] || '#4F8EF7'

  const resolvePhotoUrl = (url) => {
    if (!url) return null
    if (url.startsWith('http://') || url.startsWith('https://')) return url
    const serverUrl = window.location.origin === 'http://localhost:5173' || window.location.origin === 'http://127.0.0.1:5173'
      ? 'http://localhost:5000'
      : window.location.origin
    return url.startsWith('/') ? `${serverUrl}${url}` : `${serverUrl}/${url}`
  }

  return (
    <div 
      onMouseEnter={() => setHov(true)} 
      onMouseLeave={() => setHov(false)}
      onClick={() => onClick(fac)}
      style={{ 
        background:'var(--surface)', 
        border:'1px solid var(--border)', 
        borderRadius:24, 
        overflow:'hidden',
        cursor:'pointer',
        opacity:show?1:0, 
        transform:show?(hov?'translateY(-8px) scale(1.02)':'translateY(0)'):'translateY(24px)',
        transition:'all 0.45s cubic-bezier(0.34,1.56,0.64,1)',
        boxShadow:hov?'0 20px 50px rgba(0,0,0,0.2)':'none' 
      }}
    >
      {/* Instagram-style header with gradient */}
      <div style={{ 
        height:100, 
        background:`linear-gradient(135deg,${color}22,${color}44)`,
        position:'relative'
      }}>
        <div style={{ 
          position:'absolute',
          bottom:-40,
          left:24,
          width:96,
          height:96,
          borderRadius:'50%',
          background:'var(--surface)',
          border:'4px solid var(--surface)',
          overflow:'hidden',
          display:'flex',
          alignItems:'center',
          justifyContent:'center',
          boxShadow:'0 8px 24px rgba(0,0,0,0.15)'
        }}>
          {fac.photo_url ? (
            <img 
              src={resolvePhotoUrl(fac.photo_url)} 
              alt={fac.full_name} 
              style={{ width:'100%', height:'100%', objectFit:'cover' }} 
            />
          ) : (
            <span style={{ fontFamily:'Outfit', fontWeight:900, fontSize:36, color }}>
              {fac.full_name[0].toUpperCase()}
            </span>
          )}
        </div>
      </div>

      <div style={{ padding:'52px 24px 24px' }}>
        {/* Name and designation */}
        <div style={{ marginBottom:12 }}>
          <div style={{ fontFamily:'Outfit', fontWeight:800, fontSize:18, color:'var(--text)', marginBottom:4 }}>
            {fac.full_name}
          </div>
          <span style={{ 
            padding:'4px 12px', 
            borderRadius:100, 
            fontSize:11, 
            fontWeight:700, 
            background:`${color}18`, 
            color, 
            border:`1px solid ${color}33` 
          }}>
            {fac.designation}
          </span>
        </div>

        {/* Bio preview */}
        {fac.bio && (
          <div style={{ marginBottom:12 }}>
            <p style={{ 
              fontSize:12, 
              color:'var(--text2)', 
              lineHeight:1.5,
              display:'-webkit-box',
              WebkitLineClamp:2,
              WebkitBoxOrient:'vertical',
              overflow:'hidden'
            }}>
              {fac.bio}
            </p>
          </div>
        )}

        {/* Quick stats */}
        <div style={{ display:'flex', gap:16, marginBottom:12, fontSize:12, color:'var(--text3)' }}>
          <div>
            <span style={{ fontWeight:700, color:color }}>{fac.subjects?.length || 0}</span> subjects
          </div>
          <div>
            <span style={{ fontWeight:700, color:color }}>{fac.semesters?.length || 0}</span> semesters
          </div>
        </div>

        {/* Subjects chips */}
        {fac.subjects?.length > 0 && (
          <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
            {fac.subjects.slice(0,3).map(s => (
              <span key={s} style={{ 
                padding:'4px 10px', 
                borderRadius:100, 
                fontSize:10, 
                fontWeight:600, 
                background:'rgba(79,142,247,0.08)', 
                color:'var(--blue)', 
                border:'1px solid rgba(79,142,247,0.15)' 
              }}>
                {s}
              </span>
            ))}
            {fac.subjects.length > 3 && (
              <span style={{ fontSize:10, color:'var(--text3)', fontWeight:600 }}>
                +{fac.subjects.length - 3} more
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function FacultyProfileModal({ fac, onClose }) {
  const color = DESIG_COLOR[fac.designation] || '#4F8EF7'

  const resolvePhotoUrl = (url) => {
    if (!url) return null
    if (url.startsWith('http://') || url.startsWith('https://')) return url
    const serverUrl = window.location.origin === 'http://localhost:5173' || window.location.origin === 'http://127.0.0.1:5173'
      ? 'http://localhost:5000'
      : window.location.origin
    return url.startsWith('/') ? `${serverUrl}${url}` : `${serverUrl}/${url}`
  }

  return (
    <div 
      onClick={onClose}
      style={{ 
        position:'fixed',
        inset:0,
        background:'rgba(0,0,0,0.7)',
        display:'flex',
        alignItems:'center',
        justifyContent:'center',
        zIndex:1000,
        padding:20
      }}
    >
      <div 
        onClick={e => e.stopPropagation()}
        style={{ 
          background:'var(--surface)',
          borderRadius:24,
          maxWidth:500,
          width:'100%',
          maxHeight:'90vh',
          overflowY:'auto',
          position:'relative'
        }}
      >
        {/* Close button */}
        <button 
          onClick={onClose}
          style={{
            position:'absolute',
            top:16,
            right:16,
            width:36,
            height:36,
            borderRadius:'50%',
            background:'rgba(255,255,255,0.1)',
            border:'1px solid var(--border)',
            color:'var(--text)',
            fontSize:18,
            cursor:'pointer',
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            zIndex:10
          }}
        >
          ×
        </button>

        {/* Header with gradient */}
        <div style={{ 
          height:150, 
          background:`linear-gradient(135deg,${color}33,${color}66)`,
          position:'relative'
        }}>
          <div style={{ 
            position:'absolute',
            bottom:-50,
            left:24,
            width:120,
            height:120,
            borderRadius:'50%',
            background:'var(--surface)',
            border:'5px solid var(--surface)',
            overflow:'hidden',
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            boxShadow:'0 12px 32px rgba(0,0,0,0.2)'
          }}>
            {fac.photo_url ? (
              <img 
                src={resolvePhotoUrl(fac.photo_url)} 
                alt={fac.full_name} 
                style={{ width:'100%', height:'100%', objectFit:'cover' }} 
              />
            ) : (
              <span style={{ fontFamily:'Outfit', fontWeight:900, fontSize:48, color }}>
                {fac.full_name[0].toUpperCase()}
              </span>
            )}
          </div>
        </div>

        <div style={{ padding:'64px 24px 24px' }}>
          {/* Name and designation */}
          <div style={{ marginBottom:20 }}>
            <div style={{ fontFamily:'Outfit', fontWeight:800, fontSize:24, color:'var(--text)', marginBottom:8 }}>
              {fac.full_name}
            </div>
            <span style={{ 
              padding:'6px 16px', 
              borderRadius:100, 
              fontSize:13, 
              fontWeight:700, 
              background:`${color}22`, 
              color, 
              border:`1px solid ${color}44` 
            }}>
              {fac.designation}
            </span>
          </div>

          {/* Bio */}
          {fac.bio && (
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:8 }}>About</div>
              <p style={{ fontSize:14, color:'var(--text2)', lineHeight:1.6 }}>
                {fac.bio}
              </p>
            </div>
          )}

          {/* Details grid */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:20 }}>
            {fac.graduation && (
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:4 }}>Education</div>
                <div style={{ fontSize:13, color:'var(--text)' }}>{fac.graduation}</div>
              </div>
            )}
            {fac.experience && (
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:4 }}>Experience</div>
                <div style={{ fontSize:13, color:'var(--text)' }}>{fac.experience}</div>
              </div>
            )}
            {fac.specialization && (
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:4 }}>Specialization</div>
                <div style={{ fontSize:13, color:'var(--text)' }}>{fac.specialization}</div>
              </div>
            )}
            {fac.cabin && (
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:4 }}>Cabin</div>
                <div style={{ fontSize:13, color:'var(--text)' }}>{fac.cabin}</div>
              </div>
            )}
          </div>

          {/* Publications */}
          {fac.publications && (
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:8 }}>Publications</div>
              <div style={{ fontSize:13, color:'var(--text2)', lineHeight:1.6 }}>
                {fac.publications}
              </div>
            </div>
          )}

          {/* Subjects */}
          {fac.subjects?.length > 0 && (
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:8 }}>Subjects</div>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                {fac.subjects.map(s => (
                  <span key={s} style={{ 
                    padding:'6px 14px', 
                    borderRadius:100, 
                    fontSize:12, 
                    fontWeight:600, 
                    background:'rgba(79,142,247,0.1)', 
                    color:'var(--blue)', 
                    border:'1px solid rgba(79,142,247,0.2)' 
                  }}>
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Semesters */}
          {fac.semesters?.length > 0 && (
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'var(--text3)', letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:8 }}>Teaches Semesters</div>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                {fac.semesters.map(s => (
                  <span key={s} style={{ 
                    padding:'6px 14px', 
                    borderRadius:100, 
                    fontSize:12, 
                    fontWeight:600, 
                    background:'rgba(168,85,247,0.1)', 
                    color:'#A855F7', 
                    border:'1px solid rgba(168,85,247,0.2)' 
                  }}>
                    Sem {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Contact */}
          <div style={{ borderTop:'1px solid var(--border)', paddingTop:20, display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ fontSize:12, color:'var(--text2)', display:'flex', alignItems:'center', gap:10 }}>
              <span style={{ fontSize:16 }}>📧</span>
              <a href={`mailto:${fac.email}`} style={{ color:'var(--blue)', textDecoration:'none', fontWeight:600 }}>{fac.email}</a>
            </div>
            {fac.show_phone && fac.phone && (
              <div style={{ fontSize:12, color:'var(--text2)', display:'flex', alignItems:'center', gap:10 }}>
                <span style={{ fontSize:16 }}>📞</span>
                <span style={{ fontWeight:600 }}>{fac.phone}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function FacultyDirectory() {
  const [faculty,  setFaculty]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [filter,   setFilter]   = useState('All')
  const [selectedFaculty, setSelectedFaculty] = useState(null)

  useEffect(() => {
    fetch('/api/faculty', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    })
      .then(r => r.json())
      .then(data => { setFaculty(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const filtered = filter === 'All' ? faculty : faculty.filter(f => f.designation === filter)

  return (
    <div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      <div style={{ marginBottom:24 }}>
        <div style={{ fontFamily:'Outfit', fontSize:22, fontWeight:900, color:'var(--text)', marginBottom:4 }}>👨‍🏫 Faculty Directory</div>
        <div style={{ fontSize:13, color:'var(--text3)' }}>Meet your professors, HOD, and department staff</div>
      </div>

      {/* Filter tabs */}
      <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:24 }}>
        {['All', ...DESIGNATIONS].map(d => (
          <button key={d} onClick={() => setFilter(d)}
            style={{ padding:'7px 16px', borderRadius:100, fontSize:12, fontWeight:600, cursor:'pointer', transition:'all 0.25s cubic-bezier(0.34,1.56,0.64,1)',
              background: filter === d ? 'linear-gradient(135deg,#4F8EF7,#A855F7)' : 'var(--surface)',
              color:       filter === d ? '#fff' : 'var(--text2)',
              border:      filter === d ? 'none' : '1px solid var(--border)',
              transform:   filter === d ? 'scale(1.05)' : 'scale(1)',
              boxShadow:   filter === d ? '0 4px 14px rgba(79,142,247,0.3)' : 'none'
            }}>
            {d}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:200, gap:16 }}>
          <div style={{ width:36, height:36, border:'3px solid var(--border)', borderTopColor:'var(--blue)', borderRadius:'50%', animation:'spin 0.7s linear infinite' }} />
          <div style={{ fontSize:13, color:'var(--text3)' }}>Loading faculty...</div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign:'center', padding:'60px 20px' }}>
          <div style={{ fontSize:48, marginBottom:12 }}>👨‍🏫</div>
          <div style={{ fontFamily:'Outfit', fontSize:18, fontWeight:700, color:'var(--text)' }}>No faculty found</div>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:20 }}>
          {filtered.map((fac, i) => <FacultyCard key={fac._id} fac={fac} delay={i * 80} onClick={setSelectedFaculty} />)}
        </div>
      )}

      {selectedFaculty && (
        <FacultyProfileModal fac={selectedFaculty} onClose={() => setSelectedFaculty(null)} />
      )}
    </div>
  )
}