import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Check, Copy, Plus, Send, Sparkles, Trash2, UserRound, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { buildMentorContext } from '../../mentor/context.ts'
import { fallbackMentorReply } from '../../mentor/fallback.ts'

type ChatRole = 'user' | 'assistant'
interface ChatMessage { id: string; role: ChatRole; content: string; mode?: 'groq' | 'local' }
interface ApiReply { reply?: string; fallback?: boolean; message?: string; mode?: 'groq' | 'local' }
const CHAT_STORAGE_KEY = 'bodyverse-ai-mentor-chat-v1'
const MAX_HISTORY = 40
const welcome: ChatMessage = { id: 'welcome', role: 'assistant', mode: 'local', content: 'Hi, I’m your BODYVERSE AI Mentor. I can explain the current simulation, compare supported What-If scenarios, or help you choose a practical habit experiment. Scores are educational model outputs, not health measurements.' }
const quickActions = [
  { label: 'Analyse My Lifestyle', prompt: 'Analyse my lifestyle using my current BODYVERSE data.', action: 'analyse' },
  { label: 'Explain My Body Scores', prompt: 'Explain my current body-system scores.', action: 'scores' },
  { label: 'What Should I Improve?', prompt: 'What should I improve based on my actual inputs?', action: 'improve' },
  { label: 'Create a 7-Day Plan', prompt: 'Create a practical 7-day plan based on my current data.', action: 'plan7' },
  { label: 'Explain My Time Machine', prompt: 'Explain my current Time Machine projections.', action: 'time' },
  { label: 'Explore What-If Scenarios', prompt: 'Show me a supported What-If scenario using my current data.', action: 'whatif' },
] as const

function loadHistory(): ChatMessage[] {
  try {
    const saved = JSON.parse(localStorage.getItem(CHAT_STORAGE_KEY) ?? '[]') as unknown
    if (!Array.isArray(saved)) return [welcome]
    const messages = saved.filter((item): item is ChatMessage => Boolean(item && typeof item === 'object' && typeof item.id === 'string' && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')).slice(-MAX_HISTORY)
    return messages.length ? messages : [welcome]
  } catch { return [welcome] }
}

function renderMentorText(content: string) {
  return content.split('\n').map((line, index) => {
    const bullet = /^\s*[-*]\s+/.test(line)
    const numbered = /^\s*\d+\.\s+/.test(line)
    const cleanLine = line.replace(/^\s*(?:[-*]\s+|\d+\.\s+)/, '')
    const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) => part.startsWith('**') && part.endsWith('**')
      ? <strong key={partIndex}>{part.slice(2, -2)}</strong>
      : part)
    if (bullet) return <div className="mentor-list-line" key={index}><span>•</span>{parts}</div>
    if (numbered) return <div className="mentor-list-line" key={index}><span>{line.match(/^\s*\d+/)?.[0]}.</span>{parts}</div>
    return <div className="mentor-text-line" key={index}>{parts.length ? parts : '\u00a0'}</div>
  })
}

export function MentorChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(loadHistory)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const draftRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    try { localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-MAX_HISTORY))) } catch { /* Chat works for the current page session if storage is disabled. */ }
  }, [messages])
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }) }, [messages, sending, open])

  const newChat = () => {
    setMessages([welcome])
    setStatus('')
    try { localStorage.removeItem(CHAT_STORAGE_KEY) } catch { /* Ignore unavailable storage. */ }
  }
  const clearChat = () => { if (window.confirm('Clear this conversation from this browser?')) newChat() }

  async function sendMessage(text: string, action?: string) {
    const content = text.trim().slice(0, 2000)
    if (!content || sending) return
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', content }
    const nextMessages = [...messages, userMessage].slice(-MAX_HISTORY)
    setMessages(nextMessages)
    setDraft('')
    setSending(true)
    setStatus('')

    const context = buildMentorContext(content, action)
    const requestMessages = nextMessages.filter((message) => message.id !== 'welcome').slice(-16).map(({ role, content: message }) => ({ role, content: message }))
    let reply = ''
    let mode: ChatMessage['mode'] = 'local'
    let fallbackReason = ''
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: requestMessages, context }),
      })
      const data = await response.json() as ApiReply
      if (response.ok && data.reply && !data.fallback) {
        reply = data.reply
        mode = data.mode === 'groq' ? 'groq' : 'local'
      } else {
        fallbackReason = data.message || 'AI mentor is temporarily unavailable.'
      }
    } catch {
      fallbackReason = 'Could not reach the AI service.'
    }
    if (!reply) {
      reply = fallbackMentorReply(content, context)
      mode = 'local'
      const fallbackNotice = /using|switched to/i.test(fallbackReason) && /local rule-based mentor/i.test(fallbackReason)
        ? fallbackReason
        : `${fallbackReason || 'AI service unavailable.'} Using the local BODYVERSE rule-based mentor.`
      setStatus(fallbackNotice)
    }
    const mentorMessage: ChatMessage = { id: crypto.randomUUID(), role: 'assistant', content: reply, mode }
    setMessages((current) => [...current, mentorMessage].slice(-MAX_HISTORY))
    setSending(false)
  }

  const copyMessage = async (message: ChatMessage) => {
    try { await navigator.clipboard.writeText(message.content); setCopiedId(message.id); window.setTimeout(() => setCopiedId(null), 1400) } catch { setStatus('Clipboard access is unavailable in this browser.') }
  }

  const portalTarget = typeof document === 'undefined' ? null : document.body
  if (!portalTarget) return null

  return createPortal(<>
    <button className="mentor-launcher" type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close AI Mentor' : 'Open AI Mentor'} aria-expanded={open} aria-controls="bodyverse-mentor-panel" title="Talk to BODYVERSE AI Mentor">
      {open ? <X size={23} /> : <Bot size={24} />}<span className="mentor-tooltip">Talk to BODYVERSE AI Mentor</span>
    </button>
    <AnimatePresence>
      {open && <motion.aside id="bodyverse-mentor-panel" className="mentor-panel" role="dialog" aria-modal="false" aria-label="BODYVERSE AI Mentor" initial={{ opacity: 0, y: 18, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: .98 }} transition={{ duration: .2 }}>
        <header className="mentor-header"><div className="mentor-brand-icon"><Bot size={19}/></div><div className="mentor-heading"><strong>BODYVERSE AI MENTOR</strong><span>Your Personal Lifestyle Intelligence Assistant</span></div><button type="button" title="New conversation" aria-label="New conversation" onClick={newChat}><Plus size={17}/></button><button type="button" title="Clear conversation" aria-label="Clear conversation" onClick={clearChat}><Trash2 size={16}/></button><button type="button" title="Close chat" aria-label="Close chat" onClick={()=>setOpen(false)}><X size={17}/></button></header>
        <div className="mentor-privacy"><Sparkles size={13}/> Current simulation context is refreshed for each question. When configured, messages and this small snapshot are sent to Groq.</div>
        <div className="mentor-quick-actions" aria-label="Quick actions">{quickActions.map((item)=><button type="button" key={item.action} onClick={()=>void sendMessage(item.prompt,item.action)} disabled={sending}>{item.label}</button>)}</div>
        <div className="mentor-messages" ref={scrollRef} aria-live="polite">{messages.map((message)=><article className={`mentor-message ${message.role}`} key={message.id}><span className="mentor-avatar">{message.role==='assistant'?<Bot size={15}/>:<UserRound size={15}/>}</span><div className="mentor-message-body"><div className="mentor-message-meta">{message.role==='assistant'?'AI Mentor':'You'}{message.role==='assistant'&&message.id!=='welcome'&&<span>{message.mode==='groq'?'AI':'Local mode'}</span>}</div><div className="mentor-message-content">{renderMentorText(message.content)}</div>{message.role==='assistant'&&message.id!=='welcome'&&<button className="mentor-copy" type="button" onClick={()=>void copyMessage(message)} aria-label="Copy response">{copiedId===message.id?<Check size={13}/>:<Copy size={13}/>} {copiedId===message.id?'Copied':'Copy'}</button>}</div></article>)}{sending&&<div className="mentor-typing" role="status"><i/><i/><i/><span>Checking your latest simulation…</span></div>}</div>
        {status&&<div className="mentor-status" role="status">{status}</div>}
        <form className="mentor-composer" onSubmit={(event)=>{event.preventDefault();void sendMessage(draft)}}><textarea ref={draftRef} maxLength={2000} rows={2} value={draft} onChange={(event)=>setDraft(event.target.value)} onKeyDown={(event)=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();void sendMessage(draft)}}} placeholder="Ask about your BODYVERSE data…" aria-label="Message the AI Mentor" disabled={sending}/><button type="submit" aria-label="Send message" disabled={sending||!draft.trim()}><Send size={17}/></button><small>Enter to send · Shift+Enter for a new line</small></form>
      </motion.aside>}
    </AnimatePresence>
  </>, portalTarget)
}
