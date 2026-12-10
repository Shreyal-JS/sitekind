import {createHash, randomBytes, scrypt, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

const derive = promisify(scrypt);
const work = {N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024};
export const validHash = value => /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(value || '');
export async function hashStudioPassword(password) {
  if (typeof password !== 'string' || password.length < 14 || password.length > 200) throw Error('Use a password of 14–200 characters.');
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64, work);
  return 'scrypt$' + salt + '$' + key.toString('hex');
}
export async function verifyStudioPassword(password, hash) {
  if (!validHash(hash) || typeof password !== 'string' || password.length > 200) return false;
  const [, salt, expected] = hash.split('$');
  const key = await derive(password, salt, 64, work);
  return timingSafeEqual(key, Buffer.from(expected, 'hex'));
}
export const makeSession = () => randomBytes(32).toString('base64url');
export const sessionKey = token => createHash('sha256').update(token).digest('hex');
export function readSession(cookie) {
  const raw = String(cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('sitekind_studio='));
  const value = raw?.slice(16);
  return /^[A-Za-z0-9_-]{43}$/.test(value || '') ? value : '';
}
export const sessionCookie = (token, secure, seconds) => 'sitekind_studio=' + token + '; Path=/api/studio; HttpOnly; SameSite=Strict; Max-Age=' + seconds + (secure ? '; Secure' : '');
