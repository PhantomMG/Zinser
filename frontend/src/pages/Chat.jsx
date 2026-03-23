import { useState, useEffect, useRef } from 'react';
import { api } from '../hooks/useApi';
import { Send, Trash2, Bot, User, ShoppingCart, Check, Sparkles, RefreshCw } from 'lucide-react';

const SUGGESTIONS = [
  'How much have I spent this month?',
  'Am I on track with my budget?',
  'What are my biggest spending categories?',
  'Suggest a weekly shopping list for Mercadona',
  'How can I save more this month?',
];

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [lastMsg, setLastMsg]   = useState('');
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  useEffect(() => { loadHistory(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  async function loadHistory() {
    try { setMessages(await api('/chat/history')); } catch {}
  }

  async function send(text) {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput(''); setError(''); setLastMsg(msg);
    setMessages(m => [...m, { role:'user', content: msg, timestamp: new Date().toISOString() }]);
    setLoading(true);
    try {
      const { reply, shoppingItems } = await api('/chat/send', { method:'POST', body: { message: msg } });
      setMessages(m => [...m, { role:'assistant', content: reply, timestamp: new Date().toISOString(), shoppingItems: shoppingItems || null }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  async function addToList(item, msgIdx, itemIdx) {
    await api('/shopping/list', { method:'POST', body: item });
    setMessages(msgs => msgs.map((m, mi) => {
      if (mi !== msgIdx || !m.shoppingItems) return m;
      return { ...m, shoppingItems: m.shoppingItems.map((it, ii) => ii === itemIdx ? { ...it, added: true } : it) };
    }));
  }

  async function addAll(items, msgIdx) {
    for (let i = 0; i < items.length; i++) {
      if (!items[i].added) await addToList(items[i], msgIdx, i);
    }
  }

  async function clearHistory() {
    if (!confirm('Clear chat history?')) return;
    await api('/chat/history', { method:'DELETE' });
    setMessages([]);
  }

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem-48px)] max-w-3xl animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">AI Assistant</h2>
          <p className="text-xs text-slate-400 mt-0.5">GPT-OSS 120B via OpenRouter · knows your full financial context</p>
        </div>
        {messages.length > 0 && (
          <button onClick={clearHistory} className="btn btn-ghost text-xs gap-1.5"><Trash2 size={13}/> Clear</button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-5 pr-1 pb-2">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-6 py-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500/20 to-violet-500/20 flex items-center justify-center">
              <Sparkles size={28} className="text-brand-500" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-slate-600 dark:text-slate-300">Ask me anything about your finances</p>
              <p className="text-sm mt-1">I know your salary, expenses and shopping list</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 max-w-md">
              {SUGGESTIONS.map(s => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-xs px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, msgIdx) => (
          <div key={msgIdx} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
              msg.role === 'assistant'
                ? 'bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-sm'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}>
              {msg.role === 'assistant' ? <Bot size={15}/> : <User size={15}/>}
            </div>

            <div className={`flex flex-col gap-2 ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[78%]`}>
              {/* Bubble */}
              <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'assistant'
                  ? 'bg-white dark:bg-[#1a1d27] border border-slate-100 dark:border-slate-800 shadow-card text-slate-800 dark:text-slate-100 rounded-tl-sm'
                  : 'bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-sm rounded-tr-sm'
              }`}>
                {msg.content}
              </div>

              {/* Shopping suggestions */}
              {msg.shoppingItems?.length > 0 && (
                <div className="w-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-2xl px-4 py-3 space-y-2.5 animate-slide-up">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <ShoppingCart size={12}/> Suggested items
                    </span>
                    {msg.shoppingItems.some(it => !it.added) && (
                      <button onClick={() => addAll(msg.shoppingItems, msgIdx)} className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold hover:underline">
                        Add all
                      </button>
                    )}
                  </div>
                  {msg.shoppingItems.map((item, itemIdx) => (
                    <div key={itemIdx} className="flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.name}
                        {item.quantity > 1 && <span className="text-slate-400 ml-1">×{item.quantity}</span>}
                        {item.estimated_price && <span className="text-slate-400 ml-1.5 text-xs">~€{Number(item.estimated_price).toFixed(2)}</span>}
                      </span>
                      <button
                        onClick={() => addToList(item, msgIdx, itemIdx)}
                        disabled={item.added}
                        className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-medium transition-all ${
                          item.added
                            ? 'bg-emerald-200 dark:bg-emerald-800/50 text-emerald-700 dark:text-emerald-400 cursor-default'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95'
                        }`}
                      >
                        <Check size={11}/> {item.added ? 'Added' : 'Add'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 flex items-center justify-center flex-shrink-0">
              <Bot size={15} className="text-white"/>
            </div>
            <div className="bg-white dark:bg-[#1a1d27] border border-slate-100 dark:border-slate-800 shadow-card rounded-2xl rounded-tl-sm px-4 py-3.5">
              <div className="flex gap-1.5 items-center">
                {[0,150,300].map(d => (
                  <span key={d} className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center justify-between gap-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-xl py-2.5 px-4">
            <p className="text-sm text-rose-500">{error}</p>
            {lastMsg && (
              <button
                onClick={() => { setError(''); send(lastMsg); }}
                className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline flex-shrink-0"
              >
                <RefreshCw size={13} /> Retry
              </button>
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="mt-4 flex gap-2 bg-white dark:bg-[#1a1d27] border border-slate-200 dark:border-slate-700 rounded-2xl p-2 shadow-card">
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder="Ask about your budget, shopping, savings…"
          className="flex-1 !border-none !shadow-none !ring-0 !bg-transparent text-sm !py-1.5 !rounded-none"
          disabled={loading}
        />
        <button
          onClick={() => send()}
          disabled={loading || !input.trim()}
          className="btn btn-primary w-9 h-9 p-0 rounded-xl disabled:opacity-40"
        >
          <Send size={15}/>
        </button>
      </div>
    </div>
  );
}
