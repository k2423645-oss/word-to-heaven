import { describe, expect, it } from 'vitest'
import { countVerseSpan, hashText, parseBibleText, validateBibleFile } from './bibleFormat'
import { dummyBible } from '../test/dummyBible'

describe('validateBibleFile', () => {
  it('SPEC 5.1 형식(ve, h, hm, 빈 t 포함)을 통과시킨다', () => {
    const r = validateBibleFile(dummyBible())
    expect(r.ok).toBe(true)
  })

  it.each([
    ['version이 잘못됨', { ...dummyBible(), version: 'niv' }],
    ['books가 66권이 아님', { ...dummyBible(), books: dummyBible().books.slice(1) }],
    ['verses가 비어 있음', { ...dummyBible(), verses: [] }],
    ['t가 없음', { ...dummyBible(), verses: [{ b: 1, c: 1, v: 1 }] }],
    ['책 번호 범위 밖', { ...dummyBible(), verses: [{ b: 67, c: 1, v: 1, t: 'x' }] }],
    ['ve가 v 이하', { ...dummyBible(), verses: [{ b: 1, c: 1, v: 3, ve: 3, t: 'x' }] }],
    ['같은 절 중복', { ...dummyBible(), verses: [{ b: 1, c: 1, v: 1, t: 'x' }, { b: 1, c: 1, v: 1, t: 'y' }] }],
  ])('%s → 실패', (_, data) => {
    expect(validateBibleFile(data).ok).toBe(false)
  })

  it('JSON이 아니면 실패', () => {
    expect(parseBibleText('{not json').ok).toBe(false)
  })
})

describe('countVerseSpan / hashText', () => {
  it('묶음 절은 범위만큼 센다', () => {
    expect(countVerseSpan(dummyBible().verses)).toBe(6)
  })
  it('같은 텍스트는 같은 해시, 다르면 다른 해시', () => {
    expect(hashText('abc')).toBe(hashText('abc'))
    expect(hashText('abc')).not.toBe(hashText('abd'))
  })
})
