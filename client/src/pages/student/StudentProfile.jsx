import { useAuth } from '../../context/AuthContext'

export default function StudentProfile() {
  const { user } = useAuth()

  const fields = [
    { label: 'Full Name', value: user?.name },
    { label: 'USN', value: user?.usn },
    { label: 'Semester', value: user?.semester ? `Semester ${user.semester}` : '—' },
    { label: 'Role', value: 'Student · BCA' },
  ]

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>👤 My Profile</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Your registered student details on ScholarNexus.</div>
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 20, overflow: 'hidden' }}>
        <div style={{ height: 4, background: 'linear-gradient(135deg,#4F8EF7,#A855F7)' }} />
        <div style={{ padding: 22, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: 'linear-gradient(135deg,#4F8EF7,#A855F7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'Outfit', fontSize: 28, fontWeight: 900, color: '#fff',
          }}>
            {user?.name?.[0]?.toUpperCase() || 'S'}
          </div>
          <div>
            <div style={{ fontFamily: 'Outfit', fontWeight: 900, fontSize: 20, color: 'var(--text)' }}>{user?.name}</div>
            <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>{user?.usn || 'USN not set'}</div>
          </div>
        </div>

        <div style={{ padding: '0 22px 22px', display: 'grid', gap: 12 }}>
          {fields.map(f => (
            <div key={f.label} style={{ padding: '12px 14px', borderRadius: 12, border: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 4 }}>{f.label}</div>
              <div style={{ color: 'var(--text)', fontWeight: 700, fontSize: 14 }}>{f.value || '—'}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginTop: 16, padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(79,142,247,0.2)', background: 'rgba(79,142,247,0.08)', fontSize: 13, color: 'var(--text2)', lineHeight: 1.6 }}>
        To update your name, USN, or semester, contact the BCA department admin. Profile edits are managed after registration approval.
      </div>
    </div>
  )
}
