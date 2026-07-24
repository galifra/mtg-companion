import { useEffect, useRef, useState } from 'react'
import { useAssistantStore } from '../../store/assistantStore'

export function AssistantWidget() {
  const { open, sending, messages, toggle, send } = useAssistantStore()
  const [text, setText] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages, sending])

  function submit() {
    if (!text.trim()) return
    send(text)
    setText('')
  }

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        title="Ask the buddy"
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500 text-2xl shadow-xl hover:bg-amber-400"
      >
        {open ? '×' : '🪄'}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-40 flex h-[32rem] w-96 max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-lg border border-white/15 bg-[#13111a] shadow-2xl">
          <div className="border-b border-white/10 px-4 py-3">
            <p className="text-sm font-semibold text-amber-300">Buddy</p>
            <p className="text-xs text-white/40">Ask it to build decks, add cards, or organize your collection.</p>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {messages.length === 0 && (
              <p className="text-sm text-white/40">
                Try: "Build me a mono-red aggro deck for modern" or "Add 4 Lightning Bolt to my collection".
              </p>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'text-right' : 'text-left'}>
                <div
                  className={`inline-block max-w-[85%] rounded-md px-3 py-2 text-sm ${
                    m.role === 'user' ? 'bg-amber-500/20 text-amber-100' : 'bg-white/5 text-white/85'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.error && <p className="mt-1 text-xs text-red-400">{m.error}</p>}
                  {m.actionLog && m.actionLog.length > 0 && (
                    <ul className="mt-2 space-y-0.5 border-t border-white/10 pt-2 text-xs">
                      {m.actionLog.map((a, j) => (
                        <li key={j} className={a.status === 'applied' ? 'text-emerald-400' : 'text-red-400'}>
                          {a.status === 'applied' ? '✓' : '✕'} {a.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
            {sending && <p className="text-xs text-white/40">Thinking…</p>}
          </div>

          <div className="flex gap-2 border-t border-white/10 p-3">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="Ask your buddy..."
              disabled={sending}
              className="flex-1 rounded-md border border-white/15 bg-[#1a1822] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-amber-400/60 focus:outline-none disabled:opacity-50"
            />
            <button
              type="button"
              onClick={submit}
              disabled={sending || !text.trim()}
              className="rounded-md bg-amber-500 px-3 py-2 text-sm font-medium text-[#13111a] hover:bg-amber-400 disabled:opacity-40"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </>
  )
}
