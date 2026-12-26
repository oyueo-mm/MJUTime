import mewFile from './meow.mp3?url'
import purrFile from './purr.mp3?url'
import { LAP, LEAD, VOICES } from './voice'

/** 골골송과 첫인사 울음. 둘 다 진짜 고양이 녹음이고 처음 쓰다듬을 때 받는다. 휴대폰은 같이 떨린다 */
let context: AudioContext | null = null, now: { id: string; source: AudioBufferSourceNode; gain: GainNode; tone: number } | null = null, stop = 0, shook = 0, greeted = -Infinity, petting = '', level = 0
const files = new Map<string, Promise<AudioBuffer | null>>()
/** 한 번만 받는다. 못 받으면 다음 손길에 다시 */
function load(file: string, context: AudioContext) {
  let got = files.get(file); if (!got) { got = fetch(file).then(answer => { if (!answer.ok) throw new Error(String(answer.status)); return answer.arrayBuffer() }).then(data => context.decodeAudioData(data)).catch(() => { files.delete(file); return null }); files.set(file, got) } return got
}
/** 녹음 하나를 고양이마다 조금 다른 빠르기와 울림으로 튼다 */
async function start(id: string, context: AudioContext) {
  const sound = await load(purrFile, context); if (!sound || petting !== id || now?.id === id) return
  const { tone, warm } = VOICES[id] ?? VOICES.dding, source = context.createBufferSource(), body = context.createBiquadFilter(), gain = context.createGain(); body.type = 'lowshelf'; body.frequency.value = 180; body.gain.value = warm
  source.buffer = sound; source.loop = true; source.loopStart = LEAD; source.loopEnd = LEAD + LAP; source.playbackRate.value = tone; gain.gain.value = 0; gain.gain.setTargetAtTime(level, context.currentTime, .35); source.connect(body).connect(gain).connect(context.destination); source.start(0, LEAD + Math.random() * LAP); now = { id, source, gain, tone }
}
/** 짧은 울음 한 번. 고양이마다 높이가 다르고, 자꾸 울지는 않는다 */
async function greet(id: string, context: AudioContext) {
  const at = performance.now(); if (at - greeted < 20_000) return; greeted = at
  const sound = await load(mewFile, context); if (!sound || petting !== id || performance.now() - at > 1500) return // 늦게 받았으면 다음에
  const source = context.createBufferSource(), gain = context.createGain(); source.buffer = sound; source.playbackRate.value = (VOICES[id] ?? VOICES.dding).mew * (.97 + Math.random() * .06); gain.gain.value = .16; source.connect(gain).connect(context.destination); source.start()
}
/** 쓰다듬는 손이 닿을 때마다 부른다. 손을 떼면 저절로 잦아든다. 사람이 누른 뒤에만 불리므로 저절로 소리 나는 일은 없다 */
export function purr(id: string, strength: number) {
  try {
    context ??= new AudioContext(); if (context.state !== 'running') void context.resume(); const time = context.currentTime; level = .3 + strength * .5
    if (now && now.id !== id) { now.gain.gain.setTargetAtTime(0, time, .1); now.source.stop(time + .8); now = null }
    if (petting !== id) { petting = id; void greet(id, context) }
    if (now) { now.gain.gain.setTargetAtTime(level, time, .35); now.source.playbackRate.setTargetAtTime(now.tone * (.98 + strength * .04), time, .6) } else void start(id, context)
    clearTimeout(stop); stop = window.setTimeout(quiet, 900)
    const at = performance.now(); if (at - shook > 480 && matchMedia('(pointer: coarse)').matches) { shook = at; navigator.vibrate?.([14, 26, 14, 26, 14, 26, 14, 26, 14, 26, 14]) }
  } catch { /* 소리를 못 내는 브라우저 */ }
}
/** 잦아들고 나면 소리 장치도 쉬게 한다 */
function quiet() { clearTimeout(stop); level = 0; if (!context) return; now?.gain.gain.setTargetAtTime(0, context.currentTime, .4); stop = window.setTimeout(() => void context?.suspend(), 3000) }
/** 일어나거나 소리를 껐을 때 */
export function hush() { petting = ''; quiet() }
