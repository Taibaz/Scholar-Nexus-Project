export default function AboutCollege() {
  const sections = [
    {
      title: 'Sharanbasva University',
      body: 'ScholarNexus is the official BCA department academic portal for Sharanbasva University — notes, PYQ, syllabus, attendance, marks, events, and AI study help in one place.',
    },
    {
      title: 'BCA Department',
      body: 'Bachelor of Computer Applications (BCA) covers programming, databases, web technologies, networking, and software engineering across six semesters.',
    },
    {
      title: 'ScholarNexus Features',
      body: 'Students access semester-scoped resources; faculty upload materials and mark attendance/marks; admins manage students, faculty, subjects, events, and announcements.',
    },
  ]

  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>🏛️ About College</div>
        <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Department and portal overview.</div>
      </div>

      <div style={{ display: 'grid', gap: 14 }}>
        {sections.map((s, i) => (
          <div key={s.title} style={{
            background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 18,
            opacity: 1, animation: `fadeUp 0.4s ${i * 80}ms ease both`,
          }}>
            <div style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 16, color: 'var(--text)', marginBottom: 8 }}>{s.title}</div>
            <div style={{ fontSize: 14, color: 'var(--text2)', lineHeight: 1.65 }}>{s.body}</div>
          </div>
        ))}
      </div>
      <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  )
}
