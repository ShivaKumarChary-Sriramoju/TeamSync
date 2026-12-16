import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import socket from '../services/socket';
import useNotificationStore from '../store/notificationStore';

export default function NotificationBell({ onChatNotification }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const navigate = useNavigate();
  const { notifications, addNotification, markRead, markAllRead } = useNotificationStore();

  useEffect(() => {
    const onNew = (item) => {
      addNotification(item);
      if (item.type === 'chat') onChatNotification?.(item.workspaceId);
    };
    socket.on('notification:new', onNew);
    return () => socket.off('notification:new', onNew);
  }, [addNotification, onChatNotification]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onClick = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={unread ? `Notifications (${unread} unread)` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="menu"
        className="btn-secondary relative p-2 inline-flex items-center justify-center"
      >
        <Bell size={16} strokeWidth={1.5} />
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-mono flex items-center justify-center leading-none">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-80 bg-white border border-border rounded-card shadow-md z-40 overflow-hidden">
          <div className="px-3 py-2 border-b border-border flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-widest text-text-muted">Notifications</span>
            {unread > 0 && (
              <button type="button" onClick={markAllRead} className="text-xs text-accent hover:underline">Mark all read</button>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-border">
            {notifications.length === 0 && (
              <p className="p-4 text-sm text-text-muted text-center">No new notifications.</p>
            )}
            {notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                role="menuitem"
                onClick={() => { markRead(n.id); setOpen(false); navigate(`/workspaces/${n.workspaceId}`); }}
                className={`w-full text-left px-3 py-2.5 text-sm hover:bg-soft-bg transition-colors duration-150 block ${n.read ? 'text-text-muted' : 'font-medium text-text-main'}`}
              >
                <p>{n.text}</p>
                <span className="text-[11px] font-mono text-text-muted">{n.workspaceName}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
