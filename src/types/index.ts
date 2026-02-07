import type { User } from '@prisma/client';

export interface AuthUser {
  userId: string;
  email: string;
}

declare module 'hono' {
  interface ContextVariableMap {
    user: AuthUser;
  }
}

export type SafeUser = Omit<User, 'password'>;
