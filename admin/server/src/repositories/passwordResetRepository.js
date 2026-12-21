import { PasswordResetToken } from '../entities/passwordResetToken.js';
import { TokenRepository } from './tokenRepository.js';

export const passwordResetRepository = new TokenRepository(PasswordResetToken);
