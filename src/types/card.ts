// 말씀 카드 — SPEC 5.2 (content/cards/*.json, content/drafts/*.json)

/** 측정 방식: 횟수 / 시간(분) / 대상 지정 / 1회 실행 */
export type MetricType = 'count' | 'minutes' | 'person' | 'once'

export const METRIC_TYPES: readonly MetricType[] = ['count', 'minutes', 'person', 'once']

export interface Metric {
  type: MetricType
  /** count·minutes는 숫자 필수, person·once는 선택 */
  value?: number
}

export interface CardRef {
  /** 책 번호 1~66 */
  b: number
  /** 장 (카드는 한 장 안에서만) */
  c: number
  /** 시작 절 */
  from: number
  /** 끝 절 (to - from + 1 ≤ 5) */
  to: number
}

export interface Application {
  /** "[본문 화자]는 ~했습니다. 이 말씀대로 오늘 ~하십시오." */
  lead: string
  /** 측정 가능한 행동 1개 */
  action: string
  metric: Metric
  /** 이 적용이 특히 맞는 카테고리 (없으면 카드의 모든 카테고리 공용) */
  categories?: string[]
}

export interface Card {
  id: string
  ref: CardRef
  /** content/categories.json의 id */
  categories: string[]
  /** 본문 사실 요약, 80자 이내 */
  summary: string
  /** 0개(말씀·해석만) 또는 3~5개. 적용 화면은 2026-12-01부터 잠시 빼 둠 */
  applications: Application[]
  /** true인 카드만 앱에 노출 */
  reviewed: boolean
  /** "auto" = 자동 검증 + 검토 에이전트 통과 */
  reviewer: string
  notes?: string
}

/** '지금 내 마음' 바텀시트 그룹 (SPEC 3.1) */
export type CategoryGroup = 'default' | 'emotion' | 'relation' | 'faith' | 'life'

/** content/categories.json 항목 */
export interface Category {
  id: string
  label: string
  /** 타일(76px)용 짧은 이름. 없으면 label */
  short?: string
  emoji: string
  /** 오늘 화면 큰 제목 */
  headline: string
  group: CategoryGroup
  default?: boolean
}
