import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import socket from '../socket';

function LobbyPage() {
    const navigate = useNavigate();
    const [ニックネーム, setニックネーム] = useState('');
    const [合言葉, set合言葉] = useState('');
    const [エラー, setエラー] = useState('');
    const [loading, setLoading] = useState(false);

    // ニックネームのバリデーション
    const validateName = () => {
        if (!ニックネーム.trim()) {
            setエラー('ニックネームを入力してください');
            return false;
        }
        setエラー('');
        return true;
    };

    // ルーム作成
    const handleCreateRoom = () => {
        if (!validateName()) return;
        setLoading(true);
        socket.emit('create_room', { name: ニックネーム.trim() }, (res) => {
            setLoading(false);
            if (res.success) {
                // ニックネームをsessionStorageに保存
                sessionStorage.setItem('nickname', ニックネーム.trim());
                navigate(`/room/${res.roomId}`);
            } else {
                setエラー(res.error);
            }
        });
    };

    // ルーム参加
    const handleJoinRoom = () => {
        if (!validateName()) return;
        if (!合言葉.trim()) {
            setエラー('ルームIDを入力してください');
            return;
        }
        setLoading(true);
        socket.emit(
            'join_room',
            { name: ニックネーム.trim(), roomId: 合言葉.trim().toUpperCase() },
            (res) => {
                setLoading(false);
                if (res.success) {
                    sessionStorage.setItem('nickname', ニックネーム.trim());
                    navigate(`/room/${res.roomId}`);
                } else {
                    setエラー(res.error);
                }
            }
        );
    };

    return (
        <div className="lobby-bg">
            {/* 浮かぶカードアニメーション */}
            <div className="floating-cards" aria-hidden="true">
                {['♠', '♥', '♦', '♣', '♠', '♥'].map((suit, i) => (
                    <span key={i} className={`floating-card card-${i}`}>
                        {suit}
                    </span>
                ))}
            </div>

            <div className="lobby-container">
                {/* ヘッダー */}
                <header className="lobby-header">
                    <div className="logo-badge">🃏</div>
                    <h1 className="lobby-title">大富豪Online</h1>
                    <p className="lobby-subtitle">最大4人でリアルタイム対戦</p>
                </header>

                {/* ニックネーム入力 */}
                <div className="card glass-card">
                    <label className="input-label" htmlFor="nickname-input">
                        ニックネーム
                    </label>
                    <input
                        id="nickname-input"
                        className="text-input"
                        type="text"
                        placeholder="名前を入力..."
                        value={ニックネーム}
                        onChange={(e) => setニックネーム(e.target.value)}
                        maxLength={12}
                        onKeyDown={(e) => e.key === 'Enter' && handleCreateRoom()}
                    />
                </div>

                {/* エラーメッセージ */}
                {エラー && (
                    <div className="error-banner" role="alert">
                        ⚠️ {エラー}
                    </div>
                )}

                {/* アクションエリア */}
                <div className="action-area">
                    {/* ルーム作成 */}
                    <div className="card glass-card action-card">
                        <h2 className="action-title">🆕 新しいルームを作成</h2>
                        <p className="action-desc">
                            ルームを作って友達を招待しよう
                        </p>
                        <button
                            id="create-room-btn"
                            className="btn btn-primary"
                            onClick={handleCreateRoom}
                            disabled={loading}
                        >
                            {loading ? '作成中...' : 'ルームを作成'}
                        </button>
                    </div>

                    <div className="divider">
                        <span>または</span>
                    </div>

                    {/* ルーム参加 */}
                    <div className="card glass-card action-card">
                        <h2 className="action-title">🚪 ルームに参加</h2>
                        <p className="action-desc">
                            合言葉（ルームID）を入力して参加
                        </p>
                        <input
                            id="room-id-input"
                            className="text-input"
                            type="text"
                            placeholder="例: AB3X7K"
                            value={合言葉}
                            onChange={(e) => set合言葉(e.target.value.toUpperCase())}
                            maxLength={6}
                            onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
                        />
                        <button
                            id="join-room-btn"
                            className="btn btn-secondary"
                            onClick={handleJoinRoom}
                            disabled={loading}
                        >
                            {loading ? '参加中...' : 'ルームに参加'}
                        </button>
                    </div>
                </div>

                <footer className="lobby-footer">
                    <p>© 2025 大富豪Online</p>
                </footer>
            </div>
        </div>
    );
}

export default LobbyPage;
