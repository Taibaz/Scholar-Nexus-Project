import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useFacultyOptions } from '../../hooks/useFacultyOptions'

const SUBJECTS = [
  'DBMS',
  'Python Programming',
  'Data Structures',
  'Web Technology',
  'Computer Networks',
  'Operating Systems',
  'Software Engineering',
  'Java Programming',
]

const SEMESTERS = [1, 2, 3, 4, 5, 6]

function Chip({ active, children, onClick, color = '#A855F7' }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '6px 12px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 700,
        cursor: 'pointer',
        transition: 'all 0.25s cubic-bezier(0.34,1.56,0.64,1)',
        background: active ? `${color}22` : 'var(--surface)',
        color: active ? color : 'var(--text2)',
        border: active ? `1px solid ${color}55` : '1px solid var(--border)',
        transform: active ? 'translateY(-1px)' : 'translateY(0)',
      }}
    >
      {children}
    </button>
  )
}

export default function MyProfile() {
  const { user, login } = useAuth()
  const { refresh: refreshOptions } = useFacultyOptions()
  const token = user?.token || localStorage.getItem('token')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [edit, setEdit] = useState(false)

  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({
    bio: '',
    photo_url: '',
    graduation: '',
    experience: '',
    cabin: '',
    specialization: '',
    publications: '',
    show_phone: false,
    subjects: [],
    semesters: [],
    academic_years: [],
  })

  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    }),
    [token]
  )

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch('/api/faculty/my-profile', { headers })
        const data = await res.json()
        if (!res.ok) throw new Error(data.message || 'Failed to load profile')
        if (!mounted) return
        setProfile(data)
        setForm({
          bio: data.bio || '',
          photo_url: data.photo_url || '',
          graduation: data.graduation || '',
          experience: data.experience || '',
          cabin: data.cabin || '',
          specialization: data.specialization || '',
          publications: data.publications || '',
          show_phone: Boolean(data.show_phone),
          subjects: Array.isArray(data.subjects) ? data.subjects : [],
          semesters: Array.isArray(data.semesters) ? data.semesters : [],
          academic_years: Array.isArray(data.academic_years) ? data.academic_years : [],
        })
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

  const toggleSubject = (s) => {
    setForm(f => ({
      ...f,
      subjects: f.subjects.includes(s) ? f.subjects.filter(x => x !== s) : [...f.subjects, s],
    }))
  }

  const toggleSemester = (s) => {
    setForm(f => ({
      ...f,
      semesters: f.semesters.includes(s) ? f.semesters.filter(x => x !== s) : [...f.semesters, s].sort((a, b) => a - b),
    }))
  }

  const save = async () => {
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const res = await fetch('/api/faculty/profile', {
        method: 'PUT',
        headers,
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Failed to save')
      setSuccess('Profile updated')
      setProfile(data.faculty)
      setEdit(false)

      // keep auth context in sync for chips usage elsewhere
      login({
        ...(user || {}),
        token,
        role: 'faculty',
        name: user?.name || data.faculty.full_name,
        id: user?.id || data.faculty._id,
        subjects: data.faculty.subjects || [],
        semesters: data.faculty.semesters || [],
      })
      refreshOptions()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    setUploadingPhoto(true)
    setError('')
    setSuccess('')
    try {
      const fd = new FormData()
      fd.append('photo', file)
      
      const res = await fetch('/api/faculty/profile-photo', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Upload failed')
      
      setForm(f => ({ ...f, photo_url: data.photo_url }))
      setProfile(data.faculty)
      setSuccess('Profile photo updated')
    } catch (err) {
      setError(err.message)
    } finally {
      setUploadingPhoto(false)
    }
  }

  if (loading) {
    return (
      <div style={{ minHeight: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <div style={{ width: 34, height: 34, border: '3px solid var(--border)', borderTopColor: '#A855F7', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <div style={{ fontSize: 13, color: 'var(--text3)' }}>Loading profile...</div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 850 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
        <div>
          <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>👤 My Profile</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Complete your faculty profile and update subjects/semesters.</div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => setEdit(e => !e)}
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              border: '1px solid var(--border)',
              background: edit ? 'rgba(168,85,247,0.12)' : 'var(--surface)',
              color: edit ? '#A855F7' : 'var(--text2)',
              cursor: 'pointer',
              fontWeight: 800,
              transition: 'all 0.25s cubic-bezier(0.34,1.56,0.64,1)',
            }}
          >
            {edit ? 'View mode' : 'Edit mode'}
          </button>

          {edit && (
            <button
              disabled={saving}
              onClick={save}
              style={{
                padding: '10px 16px',
                borderRadius: 12,
                border: 'none',
                background: saving ? 'var(--surface2)' : 'linear-gradient(135deg,#A855F7,#06B6D4)',
                color: saving ? 'var(--text3)' : '#fff',
                cursor: saving ? 'not-allowed' : 'pointer',
                fontWeight: 900,
                boxShadow: saving ? 'none' : '0 8px 28px rgba(168,85,247,0.35)',
              }}
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          )}
        </div>
      </div>

      {error && <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(244,63,94,0.25)', background: 'rgba(244,63,94,0.08)', color: '#f87171', fontSize: 13 }}>❌ {error}</div>}
      {success && <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 12, border: '1px solid rgba(16,185,129,0.25)', background: 'rgba(16,185,129,0.08)', color: '#34d399', fontSize: 13 }}>✅ {success}</div>}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, overflow: 'hidden' }}>
        <div style={{ height: 4, background: 'linear-gradient(135deg,#A855F7,#06B6D4)' }} />

        <div style={{ padding: 22 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 18 }}>
            <div style={{ position: 'relative' }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', overflow: 'hidden', border: '3px solid rgba(168,85,247,0.25)', background: 'rgba(168,85,247,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Outfit', fontSize: 32, fontWeight: 900, color: '#A855F7' }}>
                {form.photo_url ? (
                  <img src={form.photo_url} alt="profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  (profile?.full_name || 'F')[0]
                )}
              </div>
              {edit && (
                <label style={{ position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,#A855F7,#06B6D4)', border: '2px solid var(--surface)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#fff' }}>
                  📷
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoUpload} disabled={uploadingPhoto} />
                </label>
              )}
              {uploadingPhoto && (
                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12, fontWeight: 800 }}>
                  Uploading...
                </div>
              )}
            </div>
            <div style={{ flex: 1, minWidth: 220 }}>
              <div style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 18, color: 'var(--text)' }}>{profile?.full_name}</div>
              <div style={{ marginTop: 4, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: 'rgba(168,85,247,0.12)', color: '#A855F7', border: '1px solid rgba(168,85,247,0.22)' }}>{profile?.designation || 'Assistant Professor'}</span>
                <span style={{ padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 800, background: profile?.profile_complete ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)', color: profile?.profile_complete ? '#10B981' : '#F59E0B', border: `1px solid ${profile?.profile_complete ? 'rgba(16,185,129,0.22)' : 'rgba(245,158,11,0.22)'}` }}>
                  {profile?.profile_complete ? 'Profile Complete' : 'Profile Incomplete'}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Bio</div>
              {edit ? (
                <textarea
                  value={form.bio}
                  onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                  rows={4}
                  className="input"
                  style={{ resize: 'vertical' }}
                  placeholder="Write a short bio for students…"
                />
              ) : (
                <div style={{ color: 'var(--text2)', fontSize: 13, lineHeight: 1.6, padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 12, background: 'rgba(255,255,255,0.02)' }}>
                  {form.bio || 'No bio added yet.'}
                </div>
              )}
            </div>

            {[
              ['Photo URL', 'photo_url', 'https://...'],
              ['Graduation', 'graduation', 'MCA / M.Sc / PhD'],
              ['Experience', 'experience', 'e.g. 5 years'],
              ['Cabin', 'cabin', 'e.g. Block B-12'],
              ['Specialization', 'specialization', 'e.g. DBMS, AI'],
              ['Publications', 'publications', 'e.g. 8 journals, 2 conferences'],
            ].map(([label, key, ph]) => (
              <div key={key} style={{ gridColumn: key === 'publications' ? '1 / -1' : 'auto' }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>{label}</div>
                {edit ? (
                  <input className="input" value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} placeholder={ph} />
                ) : (
                  <div style={{ color: 'var(--text2)', fontSize: 13, padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 12, background: 'rgba(255,255,255,0.02)' }}>
                    {form[key] || '—'}
                  </div>
                )}
              </div>
            ))}

            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Show phone to students</div>
                  <div style={{ fontSize: 13, color: 'var(--text2)' }}>Let students see your phone number in directory.</div>
                </div>
                <button
                  disabled={!edit}
                  onClick={() => edit && setForm(f => ({ ...f, show_phone: !f.show_phone }))}
                  style={{
                    width: 64,
                    height: 34,
                    borderRadius: 999,
                    border: '1px solid var(--border)',
                    background: form.show_phone ? 'rgba(16,185,129,0.18)' : 'rgba(255,255,255,0.04)',
                    cursor: edit ? 'pointer' : 'not-allowed',
                    position: 'relative',
                    transition: 'all 0.25s',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: 4,
                      left: form.show_phone ? 34 : 4,
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      background: form.show_phone ? '#10B981' : 'rgba(255,255,255,0.35)',
                      transition: 'all 0.25s cubic-bezier(0.34,1.56,0.64,1)',
                      boxShadow: form.show_phone ? '0 6px 14px rgba(16,185,129,0.35)' : 'none',
                    }}
                  />
                </button>
              </div>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>Subjects</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SUBJECTS.map(s => (
                  <Chip key={s} active={form.subjects.includes(s)} onClick={() => edit && toggleSubject(s)}>
                    {s}
                  </Chip>
                ))}
              </div>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>Semesters</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {SEMESTERS.map(s => (
                  <Chip key={s} active={form.semesters.includes(s)} onClick={() => edit && toggleSemester(s)} color="#06B6D4">
                    Sem {s}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

