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

export default function AdminChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('list'); // 'list' | 'people' | 'thread'
  const [conversations, setConversations] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const lastMsgAt = useRef(null);
  const msgsEndRef = useRef(null);
  const pollRef = useRef(null);
  const convPollRef = useRef(null);

  const adminId = user?.user_id;
  const adminName = user?.full_name || 'Admin';

  const fetchConversations = useCallback(async () => {
    if (!adminId) return;
    const memberships = await sbGet('admin_conversation_members', { admin_id: `eq.${adminId}`, select: 'conversation_id' });
    const convIds = (memberships || []).map(m => m.conversation_id).filter(Boolean);
    if (!convIds.length) { setConversations([]); return; }

    const convList = await Promise.all(convIds.map(async (cid) => {
      const [convArr, members, lastMsgArr] = await Promise.all([
        sbGet('admin_conversations', { id: `eq.${cid}`, select: 'id,created_at' }),
        sbGet('admin_conversation_members', { conversation_id: `eq.${cid}`, select: 'admin_id' }),
        sbGet('admin_messages', { conversation_id: `eq.${cid}`, order: 'created_at.desc', limit: '1', select: 'content,created_at,sender_name,sender_id' }),
      ]);
      if (!convArr?.[0]) return null;
      const otherIds = (members || []).map(m => m.admin_id).filter(id => id !== adminId);
      const otherNames = await Promise.all(otherIds.map(async mid => {
        const acc = await sbGet('admin_accounts', { id: `eq.${mid}`, select: 'display_name,email' });
        return acc?.[0]?.display_name || (acc?.[0]?.email?.split('@')[0] ?? 'Admin');
      }));
      const lastMsg = lastMsgArr?.[0] || null;
      const since24h = new Date(Date.now() - 86400000).toISOString();
      const unreadArr = await sbGet('admin_messages', {
        conversation_id: `eq.${cid}`, sender_id: `neq.${adminId}`, created_at: `gte.${since24h}`, select: 'id',
      });
      return {
        id: cid, created_at: convArr[0].created_at, members: otherNames,
        last_message: lastMsg?.content || '', last_time: lastMsg?.created_at || convArr[0].created_at,
        last_sender: lastMsg?.sender_name || '', unread: (unreadArr || []).length,
      };
    }));

    const valid = convList.filter(Boolean).sort((a, b) => new Date(b.last_time) - new Date(a.last_time));
    setConversations(valid);
    setUnread(valid.reduce((s, c) => s + c.unread, 0));
  }, [adminId]);

  const fetchAdmins = useCallback(async () => {
    if (!adminId) return;
    const rows = await sbGet('admin_accounts', { id: `neq.${adminId}`, select: 'id,display_name,email,role' });
    setAdmins((rows || []).map(a => ({ ...a, display_name: a.display_name || a.email?.split('@')[0] || 'Admin' })));
  }, [adminId]);

  const loadThread = useCallback(async (conv) => {
    setActiveConv(conv);
    setView('thread');
    setLoading(true);
    const msgs = await sbGet('admin_messages', {
      conversation_id: `eq.${conv.id}`, order: 'created_at.asc', limit: '200', select: 'id,sender_id,sender_name,content,created_at',
    });
    const tagged = (msgs || []).map(m => ({ ...m, is_mine: m.sender_id === adminId }));
    setMessages(tagged);
    if (tagged.length) lastMsgAt.current = tagged[tagged.length - 1].created_at;
    setLoading(false);
  }, [adminId]);

  const pollThread = useCallback(async () => {
    if (!activeConv?.id) return;
    const params = { conversation_id: `eq.${activeConv.id}`, order: 'created_at.asc', limit: '50', select: 'id,sender_id,sender_name,content,created_at' };
    if (lastMsgAt.current) params['created_at'] = `gt.${lastMsgAt.current}`;
    const newMsgs = await sbGet('admin_messages', params);
    if (newMsgs?.length) {
      setMessages(prev => {
        const ids = new Set(prev.map(m => m.id));
        const fresh = newMsgs.filter(m => !ids.has(m.id)).map(m => ({ ...m, is_mine: m.sender_id === adminId }));
        if (!fresh.length) return prev;
        lastMsgAt.current = fresh[fresh.length - 1].created_at;
        return [...prev, ...fresh];
      });
    }
  }, [activeConv?.id, adminId]);

  useEffect(() => {
    if (msgsEndRef.current) msgsEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!open || view !== 'thread') return;
    pollRef.current = setInterval(pollThread, 3000);
    return () => clearInterval(pollRef.current);
  }, [open, view, pollThread]);

  useEffect(() => {
    if (!open) return;
    fetchConversations();
    fetchAdmins();
    convPollRef.current = setInterval(fetchConversations, 10000);
    return () => clearInterval(convPollRef.current);
  }, [open, fetchConversations, fetchAdmins]);

  const startConversation = async (targetId) => {
    const myIds = (await sbGet('admin_conversation_members', { admin_id: `eq.${adminId}`, select: 'conversation_id' }) || []).map(m => m.conversation_id);
    const theirIds = (await sbGet('admin_conversation_members', { admin_id: `eq.${targetId}`, select: 'conversation_id' }) || []).map(m => m.conversation_id);
    const shared = myIds.filter(id => theirIds.includes(id));
    if (shared.length) {
      const existing = conversations.find(c => c.id === shared[0]) || { id: shared[0], members: [], last_message: '', unread: 0 };
      loadThread(existing);
      return;
    }
    const newCid = genUUID();
    await sbPost('admin_conversations', { id: newCid, created_by: adminId });
    await sbPost('admin_conversation_members', { conversation_id: newCid, admin_id: adminId });
    await sbPost('admin_conversation_members', { conversation_id: newCid, admin_id: targetId });
    await fetchConversations();
    loadThread({ id: newCid, members: [], last_message: '', unread: 0 });
  };

  const sendMessage = async () => {
    const content = input.trim();
    if (!content || sending || !activeConv) return;
    setSending(true);
    const id = genUUID();
    const now = new Date().toISOString();
    const optimistic = { id, sender_id: adminId, sender_name: adminName, content, created_at: now, is_mine: true };
    setMessages(prev => [...prev, optimistic]);
    lastMsgAt.current = now;
    setInput('');
    await sbPost('admin_messages', { id, conversation_id: activeConv.id, sender_id: adminId, sender_name: adminName, content });
    setSending(false);
  };

  const formatTime = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit', hour12: true });
    return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
  };

  if (!user || user.role !== 'admin') return null;

  return (
    <>
      <style>{`
        #ach-bubble{position:fixed;bottom:28px;right:28px;width:54px;height:54px;border-radius:50%;background:linear-gradient(135deg,#B91C1C,#7F1D1D);box-shadow:0 8px 24px rgba(185,28,28,.45);cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:9000;transition:transform .2s,box-shadow .2s;border:none}
        #ach-bubble:hover{transform:scale(1.08);box-shadow:0 12px 32px rgba(185,28,28,.55)}
        #ach-badge{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;background:#EF4444;color:#fff;font-size:11px;font-weight:700;border-radius:10px;display:flex;align-items:center;justify-content:center;padding:0 4px;border:2px solid #fff}
        #ach-panel{position:fixed;bottom:96px;right:28px;width:360px;height:520px;background:#fff;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.18),0 4px 20px rgba(0,0,0,.12);display:flex;flex-direction:column;overflow:hidden;z-index:9000;border:1px solid #E5E7EB;font-family:'DM Sans','Inter',sans-serif}
        .ach-hd{background:linear-gradient(135deg,#7F1D1D,#B91C1C);padding:14px 16px;display:flex;align-items:center;gap:10px;flex-shrink:0}
        .ach-hd-title{color:#fff;font-size:15px;font-weight:700;flex:1}
        .ach-hd-btn{width:30px;height:30px;border-radius:8px;background:rgba(255,255,255,.15);border:none;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:background .15s}
        .ach-hd-btn:hover{background:rgba(255,255,255,.28)}
        .ach-tabs{display:flex;border-bottom:1px solid #E5E7EB;flex-shrink:0}
        .ach-tab{flex:1;padding:10px;text-align:center;font-size:12px;font-weight:600;color:#6B7280;cursor:pointer;transition:all .15s;border:none;background:none;border-bottom:2px solid transparent}
        .ach-tab.active{color:#B91C1C;border-bottom-color:#B91C1C}
        .ach-body{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:2px}
        .ach-item{display:flex;align-items:center;gap:10px;padding:10px;border-radius:10px;cursor:pointer;transition:background .13s}
        .ach-item:hover{background:#F3F4F6}
        .ach-av{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#B91C1C,#7F1D1D);display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;color:#fff;flex-shrink:0}
        .ach-info{flex:1;min-width:0}
        .ach-name{font-size:13px;font-weight:600;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .ach-preview{font-size:12px;color:#6B7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
        .ach-meta{text-align:right;flex-shrink:0}
        .ach-time{font-size:11px;color:#9CA3AF}
        .ach-unread{display:inline-block;background:#B91C1C;color:#fff;font-size:11px;font-weight:700;min-width:18px;height:18px;border-radius:9px;padding:0 5px;line-height:18px;text-align:center;margin-top:4px}
        .ach-thread{display:flex;flex-direction:column;flex:1;overflow:hidden}
        .ach-thread-hd{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #E5E7EB;flex-shrink:0}
        .ach-back{width:28px;height:28px;border-radius:8px;border:none;background:#F3F4F6;cursor:pointer;display:flex;align-items:center;justify-content:center}
        .ach-thread-name{font-size:14px;font-weight:700;flex:1;color:#111827}
        .ach-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:7px}
        .ach-msg-grp{display:flex;flex-direction:column;gap:3px}
        .ach-msg-grp.mine{align-items:flex-end}
        .ach-msg-grp.theirs{align-items:flex-start}
        .ach-sender{font-size:11px;color:#6B7280;font-weight:600;padding:0 12px;margin-bottom:2px}
        .ach-bbl{max-width:78%;padding:9px 14px;border-radius:18px;font-size:13px;line-height:1.5;word-break:break-word}
        .mine .ach-bbl{background:#B91C1C;color:#fff;border-bottom-right-radius:4px}
        .theirs .ach-bbl{background:#F3F4F6;color:#111827;border-bottom-left-radius:4px}
        .ach-msg-time{font-size:10px;color:#9CA3AF;padding:0 12px}
        .ach-foot{padding:10px 12px;border-top:1px solid #F0F0F0;display:flex;gap:8px;flex-shrink:0;align-items:flex-end}
        .ach-input{flex:1;padding:9px 12px;border-radius:14px;border:1.5px solid #E5E7EB;font-size:13px;font-family:inherit;outline:none;resize:none;max-height:80px;line-height:1.4;transition:border-color .15s}
        .ach-input:focus{border-color:#B91C1C}
        .ach-send{width:38px;height:38px;border-radius:12px;background:#B91C1C;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:background .15s;color:#fff}
        .ach-send:hover{background:#DC2626}
        .ach-send:disabled{opacity:.5;cursor:not-allowed}
        .ach-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#9CA3AF;font-size:13px;padding:20px;text-align:center}
        .ach-spin{width:24px;height:24px;border:3px solid #E5E7EB;border-top-color:#B91C1C;border-radius:50%;animation:achSpin .7s linear infinite;margin:auto}
        @keyframes achSpin{to{transform:rotate(360deg)}}
      `}</style>

      {/* FAB */}
      <button id="ach-bubble" onClick={() => setOpen(o => !o)} title="Admin Chat">
        {open ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        )}
        {unread > 0 && !open && <span id="ach-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {/* Panel */}
      {open && (
        <div id="ach-panel">
          <div className="ach-hd">
            {view === 'thread' ? (
              <button className="ach-hd-btn" onClick={() => { setView('list'); setActiveConv(null); setMessages([]); lastMsgAt.current = null; }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
            ) : null}
            <span className="ach-hd-title">
              {view === 'thread' ? (activeConv?.members?.join(', ') || 'Conversation') : 'Admin Chat'}
            </span>
            <button className="ach-hd-btn" onClick={() => setOpen(false)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          {view !== 'thread' && (
            <div className="ach-tabs">
              <button className={`ach-tab ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>Conversations</button>
              <button className={`ach-tab ${view === 'people' ? 'active' : ''}`} onClick={() => setView('people')}>New Chat</button>
            </div>
          )}

          {view === 'list' && (
            <div className="ach-body">
              {conversations.length === 0 ? (
                <div className="ach-empty">
                  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  <div style={{ fontWeight: 700, color: '#374151' }}>No conversations yet</div>
                  <div>Start one from the New Chat tab</div>
                </div>
              ) : conversations.map(c => (
                <div key={c.id} className="ach-item" onClick={() => loadThread(c)}>
                  <div className="ach-av">{(c.members?.[0] || 'A')[0].toUpperCase()}</div>
                  <div className="ach-info">
                    <div className="ach-name">{c.members?.join(', ') || 'Unknown'}</div>
                    <div className="ach-preview">{c.last_sender ? `${c.last_sender}: ` : ''}{c.last_message || 'No messages yet'}</div>
                  </div>
                  <div className="ach-meta">
                    <div className="ach-time">{formatTime(c.last_time)}</div>
                    {c.unread > 0 && <div className="ach-unread">{c.unread}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {view === 'people' && (
            <div className="ach-body">
              {admins.length === 0 ? (
                <div className="ach-empty">No other admins found</div>
              ) : admins.map(a => (
                <div key={a.id} className="ach-item" onClick={() => startConversation(a.id)}>
                  <div className="ach-av">{(a.display_name || 'A')[0].toUpperCase()}</div>
                  <div className="ach-info">
                    <div className="ach-name">{a.display_name}</div>
                    <div className="ach-preview">{a.role || 'Admin'} • {a.email}</div>
                  </div>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
                </div>
              ))}
            </div>
          )}

          {view === 'thread' && (
            <div className="ach-thread">
              {loading ? (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="ach-spin" /></div>
              ) : (
                <div className="ach-msgs">
                  {messages.length === 0 && <div className="ach-empty"><div>No messages yet. Say hi!</div></div>}
                  {messages.map((m, i) => {
                    const showName = !m.is_mine && (i === 0 || messages[i - 1]?.sender_id !== m.sender_id);
                    return (
                      <div key={m.id} className={`ach-msg-grp ${m.is_mine ? 'mine' : 'theirs'}`}>
                        {showName && <div className="ach-sender">{m.sender_name}</div>}
                        <div className="ach-bbl">{m.content}</div>
                        <div className="ach-msg-time">{formatTime(m.created_at)}</div>
                      </div>
                    );
                  })}
                  <div ref={msgsEndRef} />
                </div>
              )}
              <div className="ach-foot">
                <textarea
                  className="ach-input"
                  rows={1}
                  placeholder="Type a message…"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                />
                <button className="ach-send" onClick={sendMessage} disabled={sending || !input.trim()}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
