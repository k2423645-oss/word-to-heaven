import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { alignChapter, blockLabel, overlaps } from './alignChapter'
import type { BibleFile, BibleVerse } from '../types/bible'

const V = (v: number, ve?: number): BibleVerse => ({ b: 1, c: 1, v, ...(ve ? { ve } : {}), t: `더미 ${v}` })

describe('alignChapter (더미)', () => {
  it('같은 절끼리 한 블록', () => {
    const r = alignChapter([V(1), V(2)], [V(1), V(2)])
    expect(r.map(blockLabel)).toEqual(['1', '2'])
    expect(r[0].krv[0].v).toBe(1)
    expect(r[0].easy[0].v).toBe(1)
  })
  it('한쪽 묶음 절(18-19)은 다른 쪽 18, 19를 함께 묶는다', () => {
    const r = alignChapter([V(17), V(18, 19), V(20)], [V(17), V(18), V(19), V(20)])
    expect(r.map(blockLabel)).toEqual(['17', '18-19', '20'])
    expect(r[1].krv.map((x) => x.v)).toEqual([18])
    expect(r[1].easy.map((x) => x.v)).toEqual([18, 19])
  })
  it('겹치는 묶음이 이어지면 하나로 합친다', () => {
    const r = alignChapter([V(1, 2), V(3)], [V(1), V(2, 3)])
    expect(r.map(blockLabel)).toEqual(['1-3'])
  })
  it('한쪽에만 있는 절', () => {
    const r = alignChapter([V(6), V(8)], [V(6), V(7), V(8)])
    expect(r.map(blockLabel)).toEqual(['6', '7', '8'])
    expect(r[1].krv).toEqual([])
  })
  it('강조 범위 겹침', () => {
    expect(overlaps({ from: 18, to: 19 }, { from: 19, to: 19 })).toBe(true)
    expect(overlaps({ from: 20, to: 20 }, { from: 18, to: 19 })).toBe(false)
    expect(overlaps({ from: 1, to: 1 }, undefined)).toBe(false)
  })
})

// 실제 본문: 모든 장에서 두 번역의 모든 절이 정확히 한 블록에 한 번씩 들어가는지
const dir = resolve(import.meta.dirname, '../../data/bible')
const has = existsSync(resolve(dir, 'krv.json')) && existsSync(resolve(dir, 'easy.json'))

describe('alignChapter (실제 본문 전체)', () => {
  it.skipIf(!has)('1,189장 모두 빠지거나 중복되는 절이 없고, 블록이 겹치지 않는다', () => {
    const load = (n: string) => JSON.parse(readFileSync(resolve(dir, `${n}.json`), 'utf8')) as BibleFile
    const group = (f: BibleFile) => {
      const m = new Map<string, BibleVerse[]>()
      for (const x of f.verses) {
        const k = `${x.b}:${x.c}`
        if (!m.has(k)) m.set(k, [])
        m.get(k)!.push(x)
      }
      return m
    }
    const K = group(load('krv'))
    const E = group(load('easy'))
    const keys = new Set([...K.keys(), ...E.keys()])
    expect(keys.size).toBe(1189)
    let multi = 0
    for (const k of keys) {
      const kv = K.get(k) ?? []
      const ev = E.get(k) ?? []
      const blocks = alignChapter(kv, ev)
      expect(blocks.flatMap((b) => b.krv)).toHaveLength(kv.length)
      expect(blocks.flatMap((b) => b.easy)).toHaveLength(ev.length)
      for (let i = 1; i < blocks.length; i++) expect(blocks[i].from).toBeGreaterThan(blocks[i - 1].to)
      multi += blocks.filter((b) => b.from !== b.to).length
    }
    // 개역개정 묶음 11 + 쉬운성경 묶음 3 = 14개 범위 블록
    expect(multi).toBe(14)
  })
})
