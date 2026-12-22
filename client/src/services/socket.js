import { io } from 'socket.io-client';

export function roomSocket() {
  return io(import.meta.env.DEV ? window.location.origin : (import.meta.env.VITE_SOCKET_URL || window.location.origin), {
    autoConnect: false,
    reconnectionDelay: 500,
    reconnectionDelayMax: 4000,
    timeout: 6000,
    tryAllTransports: true,
    transports: ['websocket', 'polling']
  });
}
