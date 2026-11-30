/**
 * 성경 본문 암호화 형식 (scripts/encrypt-bible.ts ↔ 앱에서 함께 쓴다. 다른 모듈을 import하지 않는다.)
 *
 * 파일 구조: 'WTH1'(4) | PBKDF2 반복 횟수(u32, big-endian 4) | salt(16) | iv(12) | AES-GCM 암호문
 *  - 키: PBKDF2-SHA256(비밀번호, salt, 반복 횟수) → AES-256-GCM
 *  - 평문: JSON 원문을 gzip으로 압축한 것 (내려받는 크기를 줄이려고). 본문 내용은 바꾸지 않는다.
 *  - 앞 36바이트 머리말은 AES-GCM 추가 인증 데이터(AAD)로 묶어 변조를 막는다.
 * 비밀번호가 틀리면 GCM 인증이 실패하므로 WrongPasswordError를 던진다.
 */

const MAGIC = [0x57, 0x54, 0x48, 0x31] // 'WTH1'
const HEADER = 4 + 4 + 16 + 12
export const PBKDF2_ITERATIONS = 600_000

export class WrongPasswordError extends Error {
  constructor() {
    super('비밀번호가 맞지 않습니다')
    this.name = 'WrongPasswordError'
  }
}

export class BadFileError extends Error {
  constructor() {
    super('암호화된 본문 파일 형식이 아닙니다')
    this.name = 'BadFileError'
  }
}

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function pipe(data: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([data]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export async function encryptBible(
  text: string,
  password: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!password) throw new Error('비밀번호가 비어 있습니다')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const header = new Uint8Array(HEADER)
  header.set(MAGIC, 0)
  new DataView(header.buffer).setUint32(4, iterations)
  header.set(salt, 8)
  header.set(iv, 24)

  const key = await deriveKey(password, salt, iterations)
  const packed = await pipe(new TextEncoder().encode(text), new CompressionStream('gzip'))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: header }, key, packed))

  const out = new Uint8Array(HEADER + ct.length)
  out.set(header, 0)
  out.set(ct, HEADER)
  return out
}

export async function decryptBible(data: ArrayBuffer | Uint8Array<ArrayBuffer>, password: string): Promise<string> {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  if (bytes.length <= HEADER || MAGIC.some((b, i) => bytes[i] !== b)) throw new BadFileError()
  const header = bytes.slice(0, HEADER)
  const iterations = new DataView(header.buffer).getUint32(4)
  const salt = header.slice(8, 24)
  const iv = header.slice(24, 36)

  const key = await deriveKey(password, salt, iterations)
  let packed: Uint8Array<ArrayBuffer>
  try {
    packed = new Uint8Array(
      await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: header }, key, bytes.slice(HEADER)),
    )
  } catch {
    throw new WrongPasswordError()
  }
  const plain = await pipe(packed, new DecompressionStream('gzip'))
  return new TextDecoder().decode(plain)
}
