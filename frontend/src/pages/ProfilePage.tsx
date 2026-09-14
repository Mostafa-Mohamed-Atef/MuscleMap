import { useAuth } from '../context/AuthContext';
import { User, Mail } from 'lucide-react';

export function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Manage your account settings</p>
      </div>

      <div className="glass-card" style={{ padding: 'var(--space-8)', maxWidth: 600 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-6)', marginBottom: 'var(--space-8)' }}>
          <div style={{ width: 80, height: 80, borderRadius: 'var(--radius-full)', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-3xl)', fontWeight: 700, color: 'white' }}>
            {user?.first_name?.[0] || user?.email?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <h2 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>{user?.first_name || user?.username} {user?.last_name}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--text-secondary)' }}>
              <Mail size={16} />
              {user?.email}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <div className="input-group">
            <label className="input-label">Username</label>
            <input type="text" className="input" value={user?.username || ''} disabled />
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Height (cm)</label>
              <input type="number" className="input" value={user?.height_cm || ''} disabled placeholder="Not set" />
            </div>
            <div className="input-group" style={{ flex: 1 }}>
              <label className="input-label">Weight (kg)</label>
              <input type="number" className="input" value={user?.weight_kg || ''} disabled placeholder="Not set" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
