import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { LogOut } from 'lucide-react';
import useAuthStore from '../store/authStore';
import NotificationBell from '../components/NotificationBell';

const getErrorText = (err) => {
  const status = err.response?.status;
  if (!err.response || err.code === 'ECONNABORTED' || status >= 500) {
    return 'Cannot reach the server. Please try again.';
  }
  return err.response?.data?.message || 'Failed to load workspaces.';
};

export default function Workspaces() {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [name, setName] = useState('');
  const [createError, setCreateError] = useState('');
  const { user, logout } = useAuthStore();

  const loadWorkspaces = useCallback(async () => {
    try {
      const res = await api.get('/workspaces');
      setWorkspaces(res.data);
      setLoadError('');
    } catch (err) {
      setLoadError(getErrorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const retryLoad = () => {
    setLoading(true);
    setLoadError('');
    loadWorkspaces();
  };

  useEffect(() => { Promise.resolve().then(loadWorkspaces); }, [loadWorkspaces]);

  const incrementUnread = useCallback((wsId) => {
    setWorkspaces((prev) =>
      prev.map((w) => (w._id === wsId ? { ...w, unreadCount: (w.unreadCount || 0) + 1 } : w))
    );
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setCreateError('');
    try {
      const res = await api.post('/workspaces', { name });
      setWorkspaces([...workspaces, res.data]);
      setName('');
    } catch (err) { setCreateError(getErrorText(err)); }
  };

  if (loading) return <div className="p-6 text-center text-text-muted font-mono text-sm">Loading...</div>;

  return (
    <div className="min-h-screen bg-soft-bg">
      <header className="bg-white border-b border-border px-6 py-4 flex justify-between items-center">
        <h1 className="font-bold text-xl">TeamSync</h1>
        <div className="flex items-center gap-3">
          <NotificationBell onChatNotification={incrementUnread} />
          <span className="text-sm font-medium">{user?.name || 'User'}</span>
          <button onClick={logout} className="btn-secondary flex items-center gap-2 px-3 py-1 text-sm">
            <LogOut size={16} strokeWidth={1.5} /> Logout
          </button>
        </div>
      </header>
      <main className="p-6 max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold mb-6">Your Workspaces</h2>
        {loadError ? (
          <div className="card max-w-md space-y-3 mb-8">
            <p className="text-sm text-danger font-medium">{loadError}</p>
            <button type="button" onClick={retryLoad} className="btn-primary text-sm">Try again</button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 mb-8">
            {workspaces.map((w) => (
              <Link key={w._id} to={`/workspaces/${w._id}`} className="workspace-card flex justify-between items-start gap-3">
                <div>
                  <h3 className="font-bold">{w.name}</h3>
                  <p className="text-xs text-text-muted mt-2 font-mono uppercase tracking-widest">{w.members.length} member(s)</p>
                </div>
                {w.unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-danger text-white text-xs font-mono leading-none">
                    {w.unreadCount}
                  </span>
                )}
              </Link>
            ))}
            {workspaces.length === 0 && <p className="text-text-muted col-span-2">No workspaces yet.</p>}
          </div>
        )}
        {createError && <div className="text-danger mb-4 text-sm font-medium bg-danger/10 p-3 rounded-button">{createError}</div>}
        <form onSubmit={create} className="card max-w-sm">
          <p className="text-xs font-mono uppercase tracking-widest text-text-muted mb-2">New Workspace</p>
          <input value={name} onChange={(e) => setName(e.target.value)} className="input-field w-full mb-3" required placeholder="Workspace name" />
          <button type="submit" className="btn-primary w-full">Create</button>
        </form>
      </main>
    </div>
  );
}
