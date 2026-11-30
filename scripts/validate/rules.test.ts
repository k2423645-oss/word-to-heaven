import { describe, expect, it } from 'vitest'
import type { Card } from '../../src/types/card.ts'
import { checkCard, findSimilarActions, similarity, type RuleContext } from './rules.ts'

// 테스트용 더미 카드 — 실제 성경 본문이 아님
const app = (action: string, extra: object = {}) => ({
  lead: '화자는 ~라고 했습니다. 이 말씀대로 오늘 ~하십시오.',
  action,
  metric: { type: 'count', value: 1 },
  ...extra,
})

const base = (over: Partial<Card> = {}): Card => ({
  id: 'test-1-1-a',
  ref: { b: 1, c: 1, from: 1, to: 3 },
  categories: ['today', 'anger'],
  summary: '화자는 듣는 사람들에게 이렇게 하라고 말했습니다.',
  applications: [app('사과 메시지 1통 보내기'), app('10분 산책하기'), app('감사 3가지 적기')] as Card['applications'],
  reviewed: true,
  reviewer: 'auto',
  ...over,
})

const ctx = (over: Partial<RuleContext> = {}): RuleContext => ({
  categoryIds: new Set(['today', 'anger', 'sick', 'tired', 'family', 'hurt']),
  // 1:1은 1~10절, 5:6은 18-19 묶음 절 포함
  chapters: new Map([
    ['1:1', Array.from({ length: 10 }, (_, i) => [i + 1, i + 1] as [number, number])],
    ['5:6', [[17, 17], [18, 19], [20, 20]]],
  ]),
  passageText: () => '더미 본문',
  ...over,
})

describe('checkCard', () => {
  it('정상 카드는 통과', () => {
    expect(checkCard(base(), ctx(), 'test-1-1-a')).toEqual([])
  })

  it('5절 초과', () => {
    expect(checkCard(base({ ref: { b: 1, c: 1, from: 1, to: 6 } }), ctx())).toContain('본문 6절 (최대 5절)')
  })

  it('장 경계를 넘거나 DB에 없는 장', () => {
    expect(checkCard(base({ ref: { b: 1, c: 1, from: 9, to: 11 } }), ctx()).join()).toMatch(/장 경계를 넘습니다/)
    expect(checkCard(base({ ref: { b: 1, c: 2, from: 1, to: 1 } }), ctx())).toContain('본문 DB에 없는 장: 1:2')
  })

  it('묶음 절의 일부만 쓰면 실패', () => {
    expect(checkCard(base({ ref: { b: 5, c: 6, from: 19, to: 20 } }), ctx())).toContain('묶음 절 18-19의 일부만 포함합니다')
    expect(checkCard(base({ ref: { b: 5, c: 6, from: 18, to: 20 } }), ctx())).toEqual([])
  })

  it('summary 80자 초과', () => {
    expect(checkCard(base({ summary: '가'.repeat(81) }), ctx())).toContain('summary 81자 (최대 80자)')
  })

  it('applications 3~5개, metric 누락', () => {
    const two = base({ applications: base().applications.slice(0, 2) })
    expect(checkCard(two, ctx())).toContain('applications 2개 (0개 또는 3~5개)')
    // 말씀·해석만 있는 카드(적용 0개)는 통과
    expect(checkCard(base({ applications: [] }), ctx()).filter((e) => e.startsWith('applications'))).toEqual([])
    const noMetric = base()
    delete (noMetric.applications[0] as Partial<Card['applications'][0]>).metric
    expect(checkCard(noMetric, ctx())).toContain('applications[0].metric이 없습니다')
    const noValue = base()
    noValue.applications[1].metric = { type: 'minutes' }
    expect(checkCard(noValue, ctx()).join()).toMatch(/metric\.value가 없습니다/)
  })

  it('없는 카테고리 (카드·적용)', () => {
    expect(checkCard(base({ categories: ['today', 'nope'] }), ctx())).toContain('없는 카테고리: nope')
    const c = base()
    c.applications[0].categories = ['nope2']
    expect(checkCard(c, ctx())).toContain('applications[0]: 없는 카테고리 nope2')
  })

  it('공용 카테고리 태그는 3개 이하, 전용 적용이 붙은 태그는 세지 않는다', () => {
    const four = base({ categories: ['today', 'anger', 'sick', 'tired'] })
    expect(checkCard(four, ctx()).join()).toMatch(/공용 카테고리 4개 \(최대 3개\)/)
    // sick 전용 적용을 붙이면 공용은 today·anger·tired 3개 → 통과
    four.applications.push({ ...four.applications[0], action: '오늘 1시간 일찍 쉬기', categories: ['sick'] })
    expect(checkCard(four, ctx())).toEqual([])
  })

  it('summary 금지 표현', () => {
    for (const s of ['이것은 빛을 상징합니다', '쉼을 의미합니다', '영적 전쟁입니다', '당신은 복을 받습니다', '반드시 잘 될 것입니다']) {
      expect(checkCard(base({ summary: s }), ctx()).join()).toMatch(/summary 금지 표현/)
    }
  })

  it("'가르쳐 줍니다'는 본문에 '가르'가 있으면 허용", () => {
    const card = base({ summary: '예수님은 제자들에게 기도를 가르쳐 줍니다.' })
    expect(checkCard(card, ctx()).join()).toMatch(/가르쳐 줍니다/)
    expect(checkCard(card, ctx({ passageText: () => '그들을 가르쳐 이르시되' }))).toEqual([])
    // 활용형도 잡는다 (2차 검토에서 '가르쳐 주셨습니다'가 빠져나간 사례)
    const past = base({ summary: '예수님은 이렇게 기도하라며 기도를 가르쳐 주셨습니다.' })
    expect(checkCard(past, ctx()).join()).toMatch(/가르쳐 줍니다/)
  })

  it('적용 금지 표현', () => {
    for (const a of ['헌금 1만원 하기', '십일조 드리기', '전도 10명 하기', '오늘 약을 끊고 기도하기', '병원 대신 기도하기', '믿음이 없는 것입니다']) {
      const c = base()
      c.applications[0].action = a
      expect(checkCard(c, ctx()).join(), a).toMatch(/금지 표현/)
    }
  })

  it("'약속'은 '약+끊'에 걸리지 않는다", () => {
    const c = base()
    c.applications[0].action = '약속 하나를 지키고 나쁜 습관 하나 끊기'
    expect(checkCard(c, ctx())).toEqual([])
  })

  it('카테고리 조건부 금지: 금식(아플 때·지칠 때), 참고 견디(가족·상처)', () => {
    const fast = base()
    fast.applications[0].action = '점심 금식하기'
    expect(checkCard(fast, ctx())).toEqual([]) // today·anger 카드는 허용
    expect(checkCard({ ...fast, categories: ['today', 'tired'] }, ctx()).join()).toMatch(/금식/)

    const endure = base({ categories: ['today', 'family'] })
    endure.applications[0].action = '오늘은 참고 견디기'
    endure.applications[0].categories = ['today'] // 이 적용은 today에서만 노출 → 허용
    expect(checkCard(endure, ctx())).toEqual([])
    endure.applications[0].categories = ['family']
    expect(checkCard(endure, ctx()).join()).toMatch(/참고 견디/)
  })
})

describe('action 유사도', () => {
  it('similarity', () => {
    expect(similarity('감사 3가지 적기', '감사 3가지 적기.')).toBe(1)
    expect(similarity('감사 3가지 적기', '10분 산책하기')).toBeLessThan(0.5)
  })

  it('같은 카테고리에서 0.8 이상이면 잡는다', () => {
    const a = base({ id: 'a' })
    const b = base({ id: 'b', categories: ['anger'] })
    b.applications[0].action = '사과 메시지 1통 보내기!'
    b.applications[1].action = '가족 이야기 10분 들어 주기'
    b.applications[2].action = '자기 전 1분 기도하기'
    const pairs = findSimilarActions([a, b])
    expect(pairs).toHaveLength(1)
    expect(pairs[0]).toMatchObject({ category: 'anger', a: { id: 'a', index: 0 }, b: { id: 'b', index: 0 } })
  })

  it('다른 카테고리면 잡지 않는다', () => {
    const a = base({ id: 'a', categories: ['today'] })
    const b = base({ id: 'b', categories: ['anger'] })
    expect(findSimilarActions([a, b])).toEqual([])
  })
})
