import { useMemo, useState, useEffect, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'

export default function AIChat() {
  const { user } = useAuth()
  const token = user?.token || localStorage.getItem('token')
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }), [token])

  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const chatEndRef = useRef(null)
  
  const [messages, setMessages] = useState([
    { role: 'assistant', text: `Hi ${user?.name?.split(' ')[0] || 'Student'}! I am ScholarNexus AI, your dedicated academic assistant for Sem ${user?.semester || ''} BCA. Ask me about DBMS, Python, Data Structures, computer network layers, operating systems, or even to create detailed quizzes and study timetables!` },
  ])

  const quickPrompts = [
    { label: 'DBMS Normalization 📚', prompt: 'Explain DBMS Normalization (1NF, 2NF, 3NF, BCNF) with simple student-friendly examples.' },
    { label: 'Python Recursion 🐍', prompt: 'Give me 3 intermediate Python programming practice questions on recursion with detailed answers.' },
    { label: 'OS Scheduling 🖥️', prompt: 'How do CPU scheduling algorithms (FIFO, Round Robin, SJF) work? Give me a fast summary comparison.' },
    { label: '5-Day Study Calendar 📅', prompt: 'Create a tailored, high-efficiency 5-day study plan to prepare for my upcoming BCA Semester exams.' }
  ]

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async (customMsg = '') => {
    const msg = String(customMsg || text).trim()
    if (!msg || loading) return
    
    const next = [...messages, { role: 'user', text: msg }]
    setMessages(next)
    setText('')
    setLoading(true)
    
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: msg, history: next }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'AI request failed')
      setMessages(prev => [...prev, { role: 'assistant', text: data.reply || 'No response.' }])
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', text: `Error: ${e.message}` }])
    } finally {
      setLoading(false)
    }
  }

  // Visual Custom Parser for markdown tags in chat bubbles (lists, code blocks, bold)
  const formatText = (txt) => {
    if (!txt) return ''
    
    // Split by code blocks
    const parts = txt.split('```')
    return parts.map((part, idx) => {
      // Odd indices are code blocks
      if (idx % 2 === 1) {
        const lines = part.split('\n')
        const lang = lines[0].trim() || 'code'
        const code = lines.slice(1).join('\n').trim()
        return (
          <div key={idx} style={{
            background: '#0b0f19',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 12,
            padding: 14,
            margin: '12px 0',
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: 12.5,
            overflowX: 'auto',
            color: '#f8fafc',
            position: 'relative',
            boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.4)'
          }}>
            <div style={{
              position: 'absolute',
              top: 5,
              right: 12,
              fontSize: 9,
              color: 'rgba(255,255,255,0.3)',
              textTransform: 'uppercase',
              fontWeight: 900,
              letterSpacing: '0.08em'
            }}>{lang}</div>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}><code>{code}</code></pre>
          </div>
        )
      }
      
      // Even indices are formatted text lines
      const lines = part.split('\n')
      return lines.map((line, lIdx) => {
        // Format bold text (**text**)
        const boldRegex = /\*\*(.*?)\*\*/g
        const segments = []
        let lastIdx = 0
        let match
        
        while ((match = boldRegex.exec(line)) !== null) {
          if (match.index > lastIdx) {
            segments.push(line.substring(lastIdx, match.index))
          }
          segments.push(<strong key={match.index} style={{ color: 'var(--text)', fontWeight: 900 }}>{match[1]}</strong>)
          lastIdx = boldRegex.lastIndex
        }
        
        if (lastIdx < line.length) {
          segments.push(line.substring(lastIdx))
        }

        // Check if list item
        if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
          // Remove bullet points indicator for rendering list
          return (
            <li key={lIdx} style={{
              marginLeft: 18,
              marginBottom: 4,
              listStyleType: 'disc',
              color: 'var(--text2)',
              fontSize: 13.5,
              lineHeight: 1.6
            }}>
              {segments}
            </li>
          )
        }
        
        // Check if numbered list item
        if (/^\d+\.\s/.test(line.trim())) {
          return (
            <li key={lIdx} style={{
              marginLeft: 18,
              marginBottom: 4,
              listStyleType: 'decimal',
              color: 'var(--text2)',
              fontSize: 13.5,
              lineHeight: 1.6
            }}>
              {segments}
            </li>
          )
        }

        return (
          <p key={lIdx} style={{
            margin: '0 0 8px 0',
            minHeight: line.trim() ? 'auto' : 8,
            fontSize: 13.5,
            color: 'var(--text2)',
            lineHeight: 1.65
          }}>
            {segments}
          </p>
        )
      })
    })
  }

  return (
    <div style={{ display: 'grid', gridTemplateRows: 'auto 1fr auto', gap: 14, minHeight: 'calc(100vh - 120px)' }}>
      <style>{`
        .chat-area::-webkit-scrollbar {
          width: 6px;
        }
        .chat-area::-webkit-scrollbar-track {
          background: transparent;
        }
        .chat-area::-webkit-scrollbar-thumb {
          background: rgba(255,255,255,0.06);
          border-radius: 99px;
        }
        .chat-area::-webkit-scrollbar-thumb:hover {
          background: rgba(255,255,255,0.12);
        }
        .ai-prompt-chip {
          transition: all 0.25s cubic-bezier(0.34,1.56,0.64,1) !important;
        }
        .ai-prompt-chip:hover {
          background: rgba(168,85,247,0.14) !important;
          border-color: rgba(168,85,247,0.3) !important;
          transform: translateY(-2px) scale(1.02) !important;
          color: #A855F7 !important;
        }
        @keyframes slideBubble {
          from { opacity: 0; transform: translateY(14px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {/* Header Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontFamily: 'Outfit', fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>🤖 ScholarNexus AI Chat</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>Ask academic questions and receive custom study summaries powered by Llama 3.3.</div>
        </div>
        <span style={{ padding: '6px 12px', borderRadius: 100, fontSize: 11, fontWeight: 700, background: 'rgba(168,85,247,0.1)', color: '#A855F7', border: '1px solid rgba(168,85,247,0.2)' }}>
          🤖 Llama-3.3-70B Active
        </span>
      </div>

      {/* Main Chat Box */}
      <div className="chat-area" style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 20,
        height: '420px',
        overflowY: 'auto',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        boxShadow: '0 4px 18px rgba(0,0,0,0.08)'
      }}>
        {messages.map((m, i) => {
          const isUser = m.role === 'user'
          return (
            <div
              key={i}
              style={{
                alignSelf: isUser ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                padding: '12px 16px',
                borderRadius: isUser ? '18px 18px 2px 18px' : '18px 18px 18px 2px',
                background: isUser ? 'linear-gradient(135deg, #4F8EF7 0%, #A855F7 100%)' : 'rgba(255,255,255,0.02)',
                border: isUser ? 'none' : '1px solid var(--border)',
                color: isUser ? '#fff' : 'var(--text2)',
                boxShadow: isUser ? '0 4px 14px rgba(79,142,247,0.18)' : 'none',
                animation: 'slideBubble 0.3s cubic-bezier(0.34,1.56,0.64,1) both',
                position: 'relative'
              }}
            >
              {/* User Label / Bot Label */}
              <div style={{
                fontSize: 9.5,
                fontWeight: 900,
                color: isUser ? 'rgba(255,255,255,0.6)' : 'rgba(168,85,247,0.85)',
                marginBottom: 6,
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}>
                {isUser ? 'Student' : 'ScholarNexus Core AI'}
              </div>
              
              {/* Body */}
              <div style={{ fontSize: 13.5 }}>
                {isUser ? m.text : formatText(m.text)}
              </div>
            </div>
          )
        })}
        
        {loading && (
          <div style={{
            alignSelf: 'flex-start',
            padding: '12px 16px',
            borderRadius: '18px 18px 18px 2px',
            background: 'rgba(255,255,255,0.01)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}>
            <style>{`
              @keyframes dotWave {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-4px); }
              }
            `}</style>
            <span style={{ fontSize: 10, fontWeight: 900, color: 'rgba(168,85,247,0.8)', textTransform: 'uppercase', letterSpacing: '0.06em', marginRight: 4 }}>AI is thinking</span>
            {[0, 1, 2].map(idx => (
              <div key={idx} style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                background: '#A855F7',
                animation: `dotWave 0.9s ${idx * 0.15}s infinite ease-in-out`
              }} />
            ))}
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Suggestions Chips */}
      <div>
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Suggested Academic Prompts:</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {quickPrompts.map(qp => (
            <button
              key={qp.label}
              className="ai-prompt-chip"
              onClick={() => send(qp.prompt)}
              disabled={loading}
              style={{
                padding: '8px 14px',
                borderRadius: 100,
                border: '1px solid var(--border)',
                background: 'rgba(255,255,255,0.02)',
                color: 'var(--text2)',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.25s'
              }}
            >
              {qp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input box */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, marginTop: 4 }}>
        <input
          className="input"
          placeholder={loading ? "ScholarNexus is compiling response..." : "Ask DBMS, Python, Networking, or OS academic questions..."}
          value={text}
          disabled={loading}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: '12px 16px',
            fontSize: 13.5,
            color: 'var(--text)',
            outline: 'none',
            boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.2)'
          }}
        />
        <button
          onClick={() => send()}
          disabled={loading || !text.trim()}
          style={{
            padding: '12px 20px',
            borderRadius: 14,
            border: 'none',
            background: loading || !text.trim() ? 'var(--surface2)' : 'linear-gradient(135deg, #4F8EF7 0%, #A855F7 100%)',
            color: loading || !text.trim() ? 'var(--text3)' : '#fff',
            fontWeight: 900,
            fontSize: 13.5,
            cursor: loading || !text.trim() ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s',
            boxShadow: loading || !text.trim() ? 'none' : '0 4px 14px rgba(79,142,247,0.25)'
          }}
        >
          Send Message
        </button>
      </div>
    </div>
  )
}

