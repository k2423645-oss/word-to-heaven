import { useRef, useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import { backupFileName, exportBackup, parseBackup, restoreBackup, type BackupFile } from '../../db/backup'
import { db } from '../../db/db'
import { applyFontScale, PREF_KEYS } from '../../lib/readingPrefs'
import { localDate } from '../../lib/selectCard'

/** 백업/복원 — 실천 기록, 보여 준 기록, 숨긴 카드, 설정 (SPEC 5.3·8.5) */
export default function BackupRestore() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<BackupFile | null>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  async function onExport() {
    const data = await exportBackup(db, localStorage, PREF_KEYS)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = backupFileName(localDate())
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage({ ok: true, text: `내보냈습니다: 실천 ${data.practice.length}개 · 본 기록 ${data.shown.length}개 · 숨긴 카드 ${data.hidden.length}개` })
  }

  async function onFile(files: FileList | null) {
    const file = files?.[0]
    if (inputRef.current) inputRef.current.value = ''
    if (!file) return
    const parsed = parseBackup(await file.text())
    if (!parsed.ok) return setMessage({ ok: false, text: `${file.name}: ${parsed.error}` })
    setMessage(null)
    setPending(parsed.data)
  }

  async function onConfirm() {
    if (!pending) return
    const data = pending
    setPending(null)
    try {
      await restoreBackup(db, data, localStorage, PREF_KEYS)
      applyFontScale()
      setMessage({ ok: true, text: '가져왔습니다. 기록과 설정을 백업 파일 내용으로 바꿨습니다.' })
    } catch {
      setMessage({ ok: false, text: '가져오는 중 오류가 났습니다. 기록은 바뀌지 않았습니다.' })
    }
  }

  return (
    <section className="mt-3.5 rounded-card bg-surface p-card shadow-card">
      <h2 className="mb-1 text-card-title font-extrabold">백업 / 복원</h2>
      <p className="mb-4 text-[16px] leading-[1.6] text-ink-2">
        기록은 이 기기에만 저장됩니다. 기기를 바꾸거나 두 기기를 같이 쓸 때 백업 파일로 옮기세요. 성경 본문은 백업에 들어가지 않습니다.
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => void onExport()} className="h-btn-2 rounded-btn bg-primary-soft text-[15px] font-bold text-primary-ink">
          내보내기
        </button>
        <button type="button" onClick={() => inputRef.current?.click()} className="h-btn-2 rounded-btn bg-primary-soft text-[15px] font-bold text-primary-ink">
          가져오기
        </button>
      </div>
      <input ref={inputRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => void onFile(e.target.files)} />
      {message && (
        <p className={`mt-3 text-[16px] leading-[1.6] ${message.ok ? 'font-semibold text-green' : 'font-semibold text-ink'}`} aria-live="polite">
          {message.ok ? '✓ ' : '✕ '}
          {message.text}
        </p>
      )}

      {pending && (
        <ConfirmDialog title="지금 기록을 덮어씁니다" confirmLabel="덮어쓰기" onCancel={() => setPending(null)} onConfirm={() => void onConfirm()}>
          <p>
            이 기기의 실천 기록·본 기록·숨긴 카드·설정이 모두 백업 파일 내용으로 바뀝니다. 되돌릴 수 없습니다.
          </p>
          <p className="mt-2 rounded-box bg-bg px-3 py-2 text-[15px]">
            {pending.exportedAt.slice(0, 10)} 백업 · 실천 {pending.practice.length}개 · 본 기록 {pending.shown.length}개 · 숨긴 카드 {pending.hidden.length}개
          </p>
        </ConfirmDialog>
      )}
    </section>
  )
}
