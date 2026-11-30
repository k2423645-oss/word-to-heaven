/**
 * 성경 본문 암호화: data/bible/{krv,easy}.json → public/bible/{krv,easy}.enc
 *
 *   npm run encrypt-bible
 *
 * - 비밀번호는 실행할 때 화면에서 두 번 입력받는다 (입력 글자는 보이지 않음).
 *   비밀번호는 파일·코드·환경 변수 어디에도 저장하지 않는다.
 * - 형식: src/lib/bibleCrypto.ts (PBKDF2-SHA256 → AES-256-GCM, gzip 압축)
 * - 만든 뒤 바로 다시 풀어 원본과 바이트 단위로 같은지 확인한다.
 * - 평문 본문(data/bible/)은 계속 .gitignore에 있고, .enc만 public/에 두어 앱과 함께 배포한다.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { decryptBible, encryptBible } from '../src/lib/bibleCrypto.ts'

const ROOT = resolve(import.meta.dirname, '..')
const VERSIONS = ['krv', 'easy'] as const
const MIN_LENGTH = 10

// 터미널이 아닐 때(파이프 입력) 줄을 차례로 읽는다
const pipedLines = process.stdin.isTTY ? (null as never) : createInterface({ input: process.stdin })[Symbol.asyncIterator]()

/** 글자를 화면에 표시하지 않고 한 줄 읽는다. (터미널이 아니면 표준 입력에서 한 줄) */
function askHidden(prompt: string): Promise<string> {
  const stdin = process.stdin
  if (!stdin.isTTY) {
    process.stdout.write(prompt + '\n')
    return pipedLines.next().then((r) => (r.done ? '' : r.value))
  }
  return new Promise((res) => {
    process.stdout.write(prompt)
    let value = ''
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false)
          stdin.pause()
          stdin.off('data', onData)
          process.stdout.write('\n')
          res(value)
          return
        }
        if (ch === '\u0003') {
          stdin.setRawMode(false)
          process.stdout.write('\n취소했습니다.\n')
          process.exit(130)
        }
        if (ch === '\u007f' || ch === '\b') value = [...value].slice(0, -1).join('')
        else if (ch >= ' ') value += ch
      }
    }
    stdin.on('data', onData)
  })
}

async function main() {
  const pw = await askHidden('비밀번호: ')
  if ([...pw].length < MIN_LENGTH) {
    console.error(`✕ 비밀번호는 ${MIN_LENGTH}자 이상으로 정해 주세요. (암호문은 공개 저장소에 올라가므로 길수록 안전합니다)`)
    process.exit(1)
  }
  const again = await askHidden('비밀번호 확인: ')
  if (pw !== again) {
    console.error('✕ 두 번 입력한 비밀번호가 다릅니다.')
    process.exit(1)
  }

  const outDir = resolve(ROOT, 'public/bible')
  mkdirSync(outDir, { recursive: true })

  for (const v of VERSIONS) {
    const src = resolve(ROOT, 'data/bible', `${v}.json`)
    const raw = readFileSync(src)
    const text = raw.toString('utf8')
    const enc = await encryptBible(text, pw)

    // 검증: 다시 풀어서 원본과 바이트 단위로 같은지
    const back = Buffer.from(await decryptBible(enc, pw), 'utf8')
    if (!back.equals(raw)) {
      console.error(`✕ ${v}: 복호화 결과가 원본과 다릅니다. 파일을 만들지 않았습니다.`)
      process.exit(1)
    }

    const out = resolve(outDir, `${v}.enc`)
    writeFileSync(out, enc)
    const kb = (n: number) => `${Math.round(n / 1024).toLocaleString('ko-KR')}KB`
    console.log(`✓ ${v}: ${kb(raw.length)} → public/bible/${v}.enc ${kb(enc.length)} (복호화 확인 완료)`)
  }
  console.log('\n이제 public/bible/*.enc를 커밋하고 push하면 앱과 함께 배포됩니다.')
}

await main()
