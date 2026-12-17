/**
 * Records a LogiParty demo clip for Sanity upload (artifacts only).
 * Run: node scripts/record-logiparty-demo.mjs
 */
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
import path from 'node:path'

import {chromium} from 'playwright'

const OUT_DIR = '/opt/cursor/artifacts'
const VIEWPORT = {width: 1280, height: 800}
const LAUNCH_URL = 'https://try.logiparty.com/demo/launch'
const DURATION_MS = 26_000

mkdirSync(OUT_DIR, {recursive: true})

const rawWebm = path.join(OUT_DIR, 'logiparty-demo-raw.webm')
const mp4Out = path.join(OUT_DIR, 'logiparty-demo.mp4')
const webmOut = path.join(OUT_DIR, 'logiparty-demo.webm')
const posterOut = path.join(OUT_DIR, 'logiparty-demo-poster.png')

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {stdio: 'inherit'})
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`))))
  })
}

async function pause(page, ms) {
  await page.waitForTimeout(ms)
}

async function main() {
  const browser = await chromium.launch({headless: true})
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: {dir: OUT_DIR, size: VIEWPORT},
  })
  const page = await context.newPage()

  console.log('Launching demo sandbox…')
  await page.goto(LAUNCH_URL, {waitUntil: 'domcontentloaded', timeout: 120_000})
  await page.waitForLoadState('networkidle', {timeout: 120_000}).catch(() => {})
  await pause(page, 4000)

  const clickByText = async (text, options = {}) => {
    const locator = page.getByRole('link', {name: text}).or(page.getByRole('button', {name: text}))
    if ((await locator.count()) > 0) {
      await locator.first().click(options)
      return true
    }
    const loose = page.getByText(text, {exact: false})
    if ((await loose.count()) > 0) {
      await loose.first().click(options)
      return true
    }
    return false
  }

  await clickByText('Inventory', {timeout: 15_000}).catch(() => clickByText('inventory'))
  await pause(page, 1500)
  await clickByText('Client', {timeout: 8000}).catch(() => {})
  await pause(page, 1200)
  await clickByText('Invoices', {timeout: 8000}).catch(() => {})
  await pause(page, 1200)
  await clickByText('Storage', {timeout: 8000}).catch(() => {})
  await pause(page, 2500)

  const clientPortal = await clickByText('Client portal', {timeout: 4000 }).catch(() => false)
  if (!clientPortal) {
    await clickByText('Switch role', {timeout: 4000}).catch(() => {})
    await pause(page, 800)
    await clickByText('Client', {timeout: 4000}).catch(() => {})
  }
  await pause(page, DURATION_MS)

  await page.screenshot({path: posterOut, fullPage: false})
  const video = page.video()
  await context.close()
  await browser.close()

  const saved = await video.path()
  await run('ffmpeg', ['-y', '-i', saved, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-movflags', '+faststart', mp4Out])
  await run('ffmpeg', ['-y', '-i', saved, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '35', webmOut])
  console.log('Wrote:', mp4Out, webmOut, posterOut)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})