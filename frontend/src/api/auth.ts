import api from './client';
import type {
  AuthResponse, LoginCredentials, RegisterData, User,
} from '../types';

export const authApi = {
  register: (data: RegisterData) =>
    api.post<AuthResponse>('/auth/register/', data),

  login: (data: LoginCredentials) =>
    api.post<AuthResponse>('/auth/login/', data),

  logout: () =>
    api.post('/auth/logout/'),

  refresh: () =>
    api.post('/auth/refresh/'),

  getProfile: () =>
    api.get<User>('/auth/me/'),

  updateProfile: (data: Partial<User>) =>
    api.patch<User>('/auth/me/', data),
};
