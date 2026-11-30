import { describe, expect, it } from 'vitest'
import { buildPath, parseRange, parseRoute } from './router'

describe('parseRoute', () => {
  it('탭 경로', () => {
    expect(parseRoute('/')).toEqual({ name: 'today' })
    expect(parseRoute('/me')).toEqual({ name: 'me' })
    expect(parseRoute('/없는경로')).toEqual({ name: 'today' })
  })
  it('오늘 화면 카테고리', () => {
    expect(parseRoute('/', '?c=anger')).toEqual({ name: 'today', cat: 'anger' })
    expect(parseRoute('/heart', '?c=tired')).toEqual({ name: 'heart', cat: 'tired' })
    expect(parseRoute('/', '?c=today')).toEqual({ name: 'today' })
    expect(parseRoute('/', '?c=<script>')).toEqual({ name: 'today' })
    expect(buildPath({ name: 'today', cat: 'anger' })).toBe('/?c=anger')
    expect(buildPath({ name: 'heart' })).toBe('/heart')
  })
  it('성경: 책 목록 → 장 목록 → 본문', () => {
    expect(parseRoute('/bible')).toEqual({ name: 'bible' })
    expect(parseRoute('/bible/49')).toEqual({ name: 'bible', b: 49 })
    expect(parseRoute('/bible/49/4')).toEqual({ name: 'bible', b: 49, c: 4 })
  })
  it('강조 절과 출처', () => {
    expect(parseRoute('/bible/49/4', '?hl=29')).toEqual({ name: 'bible', b: 49, c: 4, hl: { from: 29, to: 29 } })
    expect(parseRoute('/bible/40/11', '?hl=28-30&from=today')).toEqual({
      name: 'bible', b: 40, c: 11, hl: { from: 28, to: 30 }, from: 'today',
    })
  })
  it('잘못된 값은 무시한다', () => {
    expect(parseRoute('/bible/67/1')).toEqual({ name: 'bible' })
    expect(parseRoute('/bible/0')).toEqual({ name: 'bible' })
    expect(parseRoute('/bible/1/x')).toEqual({ name: 'bible', b: 1 })
    expect(parseRoute('/bible/1/1', '?hl=30-28')).toEqual({ name: 'bible', b: 1, c: 1 })
  })
})

describe('buildPath', () => {
  it('parseRoute와 왕복된다', () => {
    for (const [p, s] of [['/', ''], ['/bible', ''], ['/bible/49', ''], ['/bible/49/4', '?hl=29'], ['/bible/40/11', '?hl=28-30&from=today'], ['/record', '']]) {
      expect(buildPath(parseRoute(p, s))).toBe(p + s)
    }
  })
  it('parseRange', () => {
    expect(parseRange('5')).toEqual({ from: 5, to: 5 })
    expect(parseRange('0')).toBeUndefined()
    expect(parseRange('a')).toBeUndefined()
  })
})
