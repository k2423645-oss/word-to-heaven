import { decryptBible, WrongPasswordError } from '../lib/bibleCrypto'
import type { BibleVersion } from '../types/bible'
import type { AppDB } from './db'
import { importBibleText, requestPersistentStorage } from './importBible'

const VERSIONS: BibleVersion[] = ['krv', 'easy']

export type UnlockResult =
  | { ok: true; imported: BibleVersion[] }
  | { ok: false; reason: 'wrong-password' | 'not-found' | 'network' | 'invalid' | 'storage' }

/** 앱과 함께 배포된 암호화 본문(public/bible/*.enc) 주소 */
export const encUrl = (v: BibleVersion) => `${import.meta.env.BASE_URL}bible/${v}.enc`

/**
 * 비밀번호로 암호화 본문을 받아 브라우저 안에서 풀고 IndexedDB에 적재한다.
 * 평문은 메모리에서만 다루고 따로 저장하지 않는다 (IndexedDB 적재는 '파일로 가져오기'와 같음).
 */
export async function unlockBible(db: AppDB, password: string): Promise<UnlockResult> {
  // 먼저 두 파일을 모두 내려받는다 (하나만 적재되고 끝나는 일을 줄이려고)
  const files: [BibleVersion, ArrayBuffer][] = []
  for (const v of VERSIONS) {
    let res: Response
    try {
      res = await fetch(encUrl(v), { cache: 'no-cache' })
    } catch {
      return { ok: false, reason: 'network' }
    }
    if (!res.ok) return { ok: false, reason: res.status === 404 ? 'not-found' : 'network' }
    files.push([v, await res.arrayBuffer()])
  }

  // 모두 풀린 뒤에 적재한다 — 비밀번호가 틀리면 아무것도 바꾸지 않는다
  const texts: string[] = []
  for (const [, buf] of files) {
    try {
      texts.push(await decryptBible(buf, password))
    } catch (e) {
      return { ok: false, reason: e instanceof WrongPasswordError ? 'wrong-password' : 'invalid' }
    }
  }

  const imported: BibleVersion[] = []
  for (const text of texts) {
    try {
      const r = await importBibleText(db, text)
      if (!r.ok) return { ok: false, reason: 'invalid' }
      imported.push(r.meta.version)
    } catch {
      return { ok: false, reason: 'storage' }
    }
  }
  await requestPersistentStorage()
  return { ok: true, imported }
}

export const UNLOCK_MESSAGE: Record<Exclude<UnlockResult, { ok: true }>['reason'], string> = {
  'wrong-password': '비밀번호가 맞지 않습니다',
  'not-found': '앱에 암호화된 본문이 아직 올라가 있지 않습니다. 파일로 가져오기를 이용해 주세요.',
  network: '본문을 내려받지 못했습니다. 인터넷 연결을 확인해 주세요.',
  invalid: '본문 파일을 읽지 못했습니다. 파일로 가져오기를 이용해 주세요.',
  storage: '저장 중 오류가 났습니다. 저장 공간을 확인해 주세요.',
}
