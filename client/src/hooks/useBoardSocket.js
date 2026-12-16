import { useEffect, useRef, useState } from 'react';
import socket, { connectSocket } from '../services/socket';
import useAuthStore from '../store/authStore';

export default function useBoardSocket({ workspaceId, boardId, userId, setTasks, onReconnect }) {
  const [isLive, setIsLive] = useState(socket.connected);
  const accessToken = useAuthStore((s) => s.accessToken);
  const wasDisconnected = useRef(false);
  const reconnectRef = useRef(onReconnect);
  useEffect(() => {
    reconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    if (!workspaceId || !boardId) return;
    if (accessToken) connectSocket(accessToken);

    const join = () => socket.emit('workspace:join', workspaceId);
    const isOwnOrOtherBoard = (data) =>
      (data?.actorId && data.actorId === userId) || (data?.boardId && data.boardId !== boardId);

    const stripActor = ({ actorId: _actor, ...task }) => task;

    const onConnect = () => {
      setIsLive(true);
      join();
      if (wasDisconnected.current) {
        wasDisconnected.current = false;
        reconnectRef.current?.();
      }
    };
    const onDisconnect = () => {
      setIsLive(false);
      wasDisconnected.current = true;
    };
    const onConnectError = () => setIsLive(false);

    const onCreated = (data) => {
      if (isOwnOrOtherBoard(data)) return;
      const task = stripActor(data);
      setTasks((prev) => (prev.some((t) => t._id === task._id) ? prev : [...prev, task]));
    };
    const onUpdated = (data) => {
      if (isOwnOrOtherBoard(data)) return;
      const task = stripActor(data);
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    };
    const onDeleted = (data) => {
      if (isOwnOrOtherBoard(data)) return;
      setTasks((prev) => prev.filter((t) => t._id !== data._id));
    };

    if (socket.connected) join();

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('task:created', onCreated);
    socket.on('task:updated', onUpdated);
    socket.on('task:moved', onUpdated);
    socket.on('task:deleted', onDeleted);

    return () => {
      socket.emit('workspace:leave', workspaceId);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('task:created', onCreated);
      socket.off('task:updated', onUpdated);
      socket.off('task:moved', onUpdated);
      socket.off('task:deleted', onDeleted);
    };
  }, [workspaceId, boardId, userId, accessToken, setTasks]);

  return isLive;
}
