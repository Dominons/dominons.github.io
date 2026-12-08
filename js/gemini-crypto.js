// Cifrado local de la API Key de Gemini (AES-GCM vía Web Crypto con fallback XOR+base64)
const GEMINI_ENC_SECRET = 'danifu_gemini_local_secret_v1';

export function geminiXorCrypt(str) {
  try {
    let out = '';
    for (let i = 0; i < str.length; i++) {
      out += String.fromCharCode(str.charCodeAt(i) ^ GEMINI_ENC_SECRET.charCodeAt(i % GEMINI_ENC_SECRET.length));
    }
    return 'ENC0:' + btoa(out);
  } catch (e) {
    return null;
  }
}

export function geminiXorDecrypt(payload) {
  try {
    const raw = atob(payload.slice(5));
    let out = '';
    for (let i = 0; i < raw.length; i++) {
      out += String.fromCharCode(raw.charCodeAt(i) ^ GEMINI_ENC_SECRET.charCodeAt(i % GEMINI_ENC_SECRET.length));
    }
    return out;
  } catch (e) {
    return '';
  }
}

export async function geminiEncryptText(plain) {
  try {
    if (window.crypto && window.crypto.subtle && window.crypto.subtle.encrypt) {
      const enc = new TextEncoder();
      const baseKey = await crypto.subtle.importKey('raw', enc.encode(GEMINI_ENC_SECRET), 'PBKDF2', false, ['deriveKey']);
      const aesKey = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: enc.encode('danifu_gemini_salt'), iterations: 60000, hash: 'SHA-256' },
        baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
      );
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, aesKey, enc.encode(plain));
      const ivB64 = btoa(String.fromCharCode.apply(null, iv));
      const ctB64 = btoa(String.fromCharCode.apply(null, new Uint8Array(ct)));
      return 'ENC1:' + ivB64 + ':' + ctB64;
    }
  } catch (e) {}
  return geminiXorCrypt(plain);
}

export async function geminiDecryptText(payload) {
  if (!payload) return '';
  try {
    if (payload.indexOf('ENC1:') === 0 && window.crypto && window.crypto.subtle && window.crypto.subtle.decrypt) {
      const parts = payload.slice(5).split(':');
      if (parts.length < 2) return '';
      const enc = new TextEncoder();
      const baseKey = await crypto.subtle.importKey('raw', enc.encode(GEMINI_ENC_SECRET), 'PBKDF2', false, ['deriveKey']);
      const aesKey = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: enc.encode('danifu_gemini_salt'), iterations: 60000, hash: 'SHA-256' },
        baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
      );
      const iv = Uint8Array.from(atob(parts[0]), (c) => c.charCodeAt(0));
      const ct = Uint8Array.from(atob(parts[1]), (c) => c.charCodeAt(0));
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, aesKey, ct);
      return new TextDecoder().decode(pt);
    }
    if (payload.indexOf('ENC0:') === 0) return geminiXorDecrypt(payload);
  } catch (e) {}
  return '';
}
