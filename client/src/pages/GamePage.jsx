import { useParams, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import socket from '../socket';

function GamePage() {
    const { roomId } = useParams();
    const navigate = useNavigate();

    // ルームIDが無ければロビーへ
    useEffect(() => {
        if (!roomId) navigate('/');
    }, [roomId, navigate]);

    const handleBackToLobby = () => {
        socket.emit('leave_room', { roomId });
        navigate('/');
    };

    return (
        <div className="lobby-bg">
            <div className="game-placeholder">
                {/* カード装飾 */}
                <div className="game-cards-deco" aria-hidden="true">
                    <span className="deco-card">🂡</span>
                    <span className="deco-card">🂱</span>
                    <span className="deco-card">🃁</span>
                    <span className="deco-card">🃑</span>
                </div>

                <div className="card glass-card game-card">
                    <div className="game-icon">🃏</div>
                    <h1 className="game-title">ゲームスタート！</h1>
                    <p className="game-subtitle">ルームID: <strong>{roomId}</strong></p>
                    <div className="coming-soon-badge">
                        <span>🚧</span>
                        <span>ゲーム画面は次のフェーズで実装予定</span>
                    </div>
                    <p className="game-desc">
                        ロビーシステムが正常に機能しています。<br />
                        全員の準備完了を受信してここへ遷移しました。
                    </p>
                    <button
                        id="back-to-lobby-btn"
                        className="btn btn-primary"
                        onClick={handleBackToLobby}
                    >
                        ← ロビーに戻る
                    </button>
                </div>
            </div>
        </div>
    );
}

export default GamePage;
