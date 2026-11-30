import { describe, expect, it } from 'vitest'
import { BadFileError, decryptBible, encryptBible, WrongPasswordError } from './bibleCrypto'

// 테스트는 더미 문자열로 한다 (성경 본문 아님). 반복 횟수를 줄여 빠르게.
const TEXT = JSON.stringify({ version: 'krv', note: '더미 데이터 — 한글 포함 확인용', n: [1, 2, 3] })
const ITER = 1000

describe('bibleCrypto', () => {
  it('같은 비밀번호로 풀면 원문 그대로 돌아온다', async () => {
    const enc = await encryptBible(TEXT, '긴 비밀 문장 123', ITER)
    expect(await decryptBible(enc, '긴 비밀 문장 123')).toBe(TEXT)
  })

  it('암호문에 평문이 그대로 들어 있지 않다', async () => {
    const enc = await encryptBible(TEXT, 'pw', ITER)
    const asText = new TextDecoder('utf-8', { fatal: false }).decode(enc)
    expect(asText).not.toContain('더미 데이터')
    expect(asText).not.toContain('"version"')
  })

  it('같은 입력이라도 매번 salt·iv가 달라 결과가 다르다', async () => {
    const a = await encryptBible(TEXT, 'pw', ITER)
    const b = await encryptBible(TEXT, 'pw', ITER)
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(false)
  })

  it('비밀번호가 틀리면 WrongPasswordError', async () => {
    const enc = await encryptBible(TEXT, 'right', ITER)
    await expect(decryptBible(enc, 'wrong')).rejects.toBeInstanceOf(WrongPasswordError)
  })

  it('머리말(반복 횟수)을 고치면 풀리지 않는다', async () => {
    const enc = await encryptBible(TEXT, 'pw', ITER)
    enc[7] ^= 1
    await expect(decryptBible(enc, 'pw')).rejects.toBeInstanceOf(WrongPasswordError)
  })

  it('형식이 다른 파일은 BadFileError', async () => {
    await expect(decryptBible(new TextEncoder().encode('{"version":"krv"}'), 'pw')).rejects.toBeInstanceOf(BadFileError)
  })
})
