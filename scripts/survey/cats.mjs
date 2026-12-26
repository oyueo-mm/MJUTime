// 고양이 목록에 쓰는 그림 public/cats/*.jpg 를 지도에서 찍는다. 고양이 생김새가 바뀌면 다시 돌린다. dev 서버 필요
// CHROME=크롬자리 node scripts/survey/cats.mjs [id,id|all]
import { mkdir, writeFile } from 'node:fs/promises'
import { stage } from './stage.mjs'
const only = process.argv[2]?.split(','), wants = id => !only || only.includes(id), dir = 'public/cats'; await mkdir(dir, { recursive: true })
const HUMAN = ['dding'], NATURE = ['hongcha', 'godeung', 'hodong', 'tomok', 'tomok2', 'cheese', 'kkam']
const save = async (s, path, w, h, q) => { const data = await s.page.evaluate(async ([w, h, q]) => { window.paint(); const from = window.__ENGINE__.renderer.domElement, to = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = to.getContext('2d'), k = Math.max(w / from.width, h / from.height); c.imageSmoothingQuality = 'high'; c.drawImage(from, (w - from.width * k) / 2, (h - from.height * k) / 2, from.width * k, from.height * k); return to.toDataURL('image/jpeg', q) }, [w, h, q]); await writeFile(path, Buffer.from(data.split(',')[1], 'base64')); console.log(path) }
await Promise.all([['human', HUMAN], ['nature', NATURE]].map(async ([campus, ids]) => {
  if (!ids.some(wants) && !(campus === 'nature' && wants('all'))) return
  const s = await stage(campus, { width: 960, height: 600 })
  await s.js(`window.WHERE = null; const e = window.__ENGINE__; e.setTime('day'); e.setSeason('summer'); e.renderer.preserveDrawingBuffer = true`)
  for (const id of ids) if (wants(id)) { // 마주 앉은 얼굴
    await s.js(`{ const e = __ENGINE__; e.walk(false); e.met.add('${id}'); e.walk(true, 'cat:${id}') }`); for (let i = 0; i < 3; i++) { await s.js(`__ENGINE__.world.cats.cats.find(c => c.mind.who.id === '${id}').mind.summon()`); await s.run(3) } /* 자고 있으면 깨워 부른다 */
    await s.js(`{ const e = __ENGINE__; if (e.petting) e.unpet(); e.pet('${id}') }`); await s.run(6)
    await s.js(`{ const e = __ENGINE__, f = e.world.cats.face.at, w = e.walker; e.crouch = () => {}; e.gaze = null; const yaw = Math.atan2(f.x - w.x, f.z - w.z); const d = 1; e.seen = () => { e.camera.position.set(f.x - Math.sin(yaw) * d, f.y + .16, f.z - Math.cos(yaw) * d); e.camera.lookAt(f.x, f.y + .0, f.z); e.camera.fov = 34; e.camera.updateProjectionMatrix(); e.dirty = true }; e.seen() }`)
    await s.run(1.2); await save(s, `${dir}/${id}.jpg`, 304, 192, .78); await s.js(`delete __ENGINE__.crouch; delete __ENGINE__.seen; __ENGINE__.unpet()`)
  }
  if (campus === 'nature' && wants('all')) { // 단체 사진: 백마상 앞에 여덟이 모였다
    await s.js(`(async () => {
      const at = p => import(location.pathname + 'src/map/' + p), [{ Moulds, Puppet, furs }, P, { COATS }] = await Promise.all([at('fur.ts'), at('cat.ts'), at('coat.ts')]), THREE = await import(performance.getEntriesByType('resource').map(r => r.name).find(n => /deps\\/three\\.js/.test(n)))
      const e = __ENGINE__, floor = e.world.floor, moulds = new Moulds(), skin = furs(), wet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 }), [X, Z, YAW] = [${process.env.AT || '252.6,-87.8,.698'}], cos = Math.cos(YAW), sin = Math.sin(YAW)
      e.walk(false); e.walk(true, [X + sin * 3, Z + cos * 3]); e.world.cats.group.visible = false
      const row = [['tomok', 'SIT', -.62, -.42, .1], ['kkam', 'SIT', -.2, -.5, .02], ['hodong', 'SIT', .22, -.48, -.05], ['godeung', 'SIT', .63, -.4, -.15], ['hongcha', 'LOAF', -.72, .12, .35], ['dding', 'BASK', -.05, .2, .12], ['cheese', 'CURL', .5, .22, -.5], ['tomok2', 'SIT', .86, .1, -.3]]
      for (const [id, pose, x, z, turn] of row) { const wx = X + x * cos + z * sin, wz = Z - x * sin + z * cos, p = new Puppet(moulds, COATS[id], skin, wet, P[pose], pose); p.pose(P[pose], pose === 'CURL' ? P[pose].face : [-turn * .7 - x * .12, -.12, x * .1], pose); p.eyes(id !== 'hongcha' && id !== 'cheese'); p.detail(9); const g = new THREE.Group(); g.add(p.group); g.position.set(wx, floor(wx, wz) + .004, wz); g.rotation.y = YAW + turn; e.scene.add(g)
        const sh = e.world.cats.shade.clone(); sh.position.y = .01; sh.scale.set(.2, 1, .33); g.add(sh) }
      e.crouch = () => {}; e.seen = () => { const y = floor(X, Z); e.camera.position.set(X + sin * 2.15, y + .5, Z + cos * 2.15); e.camera.lookAt(X, y + .74, Z); e.camera.fov = 46; e.camera.updateProjectionMatrix(); e.dirty = true }; e.seen()
    })()`); await s.run(1.5); await save(s, `${process.env.OUT || dir + '/all.jpg'}`, 960, 600, .82)
  }
  await s.close()
}))
