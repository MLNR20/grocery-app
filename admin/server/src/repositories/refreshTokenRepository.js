import { RefreshToken } from '../entities/refreshToken.js';
import { TokenRepository } from './tokenRepository.js';

export const refreshTokenRepository = new TokenRepository(RefreshToken);
