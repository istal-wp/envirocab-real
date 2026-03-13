import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../lib/AuthContext';
import { sbGet, SUPABASE_URL, SUPABASE_ANON_KEY } from '../lib/supabase';

function genUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

async function sbPost(table, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(body),
  });
  return res.ok;
}

async function sbPatch(table, filter, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}`, {
    method: 'PATCH',
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(body),
  });
  return res.ok;
}

export default function PassengerChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [conv, setConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const lastCreatedAt = useRef(null);
  const msgsEndRef = useRef(null);
  const pollRef = useRef(null);

  const customerId = user?.customer_id;
  const customerName = user?.full_name || 'Passenger';

  const getOrCreateConv = useCallback(async () => {
    if (!customerId) return null;
    const rows = await sbGet('core2_passenger_conversations', {
      customer_id: `eq.${customerId}`, select: 'id,customer_id,customer_name,status,created_at', order: 'created_at.desc', limit: '1',
    });
    if (rows?.[0]) return rows[0];
    const id = genUUID();
    await sbPost('core2_passenger_conversations', { id, customer_id: customerId, customer_name: customerName, status: 'open' });
    return { id, customer_id: customerId, customer_name: customerName, status: 'open' };
  }, [customerId, customerName]);

  const fetchMessages = useCallback(async (convId, since = null) => {
    const params = { conversation_id: `eq.${convId}`, select: 'id,sender_type,sender_name,content,created_at', order: 'created_at.asc', limit: '200' };
    if (since) params['created_at'] = `gt.${since}`;
    return await sbGet('core2_passenger_messages', params);
  }, []);

  const poll = useCallback(async () => {
    if (!conv?.id) return;
    const newMsgs = await fetchMessages(conv.id, lastCreatedAt.current);
    if (newMsgs?.length) {
      setMessages(prev => {
        const ids = new Set(prev.map(m => m.id));
        const fresh = newMsgs.filter(m => !ids.has(m.id));
        if (!fresh.length) return prev;
        lastCreatedAt.current = fresh[fresh.length - 1].created_at;
        if (!open) setUnread(u => u + fresh.filter(m => m.sender_type !== 'passenger').length);
        return [...prev, ...fresh];
      });
    }
  }, [conv?.id, open, fetchMessages]);

  useEffect(() => {
    if (msgsEndRef.current) msgsEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!conv) return;
    pollRef.current = setInterval(poll, 3000);
    return () => clearInterval(pollRef.current);
  }, [conv, poll]);

  const openChat = async () => {
    setOpen(true);
    setUnread(0);
    if (conv) return;
    setLoading(true);
    const c = await getOrCreateConv();
    setConv(c);
    if (c) {
      const msgs = await fetchMessages(c.id);
      setMessages(msgs || []);
      if (msgs?.length) lastCreatedAt.current = msgs[msgs.length - 1].created_at;
    }
    setLoading(false);
  };

  const sendMessage = async () => {
    const content = input.trim();
    if (!content || sending || !conv) return;
    setSending(true);
    const id = genUUID();
    const now = new Date().toISOString();
    const optimistic = { id, conversation_id: conv.id, sender_type: 'passenger', sender_name: customerName, content, created_at: now };
    setMessages(prev => [...prev, optimistic]);
    lastCreatedAt.current = now;
    setInput('');
    const ok = await sbPost('core2_passenger_messages', { id, conversation_id: conv.id, sender_type: 'passenger', sender_name: customerName, content });
    if (ok) await sbPatch('core2_passenger_conversations', `id=eq.${conv.id}`, { updated_at: now });
    setSending(false);
  };

  const formatTime = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  if (!user || user.role !== 'passenger') return null;

  return (
    <>
      <style>{`
        #pch-fab{position:fixed;bottom:76px;right:20px;z-index:400;width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,#00D084,#00A86B);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 20px rgba(0,168,107,.45);transition:box-shadow .2s}
        #pch-fab:hover{box-shadow:0 6px 26px rgba(0,168,107,.6)}
        #pch-badge{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#E84040;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff}
        #pch-panel{position:fixed;bottom:140px;right:20px;width:340px;height:480px;background:#fff;border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.18),0 4px 20px rgba(0,0,0,.1);display:flex;flex-direction:column;overflow:hidden;z-index:401;border:1px solid #E5E7EB;font-family:'DM Sans','Inter',sans-serif}
        .pch-hd{background:linear-gradient(135deg,#00A86B,#005A38);padding:14px 16px;display:flex;align-items:center;gap:10px;flex-shrink:0}
        .pch-hd-av{width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:800;color:#fff;border:2px solid rgba(255,255,255,.3);flex-shrink:0}
        .pch-hd-info{flex:1}
        .pch-hd-title{color:#fff;font-size:14px;font-weight:700}
        .pch-hd-sub{font-size:11px;color:rgba(255,255,255,.8);margin-top:1px}
        .pch-close{width:28px;height:28px;border-radius:8px;background:rgba(255,255,255,.15);border:none;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center}
        .pch-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:6px}
        .pch-msg-row{display:flex;flex-direction:column;gap:2px}
        .pch-msg-row.mine{align-items:flex-end}
        .pch-msg-row.theirs{align-items:flex-start}
        .pch-bubble{max-width:80%;padding:9px 13px;border-radius:17px;font-size:13px;line-height:1.5;word-break:break-word}
        .pch-msg-row.mine .pch-bubble{background:#00A86B;color:#fff;border-bottom-right-radius:4px}
        .pch-msg-row.theirs .pch-bubble{background:#F3F4F6;color:#111827;border-bottom-left-radius:4px}
        .pch-msg-time{font-size:10px;color:#9CA3AF;padding:0 2px}
        .pch-foot{padding:10px 12px;border-top:1px solid #F0F0F0;display:flex;gap:8px;flex-shrink:0;align-items:flex-end}
        .pch-input{flex:1;padding:9px 12px;border-radius:14px;border:1.5px solid #E5E7EB;font-size:13px;font-family:inherit;outline:none;resize:none;max-height:80px;line-height:1.4;transition:border-color .15s}
        .pch-input:focus{border-color:#00A86B}
        .pch-send{width:38px;height:38px;border-radius:12px;background:#00A86B;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:background .15s;color:#fff}
        .pch-send:hover{background:#00D084}
        .pch-send:disabled{opacity:.5;cursor:not-allowed}
        .pch-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#9CA3AF;font-size:13px;text-align:center;padding:20px}
        .pch-loading{flex:1;display:flex;align-items:center;justify-content:center}
        .pch-spinner{width:24px;height:24px;border:3px solid #E5E7EB;border-top-color:#00A86B;border-radius:50%;animation:pchSpin .7s linear infinite}
        @keyframes pchSpin{to{transform:rotate(360deg)}}
      `}</style>

      {/* FAB button */}
      <button id="pch-fab" onClick={open ? () => setOpen(false) : openChat} title="Chat with Support">
        {open ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        )}
        {unread > 0 && !open && <span id="pch-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {/* Chat panel */}
      {open && (
        <div id="pch-panel">
          <div className="pch-hd">
            <div className="pch-hd-av">EC</div>
            <div className="pch-hd-info">
              <div className="pch-hd-title">Support</div>
              <div className="pch-hd-sub">● Online — We reply fast!</div>
            </div>
            <button className="pch-close" onClick={() => setOpen(false)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          {loading ? (
            <div className="pch-loading"><div className="pch-spinner" /></div>
          ) : messages.length === 0 ? (
            <div className="pch-msgs">
              <div className="pch-empty">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                <div style={{ fontWeight: 700, color: '#374151', fontSize: 14 }}>Start the conversation</div>
                <div>Send a message and our team will reply as soon as possible.</div>
              </div>
            </div>
          ) : (
            <div className="pch-msgs">
              {messages.map(m => (
                <div key={m.id} className={`pch-msg-row ${m.sender_type === 'passenger' ? 'mine' : 'theirs'}`}>
                  {m.sender_type !== 'passenger' && <div style={{ fontSize: 11, color: '#6B7280', fontWeight: 600, paddingLeft: 4 }}>{m.sender_name}</div>}
                  <div className="pch-bubble">{m.content}</div>
                  <div className="pch-msg-time">{formatTime(m.created_at)}</div>
                </div>
              ))}
              <div ref={msgsEndRef} />
            </div>
          )}

          <div className="pch-foot">
            <textarea
              className="pch-input"
              rows={1}
              placeholder="Type a message…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            />
            <button className="pch-send" onClick={sendMessage} disabled={sending || !input.trim()}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
