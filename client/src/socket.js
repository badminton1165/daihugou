import { io } from 'socket.io-client';

// 本番環境は同一オリジン、開発環境はViteのHMRを考慮してlocalhost:3001へ接続
const SERVER_URL =
    import.meta.env.PROD ? window.location.origin : 'http://localhost:3001';

const socket = io(SERVER_URL, {
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
});

export default socket;
