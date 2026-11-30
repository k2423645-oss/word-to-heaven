import { useRef, useState } from 'react'
import BibleUnlock from '../components/BibleUnlock'
import { db } from '../db/db'
import { importBibleText, requestPersistentStorage } from '../db/importBible'
import { notifyBibleChanged, useBibleStatus } from '../db/useBibleStatus'
import { VERSION_LABEL, type BibleMeta, type BibleVersion } from '../types/bible'
import BackupRestore from './settings/BackupRestore'
import Credits from './settings/Credits'
import DisplaySettings from './settings/DisplaySettings'
import HiddenCards from './settings/HiddenCards'

type Line = { kind: 'ok' | 'skip' | 'error'; text: string }

const VERSIONS: BibleVersion[] = ['krv', 'easy']
const fmt = (n: number) => n.toLocaleString('ko-KR')
const countText = (m: BibleMeta) => `${fmt(m.verseSpan)}절 (${fmt(m.entries)}줄)`

/** 나(설정) — 성경 본문 가져오기(SPEC 7.1), 글자 크기·기본 번역, 숨긴 카드·백업(SPEC 8.5), 출처 */
export default function SettingsScreen() {
  const status = useBibleStatus()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [lines, setLines] = useState<Line[]>([])

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setBusy(true)
    setLines([])
    const out: Line[] = []
    for (const file of Array.from(files)) {
      try {
        const r = await importBibleText(db, await file.text())
        if (!r.ok) out.push({ kind: 'error', text: `${file.name}: ${r.error}` })
        else if (r.status === 'skipped')
          out.push({ kind: 'skip', text: `${VERSION_LABEL[r.meta.version]}: 이미 적재된 파일이라 건너뛰었습니다.` })
        else out.push({ kind: 'ok', text: `${VERSION_LABEL[r.meta.version]} ${countText(r.meta)} 적재 완료` })
      } catch {
        out.push({ kind: 'error', text: `${file.name}: 저장 중 오류가 났습니다. 저장 공간을 확인해 주세요.` })
      }
      setLines([...out])
    }
    await requestPersistentStorage()
    notifyBibleChanged()
    setBusy(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div>
      <h1 className="mb-5 text-title font-extrabold">설정</h1>

      <section className="rounded-card bg-surface p-card shadow-card">
        <h2 className="mb-1 text-card-title font-extrabold">성경 본문 가져오기</h2>
        <p className="mb-4 text-[16px] leading-[1.6] text-ink-2">
          본문은 이 기기에만 저장되고, 이후에는 인터넷 없이 읽을 수 있습니다.
        </p>

        <ul className="mb-4 divide-y divide-line rounded-box bg-surface-2 px-4">
          {VERSIONS.map((v) => {
            const m = status?.[v]
            return (
              <li key={v} className="flex items-center justify-between py-3 text-[16px]">
                <span className="font-bold">{VERSION_LABEL[v]}</span>
                {status === null ? (
                  <span className="text-ink-3">확인 중…</span>
                ) : m ? (
                  <span className="font-semibold text-green">{countText(m)}</span>
                ) : (
                  <span className="text-ink-3">아직 없음</span>
                )}
              </li>
            )
          })}
        </ul>

        <h3 className="mb-1 text-[17px] font-extrabold">비밀번호로 열기</h3>
        <p className="mb-3 text-[16px] leading-[1.6] text-ink-2">받은 비밀번호를 넣으면 두 번역을 한 번에 넣습니다.</p>
        <BibleUnlock />

        <h3 className="mt-6 mb-1 text-[17px] font-extrabold">파일로 가져오기</h3>
        <p className="mb-3 text-[16px] leading-[1.6] text-ink-2">
          PC에서 변환한 <b>krv.json</b>(개역개정), <b>easy.json</b>(쉬운성경)을 선택하세요. 두 파일을 한 번에 골라도
          됩니다.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          multiple
          className="hidden"
          onChange={(e) => void onFiles(e.target.files)}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex h-btn w-full items-center justify-center rounded-btn bg-surface-2 text-[18px] font-bold text-ink-2 disabled:opacity-60"
        >
          {busy ? '검증·적재 중…' : '파일 선택'}
        </button>

        {lines.length > 0 && (
          <ul className="mt-4 space-y-2 text-[16px] leading-[1.6]" aria-live="polite">
            {lines.map((l, i) => (
              <li
                key={i}
                className={l.kind === 'ok' ? 'font-semibold text-green' : l.kind === 'skip' ? 'text-ink-2' : 'font-semibold text-ink'}
              >
                {l.kind === 'ok' ? '✓ ' : l.kind === 'skip' ? '· ' : '✕ '}
                {l.text}
              </li>
            ))}
          </ul>
        )}
      </section>

      <DisplaySettings />
      <HiddenCards />
      <BackupRestore />
      <Credits />
    </div>
  )
}
