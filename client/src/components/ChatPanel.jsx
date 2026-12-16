import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Send, X } from 'lucide-react';
import useWorkspaceChat from '../hooks/useWorkspaceChat';

export default function ChatPanel({ workspaceId, userId, userName, onClose }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const { messages, loading, loadingOlder, hasMore, typingUsers, connStatus, alertType, loadOlder, sendMessage, emitTyping } =
    useWorkspaceChat({ workspaceId, userId, userName });

  const lastId = messages[messages.length - 1]?._id;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lastId]);

  const submit = async (e) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    const ok = await sendMessage(trimmed);
    setSending(false);
    if (ok) setText('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const typers = Object.values(typingUsers);
  const typingLine = typers.length === 1 ? `${typers[0]} is typing...` : typers.length > 1 ? `${typers.join(', ')} are typing...` : '';

  return (
    <aside className="w-full md:w-96 bg-white border-l border-border flex flex-col h-[calc(100vh-65px)] shrink-0">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h2 className="font-bold text-sm uppercase tracking-wide">Team Chat</h2>
        <button type="button" onClick={onClose} title="Close chat" className="btn-secondary p-1.5">
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      {connStatus === 'reconnecting' && (
        <div className="px-4 py-2 bg-soft-bg border-b border-border text-xs text-text-muted font-mono">Reconnecting...</div>
      )}
      {connStatus === 'offline' && (
        <div className="px-4 py-2 bg-danger/10 border-b border-danger/20 text-xs text-danger">
          Connection lost. Messages will send when you are back online
        </div>
      )}
      {alertType === 'failed' && (
        <div className="px-4 py-2 bg-danger/10 border-b border-danger/20 text-xs text-danger flex items-center justify-between gap-2">
          <span>Message failed to send. Tap to retry</span>
          <button type="button" onClick={submit} className="underline font-medium shrink-0">Retry</button>
        </div>
      )}
      {alertType === 'expired' && (
        <div className="px-4 py-2 bg-danger/10 border-b border-danger/20 text-xs text-danger flex items-center justify-between gap-2">
          <span>Session expired. Please sign in again.</span>
          <Link to="/login" className="underline font-medium shrink-0">Sign in</Link>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {hasMore && (
          <button type="button" onClick={loadOlder} disabled={loadingOlder} className="btn-secondary w-full py-1.5 text-xs">
            {loadingOlder ? 'Loading...' : 'Load older messages'}
          </button>
        )}
        {!loading && messages.length === 0 && (
          <p className="text-center text-sm text-text-muted py-8">No messages yet. Say hello to your team.</p>
        )}
        {messages.map((m) => {
          const mine = (m.senderId?._id || m.senderId || '').toString() === userId;
          const time = m.createdAt ? format(new Date(m.createdAt), 'HH:mm') : '';
          return (
            <div key={m._id} className={`flex flex-col max-w-[85%] ${mine ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
              <div className="flex items-center gap-2 mb-1 text-xs">
                <span className="font-medium text-text-main">{m.senderId?.name || 'User'}</span>
                <span className="font-mono text-[11px] text-text-muted">{time}</span>
              </div>
              <div className={`px-3 py-2 rounded-card border text-sm whitespace-pre-wrap break-words ${mine ? 'bg-accent/10 border-accent/25' : 'bg-soft-bg border-border'}`}>
                {m.text}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {typingLine && <p className="px-4 py-1 text-xs font-mono text-text-muted">{typingLine}</p>}

      <form onSubmit={submit} className="p-3 border-t border-border flex gap-2 items-end">
        <textarea
          rows={2}
          value={text}
          onChange={(e) => { setText(e.target.value); emitTyping(Boolean(e.target.value.trim())); }}
          onKeyDown={onKeyDown}
          maxLength={1000}
          placeholder="Message team..."
          className="input-field flex-1 resize-none text-sm"
        />
        <button type="submit" disabled={!text.trim() || sending} className="btn-primary flex items-center gap-1.5 text-sm py-2 px-3">
          <Send size={16} strokeWidth={1.5} /> Send
        </button>
      </form>
    </aside>
  );
}
