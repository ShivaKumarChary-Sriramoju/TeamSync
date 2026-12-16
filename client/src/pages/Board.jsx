import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import socket from '../services/socket';
import useAuthStore from '../store/authStore';
import usePermissions from '../hooks/usePermissions';
import useBoardSocket from '../hooks/useBoardSocket';
import TaskCard from '../components/TaskCard';
import ChatPanel from '../components/ChatPanel';
import ChatErrorBoundary from '../components/ChatErrorBoundary';
import { ArrowLeft, MessageSquare, Users, Plus } from 'lucide-react';

const COLS = [{ id: 'todo', name: 'To Do' }, { id: 'inprogress', name: 'In Progress' }, { id: 'done', name: 'Done' }];

const getErrorText = (err) => {
  const status = err.response?.status;
  if (status === 401) return 'Session expired. Please sign in again.';
  if (status === 404) return 'Workspace or board not found.';
  if (status === 403) return 'You do not have access to this board.';
  if (!err.response || err.code === 'ECONNABORTED' || status >= 500) return 'Cannot reach the server. Please try again.';
  return err.response?.data?.message || 'Unable to load board. Please try again.';
};

export default function Board() {
  const { id } = useParams();
  const [ws, setWs] = useState(null);
  const [board, setBoard] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [title, setTitle] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const user = useAuthStore((s) => s.user);
  const uid = user?._id?.toString();
  const perms = usePermissions(ws, uid);

  const loadBoard = useCallback(async () => {
    try {
      const [wsRes, bRes] = await Promise.all([api.get(`/workspaces/${id}`), api.get(`/workspaces/${id}/boards`)]);
      let b = bRes.data[0];
      if (!b) b = (await api.post(`/workspaces/${id}/boards`, { title: 'Main Board' })).data;
      const tRes = await api.get(`/workspaces/${id}/boards/${b._id}/tasks`);
      setWs(wsRes.data);
      setBoard(b);
      setTasks(tRes.data);
      setError('');
    } catch (err) {
      setError(getErrorText(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  const retryBoard = () => {
    setLoading(true);
    setError('');
    loadBoard();
  };

  useEffect(() => { Promise.resolve().then(loadBoard); }, [loadBoard]);

  const isLive = useBoardSocket({ workspaceId: id, boardId: board?._id, userId: uid, setTasks, onReconnect: loadBoard });

  useEffect(() => {
    const onMsg = (msg) => {
      if (msg.workspaceId && msg.workspaceId !== id) return;
      if ((msg.senderId?._id || msg.senderId || '').toString() === uid) return;
      if (showChat) {
        api.post(`/workspaces/${id}/chat/read`).catch(() => {});
      } else {
        setUnreadCount((c) => c + 1);
      }
    };
    socket.on('chat:message', onMsg);
    return () => socket.off('chat:message', onMsg);
  }, [id, uid, showChat]);

  const toggleChat = () => {
    const next = !showChat;
    setShowChat(next);
    if (next) {
      setUnreadCount(0);
      api.post(`/workspaces/${id}/chat/read`).catch(() => {});
    }
  };

  const addTask = async (e) => {
    e.preventDefault();
    if (!title.trim() || !board) return;
    const body = { title, columnId: 'todo', order: tasks.length, ...(assigneeId ? { assigneeId } : {}) };
    const res = await api.post(`/workspaces/${id}/boards/${board._id}/tasks`, body);
    setTasks((prev) => (prev.some((t) => t._id === res.data._id) ? prev : [...prev, res.data]));
    setTitle('');
    setShowAdd(false);
  };

  const move = async (task, toCol) => {
    const prevCol = task.columnId;
    setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, columnId: toCol } : t)));
    try {
      await api.patch(`/workspaces/${id}/boards/${board._id}/tasks/${task._id}/move`, { columnId: toCol, order: 0 });
    } catch {
      setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, columnId: prevCol } : t)));
    }
  };

  const getAssignee = (aId) => {
    if (!aId) return null;
    const str = (aId?._id || aId).toString();
    const m = ws?.members?.find((mem) => (mem.userId?._id || mem.userId || '').toString() === str);
    return m?.userId?.name || m?.userId?.email || 'Assigned';
  };

  if (error) {
    return (
      <div className="min-h-screen bg-soft-bg flex items-center justify-center p-6">
        <div className="card max-w-md w-full text-center space-y-4">
          <h2 className="text-lg font-bold text-danger">Could not load board</h2>
          <p className="text-sm text-text-muted">{error}</p>
          <div className="flex gap-3 justify-center">
            <button type="button" onClick={retryBoard} className="btn-primary">Try again</button>
            <Link to="/" className="btn-secondary">Back to Workspaces</Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !ws || !board) {
    return <div className="p-6 text-center text-text-muted font-mono text-sm">Loading board...</div>;
  }

  return (
    <div className="min-h-screen bg-soft-bg flex flex-col">
      <header className="bg-white border-b border-border px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Link to="/" className="text-text-muted hover:text-text-main"><ArrowLeft size={20} strokeWidth={1.5} /></Link>
          <h1 className="font-bold text-xl">{ws.name}</h1>
          <span className="font-mono text-xs uppercase px-2 py-0.5 bg-soft-bg border border-border rounded">{board.title}</span>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-text-muted">
            <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-success' : 'bg-border'}`} />
            {isLive ? 'Live' : 'Offline'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {perms.canManageTasks && (
            <button onClick={() => setShowAdd(!showAdd)} className="btn-primary flex items-center gap-1.5 text-sm py-1.5 px-3">
              <Plus size={16} strokeWidth={1.5} /> New Task
            </button>
          )}
          <button type="button" onClick={toggleChat} className="btn-secondary flex items-center gap-1.5 text-sm py-1.5 px-3">
            <MessageSquare size={16} strokeWidth={1.5} /> Chat
            {unreadCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-mono leading-none rounded-full bg-danger text-white">
                {unreadCount}
              </span>
            )}
          </button>
          <Link to={`/workspaces/${id}/settings`} className="btn-secondary flex items-center gap-1.5 text-sm py-1.5 px-3">
            <Users size={16} strokeWidth={1.5} /> Members
          </Link>
        </div>
      </header>

      {showAdd && (
        <form onSubmit={addTask} className="card max-w-xl mx-6 mt-4 flex gap-3 items-center">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title..." className="input-field flex-1" required />
          <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="input-field">
            <option value="">Unassigned</option>
            {ws.members.map((m) => {
              const mId = (m.userId?._id || m.userId || '').toString();
              return <option key={mId} value={mId}>{m.userId?.name || m.userId?.email || 'User'}</option>;
            })}
          </select>
          <button type="submit" className="btn-primary">Add</button>
        </form>
      )}

      <div className="flex-1 flex flex-col md:flex-row">
        <main className="p-6 flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {COLS.map((col) => (
            <div key={col.id} className="bg-white border border-border rounded-card p-4">
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-sm uppercase tracking-wide">{col.name}</h2>
                <span className="text-xs font-mono text-text-muted">{tasks.filter((t) => t.columnId === col.id).length}</span>
              </div>
              <div className="space-y-3">
                {tasks.filter((t) => t.columnId === col.id).map((t) => {
                  const canMove = Boolean(perms.canManageTasks || (uid && t.assigneeId && (t.assigneeId?._id || t.assigneeId).toString() === uid));
                  return <TaskCard key={t._id} task={t} assignee={getAssignee(t.assigneeId)} canMove={canMove} onMove={move} />;
                })}
              </div>
            </div>
          ))}
        </main>
        {showChat && (
          <ChatErrorBoundary>
            <ChatPanel workspaceId={id} userId={uid} userName={user?.name || 'User'} onClose={() => setShowChat(false)} />
          </ChatErrorBoundary>
        )}
      </div>
    </div>
  );
}
