import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Send, Bot, Info, Sparkles, Palette, Ruler, Map } from 'lucide-react'
import api from '../services/api'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import TextilePattern from '../components/common/TextilePattern'

const SUGGESTIONS = [
  'Suggest motifs for Telangana style',
  'Best color combinations for festive sarees',
  'Create a modern pattern based on Ikat',
  'Explain traditional motifs',
  'Recommend a design for a saree',
]

const QUICK_TOOLS = [
  { to: '/generate', label: 'Generate pattern from prompt', icon: Sparkles },
  { to: '/analysis', label: 'Analyze color palette', icon: Palette },
  { to: '/production', label: 'Calculate repeat & cost', icon: Ruler },
  { to: '/region', label: 'Explore regional mapping', icon: Map },
]

const INSPIRATIONS = [
  { name: 'Telangana Pochampally', type: 'diamond', bg: '#7A1F2B', accent: '#F2E8D5', alt: '#1F2F5C' },
  { name: 'Baluchari Paisley', type: 'paisley', bg: '#4A1530', accent: '#E8D6A0', alt: '#C6A15B' },
  { name: 'Kanchipuram Borders', type: 'butta', bg: '#6A1B6E', accent: '#E3B341', alt: '#FAF6EF' },
]

const CAPABILITIES = ['Heritage Matching', 'Color Harmony', 'Saree Layout Guidance', 'Motif Explanations']

export default function AIAssistantPage() {
  const navigate = useNavigate()
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        "Hello! I'm your AI Design Assistant. I can help you with design ideas, motif suggestions, color combinations, and handloom layout guidance.\n\nWhat would you like to explore today?",
    },
  ])
  const [input, setInput] = useState('')
  const [convId, setConvId] = useState(null)
  const [notice, setNotice] = useState('')
  const [sending, setSending] = useState(false)

  const sendMessage = async text => {
    const trimmed = (text ?? input).trim()
    if (!trimmed || sending) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: trimmed }])
    setSending(true)
    try {
      const { data } = await api.post('/api/assistant/chat', { message: trimmed, conversation_id: convId })
      if (data.conversation_id) setConvId(data.conversation_id)
      if (data.notice) setNotice(data.notice)
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply, provider: data.provider }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: err.response?.data?.detail || 'Could not reach assistant API.' }])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-burgundy">AI Design Assistant</h1>
        <p className="mt-1 text-sm text-ink/65">
          Get suggestions, creative ideas, motif analysis, and handloom guidance from WeaveGen AI.
        </p>
      </div>

      {notice && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-gold/60 bg-beige/70 p-3 text-xs text-ink/85">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-burgundy" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Chat Window */}
        <Card className="flex h-[580px] flex-col overflow-hidden lg:col-span-8">
          <div className="flex items-center gap-3 border-b border-beige bg-cream/60 px-5 py-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-beige text-burgundy">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink">WeaveGen AI Assistant</p>
              <p className="text-[11px] text-ink/60">Specialized in Indian handloom heritage and pattern generation</p>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && (
                  <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-burgundy text-gold">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user' ? 'bg-beige text-ink font-medium' : 'bg-beige/65 text-ink'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {sending && <p className="text-xs text-ink/55">Thinking...</p>}
          </div>

          <div className="border-t border-beige bg-cream/40 px-5 py-3">
            <div className="mb-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="inline-flex items-center gap-1 rounded-full border border-beige bg-white px-3 py-1 text-xs font-medium text-ink hover:border-burgundy hover:text-burgundy"
                >
                  <Sparkles className="h-3 w-3 text-gold" /> {s}
                </button>
              ))}
            </div>

            <form onSubmit={e => { e.preventDefault(); sendMessage() }} className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Type your message, ask for design ideas or weaving guidance..."
                className="flex-1 rounded-xl border border-beige bg-white px-4 py-2.5 text-sm focus:border-burgundy focus:outline-none"
              />
              <Button type="submit" disabled={sending || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </Card>

        {/* Right: Design Context & Reference */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="p-5">
            <h2 className="font-display text-base font-bold text-ink">Design Context &amp; Reference</h2>
            <p className="mt-3 text-xs font-semibold text-ink/70">Quick Commands &amp; Tools</p>
            <div className="mt-2 space-y-2">
              {QUICK_TOOLS.map(({ to, label, icon: Icon }) => (
                <button
                  key={to}
                  type="button"
                  onClick={() => navigate(to)}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-beige bg-cream/60 px-3 py-2 text-left text-xs font-medium text-ink hover:border-burgundy hover:text-burgundy"
                >
                  <Icon className="h-3.5 w-3.5 text-gold" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-xs font-bold text-ink">Recent Inspirations</h3>
            <div className="mt-3 grid grid-cols-3 gap-2.5">
              {INSPIRATIONS.map(item => (
                <button key={item.name} type="button" onClick={() => sendMessage(`Tell me about ${item.name} motifs`)} className="text-left">
                  <div className="h-16 overflow-hidden rounded-xl border border-beige">
                    <TextilePattern type={item.type} bg={item.bg} accent={item.accent} alt={item.alt} size={16} label={item.name} />
                  </div>
                  <p className="mt-1 truncate text-[10px] font-medium text-ink/75">{item.name}</p>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-xs font-bold text-ink">AI Capabilities</h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {CAPABILITIES.map(cap => (
                <span key={cap} className="rounded-full bg-beige/70 px-3 py-1 text-[11px] font-medium text-burgundy">
                  {cap}
                </span>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
