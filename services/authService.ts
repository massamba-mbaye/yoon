// services/authService.ts
// Re-export depuis le nouveau module pour compatibilité des imports existants.
// Les écrans importent : import { AuthService } from '@/services/authService';

export { AuthService, AuthErrorCode } from './auth/authService';
export type { AuthResult, BiometricType } from './auth/authService';
