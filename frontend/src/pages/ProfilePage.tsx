import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { authApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../lib/errors';

const FIELDS = [
  { name: 'username', label: 'Username', type: 'text', required: true },
  { name: 'first_name', label: 'First name', type: 'text' },
  { name: 'last_name', label: 'Last name', type: 'text' },
  { name: 'date_of_birth', label: 'Date of birth', type: 'date' },
  { name: 'height_cm', label: 'Height (cm)', type: 'number' },
  { name: 'weight_kg', label: 'Weight (kg)', type: 'number' },
] as const;

type FieldName = (typeof FIELDS)[number]['name'];

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState(
    () => Object.fromEntries(FIELDS.map((f) => [f.name, user?.[f.name] ?? ''])) as Record<FieldName, string>,
  );

  const save = useMutation({
    mutationFn: () =>
      authApi.updateProfile({
        ...form,
        date_of_birth: form.date_of_birth || null,
        height_cm: form.height_cm || null,
        weight_kg: form.weight_kg || null,
      }),
    meta: { showsOwnError: true },
    onSuccess: (response) => {
      setUser(response.data);
      toast.success('Profile saved');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">{user?.email}</p>
      </div>
      <form onSubmit={handleSubmit} className="glass-card section-card profile-form">
        {FIELDS.map((field) => (
          <label key={field.name} className="input-group">
            <span className="input-label">{field.label}</span>
            <input
              className="input"
              type={field.type}
              required={'required' in field}
              {...(field.type === 'number' && { min: 1, max: 999, step: 0.1 })}
              value={form[field.name]}
              onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
            />
          </label>
        ))}
        {save.isError && <p className="error-text" role="alert">{errorMessage(save.error)}</p>}
        <button type="submit" className="btn btn-primary" disabled={save.isPending}>
          {save.isPending ? 'Saving...' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
