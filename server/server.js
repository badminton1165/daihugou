const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
const 本番環境 = process.env.NODE_ENV === 'production';

// 本番環境: ビルド済みReactを静的配信
if (本番環境) {
  const clientDist = path.join(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientDist));
} else {
  // 開発環境: Vite(5173)からのCORSを許可
  app.use(cors({ origin: 'http://localhost:5173' }));
}

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// ルーム情報を管理するMap
// rooms: Map<roomId, { id, members: [{socketId, name, ready}], gameStarted }>
const rooms = new Map();

/**
 * ランダムなルームIDを生成する（6桁英数字）
 */
function generateRoomId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  // 衝突チェック
  if (rooms.has(result)) return generateRoomId();
  return result;
}

/**
 * ルーム状態を全メンバーに送信する
 */
function broadcastRoomUpdate(roomId) {
  const room = rooms.get(roomId);
  if (!room) return;
  io.to(roomId).emit('room_updated', {
    id: room.id,
    members: room.members,
    gameStarted: room.gameStarted,
  });
}

/**
 * ソケットが所属しているルームIDを取得する
 */
function getRoomIdBySocketId(socketId) {
  for (const [roomId, room] of rooms.entries()) {
    if (room.members.some((m) => m.socketId === socketId)) {
      return roomId;
    }
  }
  return null;
}

/**
 * ルームからメンバーを削除し、空なら部屋を削除する
 */
function removeMemberFromRoom(socketId) {
  const roomId = getRoomIdBySocketId(socketId);
  if (!roomId) return;

  const room = rooms.get(roomId);
  room.members = room.members.filter((m) => m.socketId !== socketId);

  if (room.members.length === 0) {
    rooms.delete(roomId);
    console.log(`[Room] ルーム ${roomId} が空になったため削除しました`);
  } else {
    // ゲーム開始後にメンバーが抜けても部屋は維持
    broadcastRoomUpdate(roomId);
  }
}

io.on('connection', (socket) => {
  console.log(`[Connect] socket: ${socket.id}`);

  /**
   * ルーム作成
   * payload: { name: string }
   */
  socket.on('create_room', ({ name }, callback) => {
    if (!name || name.trim() === '') {
      return callback({ success: false, error: 'ニックネームを入力してください' });
    }

    const roomId = generateRoomId();
    const member = { socketId: socket.id, name: name.trim(), ready: false };

    rooms.set(roomId, {
      id: roomId,
      members: [member],
      gameStarted: false,
    });

    socket.join(roomId);
    console.log(`[Room] ${name} がルーム ${roomId} を作成しました`);
    broadcastRoomUpdate(roomId);
    callback({ success: true, roomId });
  });

  /**
   * ルーム参加
   * payload: { name: string, roomId: string }
   */
  socket.on('join_room', ({ name, roomId }, callback) => {
    if (!name || name.trim() === '') {
      return callback({ success: false, error: 'ニックネームを入力してください' });
    }

    const room = rooms.get(roomId);
    if (!room) {
      return callback({ success: false, error: 'ルームが見つかりません。ルームIDを確認してください' });
    }
    if (room.gameStarted) {
      return callback({ success: false, error: 'ゲームはすでに開始されています' });
    }
    if (room.members.length >= 4) {
      return callback({ success: false, error: 'このルームは満室です（最大4人）' });
    }

    const member = { socketId: socket.id, name: name.trim(), ready: false };
    room.members.push(member);

    socket.join(roomId);
    console.log(`[Room] ${name} がルーム ${roomId} に参加しました`);
    broadcastRoomUpdate(roomId);
    callback({ success: true, roomId });
  });

  /**
   * 準備完了トグル
   * payload: { roomId: string }
   */
  socket.on('toggle_ready', ({ roomId }) => {
    const room = rooms.get(roomId);
    if (!room) return;

    const member = room.members.find((m) => m.socketId === socket.id);
    if (!member) return;

    member.ready = !member.ready;
    console.log(`[Ready] ${member.name} -> ${member.ready ? '準備完了' : '解除'} (${roomId})`);

    broadcastRoomUpdate(roomId);

    // 全員準備完了かつ2人以上でゲーム開始
    const allReady =
      room.members.length >= 2 && room.members.every((m) => m.ready);

    if (allReady) {
      room.gameStarted = true;
      console.log(`[Game] ルーム ${roomId} のゲームを開始します`);
      io.to(roomId).emit('game_start', { roomId });
    }
  });

  /**
   * 手動退出
   * payload: { roomId: string }
   */
  socket.on('leave_room', ({ roomId }) => {
    socket.leave(roomId);
    removeMemberFromRoom(socket.id);
    console.log(`[Leave] socket ${socket.id} がルーム ${roomId} を退出しました`);
  });

  /**
   * 切断時の自動退出
   */
  socket.on('disconnect', () => {
    removeMemberFromRoom(socket.id);
    console.log(`[Disconnect] socket: ${socket.id}`);
  });
});

// 本番環境: Reactのクライアントサイドルーティングのフォールバック
if (本番環境) {
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'client', 'dist', 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🃏 大富豪Online サーバー起動中: http://localhost:${PORT}`);
});
