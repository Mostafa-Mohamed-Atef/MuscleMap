import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { Zap } from 'lucide-react';
import './Auth.css';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    password_confirm: '',
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [generalError, setGeneralError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: [] }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setGeneralError('');
    setIsSubmitting(true);

    try {
      await register(formData);
      navigate('/');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: Record<string, string[]> & { detail?: string } } };
      if (axiosErr.response?.data?.detail) {
        setGeneralError(axiosErr.response.data.detail);
      } else if (axiosErr.response?.data) {
        setErrors(axiosErr.response.data as Record<string, string[]>);
      } else {
        setGeneralError('Registration failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card glass-card animate-slide-up">
        <div className="auth-header">
          <Zap className="auth-logo" size={40} />
          <h1 className="auth-title">Create Account</h1>
          <p className="auth-subtitle">Start tracking your fitness journey</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {generalError && <div className="auth-error">{generalError}</div>}

          <div className="input-group">
            <label className="input-label" htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              className={`input ${errors.email ? 'input-error' : ''}`}
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              required
              autoFocus
            />
            {errors.email?.map((e, i) => <span key={i} className="error-text">{e}</span>)}
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="reg-username">Username</label>
            <input
              id="reg-username"
              type="text"
              className={`input ${errors.username ? 'input-error' : ''}`}
              placeholder="johndoe"
              value={formData.username}
              onChange={(e) => handleChange('username', e.target.value)}
              required
            />
            {errors.username?.map((e, i) => <span key={i} className="error-text">{e}</span>)}
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              className={`input ${errors.password ? 'input-error' : ''}`}
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              required
              minLength={8}
            />
            {errors.password?.map((e, i) => <span key={i} className="error-text">{e}</span>)}
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="reg-confirm">Confirm Password</label>
            <input
              id="reg-confirm"
              type="password"
              className={`input ${errors.password_confirm ? 'input-error' : ''}`}
              placeholder="••••••••"
              value={formData.password_confirm}
              onChange={(e) => handleChange('password_confirm', e.target.value)}
              required
            />
            {errors.password_confirm?.map((e, i) => <span key={i} className="error-text">{e}</span>)}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
