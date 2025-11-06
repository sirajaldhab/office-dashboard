import jwt from 'jsonwebtoken';
import { JWT_SECRET, TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN_DAYS } from '../config/env.js';

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function signRefreshToken(payload){
  const expSeconds = REFRESH_TOKEN_EXPIRES_IN_DAYS * 24 * 60 * 60;
  return jwt.sign(payload, JWT_SECRET, { expiresIn: expSeconds });
}

export function verifyRefreshToken(token){
  return jwt.verify(token, JWT_SECRET);
}
