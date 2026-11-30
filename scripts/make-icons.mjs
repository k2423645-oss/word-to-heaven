// 앱 아이콘 PNG 생성: public/icons/*.svg → PNG (192·512·maskable 512·apple-touch 180)
// 추가 패키지 없이, 설치된 Chrome을 헤드리스로 띄워 SVG를 정확한 크기로 찍는다.
// 사용: node scripts/make-icons.mjs   (Chrome 경로가 다르면 CHROME=<경로> 환경 변수)
// 아이콘 SVG를 바꿨을 때만 다시 실행하고, 생성된 PNG는 커밋한다.

import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const ICONS = join(ROOT, 'public/icons')
const CHROME =
  process.env.CHROME ??
  (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
    : process.platform === 'darwin'
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : 'google-chrome')

const JOBS = [
  { svg: 'icon.svg', out: 'icon-192.png', size: 192, transparent: true },
  { svg: 'icon.svg', out: 'icon-512.png', size: 512, transparent: true },
  { svg: 'icon-maskable.svg', out: 'icon-maskable-512.png', size: 512 },
  // iOS 홈 화면: 투명 영역 없이 꽉 찬 사각형 (모서리는 iOS가 둥글게 자름)
  { svg: 'icon-maskable.svg', out: 'apple-touch-icon.png', size: 180 },
]

const port = 9400 + Math.floor(Math.random() * 400)
const profile = mkdtempSync(join(tmpdir(), 'wth-icons-'))
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], {
  stdio: 'ignore',
})
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

try {
  let wsUrl
  for (let i = 0; i < 50 && !wsUrl; i++) {
    try {
      wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl
    } catch {}
    if (!wsUrl) await sleep(200)
  }
  if (!wsUrl) throw new Error(`Chrome에 연결하지 못했습니다: ${CHROME}`)
  const ws = new WebSocket(wsUrl)
  await new Promise((r) => (ws.onopen = r))
  let id = 0
  const pending = new Map()
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) pending.get(m.id)(m), pending.delete(m.id)
  }
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id
      pending.set(i, r)
      ws.send(JSON.stringify({ id: i, method, params }))
    })

  await send('Page.enable')
  for (const job of JOBS) {
    const svg = readFileSync(join(ICONS, job.svg), 'utf8')
    const html = `<!doctype html><html><body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${job.size}" height="${job.size}" style="display:block"></body></html>`
    await send('Emulation.setDeviceMetricsOverride', { width: job.size, height: job.size, deviceScaleFactor: 1, mobile: false })
    await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: job.transparent ? 0 : 1 } })
    await send('Page.navigate', { url: `data:text/html;base64,${Buffer.from(html).toString('base64')}` })
    await sleep(500)
    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: job.size, height: job.size, scale: 1 },
    })
    writeFileSync(join(ICONS, job.out), Buffer.from(shot.result.data, 'base64'))
    console.log(`✓ public/icons/${job.out} (${job.size}px)`)
  }
  ws.close()
} finally {
  proc.kill()
  await sleep(300)
  try {
    rmSync(profile, { recursive: true, force: true })
  } catch {}
}
