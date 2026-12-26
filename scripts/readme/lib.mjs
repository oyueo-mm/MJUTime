// 리드미 그림을 찍는 틀. 개발 서버의 __ENGINE__을 멈춰 세우고 한 장씩 그린다.
// 만드는 차례와 필요한 것은 art.mjs 머리말
import { chromium } from '@playwright/test'
import fs from 'node:fs'

export const LAUNCH = { executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }
export const PORT = 5174
for (const name of ['st', 'fr', 'cl', 'bg', 'out']) fs.mkdirSync(name, { recursive: true })
export async function start({ w, h, port = PORT, campus = 'nature' }) {
  const b = await chromium.launch(LAUNCH)
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  await p.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }))
  p.on('pageerror', e => console.log('ERR', e.message.slice(0, 300)))
  await p.goto(`http://127.0.0.1:${port}/MJUTime/#${campus}`); await p.waitForSelector('[data-status=ready]', { timeout: 90000 })
  await p.waitForTimeout(1800)
  await p.evaluate(() => {
    const e = window.__ENGINE__, R = Math.PI / 180; cancelAnimationFrame(e.frame); e.frame = 0; e.tick = () => {}
    e.observer.disconnect(); e.renderer.setPixelRatio(1); e.renderer.shadowMap.autoUpdate = false
    window.shot = (s, q = .92) => {
      if (s.season && s.season !== e.season) { e.setSeason(s.season); e.patch.x = 1e9 }
      if (s.time && s.time !== e.time) { e.setTime(s.time); e.patch.x = 1e9 }
      if (s.fresh) e.patch = { x: 1e9, z: 0, size: 0, walking: false }
      if (s.stage) { const w = e.world, land = new Set(w.land ? [w.land] : []), models = new Set([...w.models.values()].map(m => m.group)); for (const c of w.scene.children) { c.userData.was ??= c.visible; const kind = c.name === 'trees' ? 4 : models.has(c) ? 2 : land.has(c) || s.ground?.includes(w.scene.children.indexOf(c)) ? 1 : s.houses?.includes(w.scene.children.indexOf(c)) ? 2 : 3; c.visible = kind <= s.stage } e.renderer.shadowMap.needsUpdate = true }
      if (s.cam) { // [눈 x, y, z], [보는 점 x, y, z], fov
        const [at, look, fov] = s.cam; if (!e.walking) { e.walking = true; e.rig.enabled = false; e.camera.near = .12 }
        const [gx, gz] = s.near || [at[0], at[2]]; e.drop = null; e.walker.x = gx; e.walker.z = gz; e.walker.level = s.level ?? e.world.floor(gx, gz, at[1]); e.refine()
        e.camera.fov = fov || 62; e.camera.position.set(...at); e.camera.lookAt(...look)
      } else if (s.walk) { // [x, z, yaw, pitch, 눈높이 더하기]
        const [x, z, yaw, pitch = 0, up = 0] = s.walk
        if (!e.walking) { e.walking = true; e.rig.enabled = false; e.camera.near = .12 }
        e.drop = null; e.walker.x = x; e.walker.z = z; e.walker.level = s.level ?? e.world.floor(x, z)
        e.refine(); e.camera.fov = s.fov || 62; e.camera.position.set(x, e.walker.level + 1.62 + up, z); e.camera.rotation.set(pitch * R, yaw * R, 0, 'YXZ')
      } else {
        const [x, z, distance, heading, tilt, lift = 6] = s.sky
        if (e.walking) { e.walking = false; e.camera.near = 1; e.rig.enabled = true }
        e.camera.fov = s.fov || 42; e.rig.fly({ x, z, distance, heading: heading * R, tilt: tilt * R, lift }, 0); e.rig.update(.016); e.refine()
      }
      e.camera.updateProjectionMatrix(); e.camera.updateMatrixWorld()
      if (s.dt) for (let i = 0; i < (s.steps || 1); i++) { if (i % 20 === 0) e.thin(); e.drive(s.dt) }
      while (e.world.busy()) e.world.advance(e.renderer, 12)
      e.sky.mesh.position.copy(e.camera.position); e.thin(); e.renderer.render(e.scene, e.camera)
      return e.renderer.domElement.toDataURL('image/jpeg', q)
    }
  })
  const shot = async (s, file, q) => fs.writeFileSync(file, Buffer.from((await p.evaluate(([s, q]) => window.shot(s, q), [s, q])).split(',')[1], 'base64'))
  return { b, p, shot }
}
