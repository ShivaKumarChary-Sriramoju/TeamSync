import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';
import socket from '../services/socket';
import { toast } from '../store/toastStore';

export default function useWorkspaceChat({ workspaceId, userId, userName }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const [connStatus, setConnStatus] = useState(() => (navigator.onLine === false || !socket.connected ? 'offline' : 'connected'));
  const [alertType, setAlertType] = useState('');
  const timersRef = useRef({});
  const lastTypedRef = useRef(0);
  const wasDisconnected = useRef(false);

  const handleApiError = useCallback((err, isSend = false) => {
    if (err.response?.status === 401) {
      setAlertType('expired');
      toast('Session expired. Please sign in again.', 'error');
    } else if (isSend) {
      setAlertType('failed');
      toast('Message failed to send. Tap to retry', 'error');
    }
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      const res = await api.get(`/workspaces/${workspaceId}/messages`);
      setMessages(res.data);
      setHasMore(res.data.length === 30);
    } catch (err) {
      handleApiError(err, false);
    } finally {
      setLoading(false);
    }
  }, [workspaceId, handleApiError]);

  useEffect(() => { Promise.resolve().then(loadMessages); }, [loadMessages]);

  useEffect(() => {
    const timers = timersRef.current;
    const clearTyper = (id) => setTypingUsers((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    const onMessage = (msg) => {
      if (msg.workspaceId && msg.workspaceId !== workspaceId) return;
      if ((msg.senderId?._id || msg.senderId || '').toString() === userId) return;
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
    };
    const onTyping = ({ userId: typerId, name, isTyping }) => {
      if (!typerId || typerId === userId) return;
      clearTimeout(timers[typerId]);
      if (!isTyping) return clearTyper(typerId);
      setTypingUsers((prev) => ({ ...prev, [typerId]: name || 'Someone' }));
      timers[typerId] = setTimeout(() => clearTyper(typerId), 2000);
    };
    const onDisconnect = () => {
      wasDisconnected.current = true;
      setConnStatus('offline');
      toast('Connection lost. Messages will send when you are back online', 'error');
    };
    const onReconnectAttempt = () => {
      setConnStatus((prev) => {
        if (prev !== 'reconnecting') toast('Reconnecting...', 'info');
        return 'reconnecting';
      });
    };
    const onConnect = () => {
      setConnStatus('connected');
      if (wasDisconnected.current) {
        wasDisconnected.current = false;
        loadMessages();
      }
    };
    const onOffline = () => onDisconnect();

    socket.on('chat:message', onMessage);
    socket.on('chat:typing', onTyping);
    socket.on('disconnect', onDisconnect);
    socket.on('connect', onConnect);
    socket.io.on('reconnect_attempt', onReconnectAttempt);
    window.addEventListener('offline', onOffline);
    return () => {
      socket.off('chat:message', onMessage);
      socket.off('chat:typing', onTyping);
      socket.off('disconnect', onDisconnect);
      socket.off('connect', onConnect);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      window.removeEventListener('offline', onOffline);
      Object.values(timers).forEach(clearTimeout);
    };
  }, [workspaceId, userId, loadMessages]);

  const loadOlder = async () => {
    if (!messages.length || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const res = await api.get(`/workspaces/${workspaceId}/messages?before=${messages[0]._id}`);
      setHasMore(res.data.length === 30);
      setMessages((prev) => {
        const seen = new Set(prev.map((m) => m._id));
        return [...res.data.filter((m) => !seen.has(m._id)), ...prev];
      });
    } catch (err) {
      handleApiError(err, false);
    } finally {
      setLoadingOlder(false);
    }
  };

  const emitTyping = (isTyping = true) => {
    const now = Date.now();
    if (isTyping && now - lastTypedRef.current < 1000) return;
    lastTypedRef.current = isTyping ? now : 0;
    socket.emit('chat:typing', { workspaceId, name: userName, isTyping });
  };

  const sendMessage = async (text) => {
    setAlertType('');
    try {
      const res = await api.post(`/workspaces/${workspaceId}/messages`, { text });
      emitTyping(false);
      setMessages((prev) => (prev.some((m) => m._id === res.data._id) ? prev : [...prev, res.data]));
      return true;
    } catch (err) {
      handleApiError(err, true);
      return false;
    }
  };

  return { messages, loading, loadingOlder, hasMore, typingUsers, connStatus, alertType, loadOlder, sendMessage, emitTyping };
}
