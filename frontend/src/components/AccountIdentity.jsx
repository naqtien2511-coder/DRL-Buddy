import CharacterAvatar from './CharacterAvatar.jsx';
import { useEffect, useState } from 'react';

/** Shared identity block; shows account data only, never an invented plan/badge. */
export default function AccountIdentity({ user, compact = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [user?.google_picture]);
  const name = user?.display_name || user?.username || 'Tài khoản của bạn';
  const email = user?.google_email || user?.email || (user?.username ? `@${user.username}` : 'Chưa có email');
  return <div className={`account-identity ${compact ? 'is-compact' : ''}`}>
    <span className="account-identity-avatar" style={{ '--identity-color': user?.avatar_color || '#0891b2' }}>
      {user?.character ? <CharacterAvatar character={user.character}/> : user?.google_picture && !failed ? <img src={user.google_picture} alt="" onError={() => setFailed(true)} /> : name.trim().charAt(0).toUpperCase()}
    </span>
    <div className="account-identity-copy"><strong className="account-identity-name">{name}</strong><span className="account-identity-email" title={email}>{email}</span><span className="account-identity-status"><i aria-hidden="true" />Đã đăng nhập</span></div>
  </div>;
}
