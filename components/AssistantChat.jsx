'use client';

import { useEffect, useRef, useState } from 'react';

const START = 'Здравствуйте! Помогите мне создать портфолио.';

// Only what people should see: the user's own words and Claude's text (tool calls stay hidden).
function visible(messages) {
  const out = [];
  for (const m of messages) {
    if (m.role === 'user' && typeof m.content === 'string') out.push({ who: 'me', text: m.content });
    if (m.role === 'assistant' && Array.isArray(m.content)) {
      const text = m.content.filter(b => b.type === 'text').map(b => b.text).join('\n\n').trim();
      if (text) out.push({ who: 'ai', text });
    }
  }
  return out;
}

export default function AssistantChat({ userId, slug: initialSlug }) {
  const key = `ustat-assistant-${userId}`;
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [slug, setSlug] = useState(initialSlug);
  const bottom = useRef(null);

  // the conversation survives a page reload on this device
  useEffect(() => {
    try { setMessages(JSON.parse(localStorage.getItem(key)) || []); } catch { /* start fresh */ }
  }, [key]);
  useEffect(() => {
    if (messages.length) localStorage.setItem(key, JSON.stringify(messages));
    bottom.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages, key, busy]);

  async function send(content) {
    content = content.trim();
    if (!content || busy) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next); setText(''); setError(''); setBusy(true);
    try {
      const res = await fetch('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessages(messages); setText(content); // give the message back so it can be resent
        setError(data.error || 'Что-то пошло не так. Попробуйте ещё раз.');
      } else {
        setMessages([...next, ...data.added]);
        if (data.slug) setSlug(data.slug);
      }
    } catch {
      setMessages(messages); setText(content);
      setError('Нет связи с сервером. Проверьте интернет.');
    } finally { setBusy(false); }
  }

  function reset() {
    if (!confirm('Начать разговор заново? Всё, что уже сохранено в профиле, останется.')) return;
    localStorage.removeItem(key); setMessages([]); setError('');
  }

  const shown = visible(messages);
  return (
    <div className="chat card">
      <div className="chat-log" aria-live="polite">
        <div className="bubble ai">
          Привет! Я помощник Ustat. Задам несколько вопросов о вас и ваших работах и сам соберу портфолио прямо на сайте.
          Отвечайте своими словами — тексты я оформлю, а перед сохранением больших текстов покажу их вам.
        </div>
        {shown.map((m, i) => <div key={i} className={'bubble ' + m.who}>{m.text}</div>)}
        {busy && <div className="bubble ai typing" aria-label="Помощник печатает"><i /><i /><i /></div>}
        <div ref={bottom} />
      </div>

      {error && <p className="msg err" role="alert">{error}</p>}

      {shown.length === 0 ? (
        <button className="btn big" type="button" onClick={() => send(START)} disabled={busy}>Начать</button>
      ) : (
        <form className="chat-form" onSubmit={e => { e.preventDefault(); send(text); }}>
          <textarea value={text} onChange={e => setText(e.target.value)} rows={2} maxLength={2000} placeholder="Ваш ответ…" aria-label="Ваш ответ"
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text); } }} />
          <button className="btn" type="submit" disabled={busy || !text.trim()}>{busy ? '…' : 'Отправить'}</button>
        </form>
      )}

      <div className="chat-foot">
        {slug && <a href={`/u/${slug}`} target="_blank" rel="noopener noreferrer">Посмотреть портфолио ↗</a>}
        {shown.length > 0 && <button type="button" className="linkish" onClick={reset}>Начать заново</button>}
      </div>
    </div>
  );
}
