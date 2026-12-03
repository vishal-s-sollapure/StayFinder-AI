export interface AuthUser {
  id: string;
  email: string | null;
  fullName: string;
  emailConfirmedAt: string | null;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string;
  phone: string;
  preferredCity: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number | null;
  expiresIn: number;
}

export interface AuthPayload {
  user: AuthUser;
  profile: UserProfile | null;
  session: AuthSession | null;
  requiresEmailVerification: boolean;
  message?: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  preferredCity?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ProfileUpdateInput {
  fullName?: string;
  phone?: string;
  preferredCity?: string;
}
