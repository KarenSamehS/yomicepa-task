import { api } from '../../lib/api-client';
import type { SignInValues, SignUpValues } from './schemas';

export interface User {
  id: string;
  email: string;
  fullName: string;
}

export const authApi = {
  me: () => api.get<User>('/auth/me'),
  signUp: (values: SignUpValues) => api.post<User>('/auth/signup', values),
  signIn: (values: SignInValues) => api.post<User>('/auth/signin', values),
  signOut: () => api.post<void>('/auth/signout'),
};
