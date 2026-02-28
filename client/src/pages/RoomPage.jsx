import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import socket from '../socket';

// スロットマシーン風のカードアイコン
const AVATARS = ['🎴', '🃏', '🀄', '🎰', '♠', '♥', '♦', '♣'];

function RoomPage() {
    const { roomId } = useParams();
    const navigate = useNavigate();

    const [room, setRoom] = useState(null);
    const [コピー済み, setコピー済み] = useState(false);
    const [myReady, setMyReady] = useState(false);
    const [countdown, setCountdown] = useState(null);

    // 自分のソケットIDをもとに準備状態を同期
    useEffect(() => {
        if (!room) return;
        const me = room.members.find((m) => m.socketId === socket.id);
        if (me) setMyReady(me.ready);
    }, [room]);

    // Socket.io イベントリスナー
    useEffect(() => {
        const handleRoomUpdated = (data) => {
            setRoom(data);
        };

        const handleGameStart = ({ roomId: startedRoomId }) => {
            if (startedRoomId === roomId) {
                // カウントダウン後にゲーム画面へ遷移
                setCountdown(3);
            }
        };

        socket.on('room_updated', handleRoomUpdated);
        socket.on('game_start', handleGameStart);

        return () => {
            socket.off('room_updated', handleRoomUpdated);
            socket.off('game_start', handleGameStart);
        };
    }, [roomId, navigate]);

    // カウントダウン処理
    useEffect(() => {
        if (countdown === null) return;
        if (countdown === 0) {
            navigate(`/game/${roomId}`);
            return;
        }
        const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [countdown, roomId, navigate]);

    // ルームID未参加の場合は即座にロビーへ戻す保護
    useEffect(() => {
        if (!roomId) navigate('/');
    }, [roomId, navigate]);

    // 準備完了トグル
    const handleToggleReady = () => {
        socket.emit('toggle_ready', { roomId });
    };

    // 退出
    const handleLeave = () => {
        socket.emit('leave_room', { roomId });
        navigate('/');
    };

    // ルームIDをクリップボードにコピー
    const handleCopyRoomId = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(roomId);
            setコピー済み(true);
            setTimeout(() => setコピー済み(false), 2000);
        } catch {
            // フォールバック
        }
    }, [roomId]);

    // 全員準備完了判定
    const allReady =
        room && room.members.length >= 2 && room.members.every((m) => m.ready);

    if (countdown !== null) {
        return (
            <div className="lobby-bg">
                <div className="countdown-overlay">
                    <div className="countdown-number">{countdown}</div>
                    <p className="countdown-text">ゲーム開始！</p>
                </div>
            </div>
        );
    }

    return (
        <div className="lobby-bg">
            <div className="room-container">
                {/* ヘッダー */}
                <header className="room-header">
                    <button
                        id="leave-room-btn"
                        className="btn-ghost"
                        onClick={handleLeave}
                        aria-label="ロビーに戻る"
                    >
                        ← 退出
                    </button>
                    <h1 className="room-title">🃏 待機室</h1>
                    <div style={{ width: 64 }} />
                </header>

                {/* ルームID表示 */}
                <div className="card glass-card room-id-card">
                    <p className="room-id-label">合言葉（ルームID）</p>
                    <div className="room-id-display">
                        <span className="room-id-text">{roomId}</span>
                        <button
                            id="copy-room-id-btn"
                            className={`copy-btn ${コピー済み ? 'copied' : ''}`}
                            onClick={handleCopyRoomId}
                            aria-label="ルームIDをコピー"
                        >
                            {コピー済み ? '✅ コピー済み' : '📋 コピー'}
                        </button>
                    </div>
                    <p className="room-id-hint">友達にこのIDを教えて招待しよう！</p>
                </div>

                {/* メンバーリスト */}
                <div className="card glass-card members-card">
                    <h2 className="members-title">
                        参加者 <span className="member-count">{room ? room.members.length : 0}/4</span>
                    </h2>

                    <div className="members-grid">
                        {/* 参加済みメンバー */}
                        {room &&
                            room.members.map((member, idx) => {
                                const isMe = member.socketId === socket.id;
                                return (
                                    <div
                                        key={member.socketId}
                                        className={`member-item ${member.ready ? 'member-ready' : ''} ${isMe ? 'member-me' : ''}`}
                                    >
                                        <div className="member-avatar">
                                            {AVATARS[idx % AVATARS.length]}
                                        </div>
                                        <div className="member-info">
                                            <span className="member-name">
                                                {member.name}
                                                {isMe && <span className="me-badge"> (あなた)</span>}
                                            </span>
                                            <span
                                                className={`ready-badge ${member.ready ? 'badge-ready' : 'badge-waiting'}`}
                                            >
                                                {member.ready ? '✅ 準備完了' : '⏳ 待機中'}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}

                        {/* 空きスロット */}
                        {room &&
                            Array.from({ length: 4 - room.members.length }).map((_, i) => (
                                <div key={`empty-${i}`} className="member-item member-empty">
                                    <div className="member-avatar empty-avatar">？</div>
                                    <div className="member-info">
                                        <span className="member-name empty-name">参加者を待っています...</span>
                                    </div>
                                </div>
                            ))}
                    </div>

                    {/* 全員準備完了バナー */}
                    {allReady && (
                        <div className="all-ready-banner">
                            🎉 全員準備完了！ゲームを開始します...
                        </div>
                    )}

                    {/* 人数不足の警告 */}
                    {room && room.members.length < 2 && (
                        <div className="warning-banner">
                            👥 あと {2 - room.members.length} 人参加するとゲームを開始できます
                        </div>
                    )}
                </div>

                {/* 準備完了ボタン */}
                <button
                    id="ready-btn"
                    className={`btn ${myReady ? 'btn-ready-cancel' : 'btn-ready'}`}
                    onClick={handleToggleReady}
                >
                    {myReady ? '⏸ 準備解除' : '✅ 準備完了'}
                </button>

                <p className="room-note">
                    全員が準備完了するとゲームが自動で始まります
                </p>
            </div>
        </div>
    );
}

export default RoomPage;
