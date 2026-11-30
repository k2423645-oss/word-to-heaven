import { useId, useState } from 'react'
import { db } from '../db/db'
import { UNLOCK_MESSAGE, unlockBible } from '../db/unlockBible'
import { notifyBibleChanged } from '../db/useBibleStatus'

/** 비밀번호 입력 → 앱에 함께 배포된 암호화 본문을 풀어 적재 */
export default function BibleUnlock() {
  const id = useId()
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!pw || busy) return
    setBusy(true)
    setError(null)
    const r = await unlockBible(db, pw)
    setBusy(false)
    if (r.ok) {
      setPw('')
      notifyBibleChanged()
    } else {
      setError(UNLOCK_MESSAGE[r.reason])
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)}>
      <label htmlFor={id} className="mb-2 block text-label font-bold text-ink-2">
        비밀번호
      </label>
      <input
        id={id}
        type="password"
        autoComplete="current-password"
        value={pw}
        onChange={(e) => {
          setPw(e.target.value)
          setError(null)
        }}
        disabled={busy}
        aria-invalid={error !== null}
        aria-describedby={error ? `${id}-err` : undefined}
        className="mb-3 h-btn w-full rounded-btn border border-line-2 bg-surface px-4 text-[18px] outline-none focus:border-primary"
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="mb-3 text-[16px] leading-[1.6] font-semibold text-ink">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !pw}
        className="flex h-btn w-full items-center justify-center rounded-btn bg-primary text-[18px] font-bold text-white disabled:opacity-60"
      >
        {busy ? '본문을 여는 중…' : '본문 열기'}
      </button>
    </form>
  )
}
