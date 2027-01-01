import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { BookOpen, Home, Dumbbell, ListChecks, User, LogOut, Zap } from 'lucide-react';
import './AppShell.css';

const navItems = [
  { path: '/', icon: Home, label: 'Dashboard' },
  { path: '/exercises', icon: BookOpen, label: 'Exercises' },
  { path: '/workouts', icon: Dumbbell, label: 'Workouts' },
  { path: '/sessions', icon: ListChecks, label: 'Sessions' },
  { path: '/profile', icon: User, label: 'Profile' },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Zap className="brand-icon" size={24} />
          <span className="brand-text">MuscleMap</span>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              aria-label={item.label}
              end={item.path === '/'}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link-active' : ''}`
              }
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {user?.first_name?.[0] || user?.email?.[0]?.toUpperCase() || '?'}
            </div>
            <div className="user-details">
              <span className="user-name">
                {user?.first_name || user?.username || 'User'}
              </span>
              <span className="user-email">{user?.email}</span>
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout} title="Log out" aria-label="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
