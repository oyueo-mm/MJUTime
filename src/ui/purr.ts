import mewFile from './meow.mp3?url'
import { purrLoop, RATE, VOICES } from './voice'

/** 골골송은 셈으로 만들고(`voice.ts`), 첫인사 울음만 진짜 소리다. 둘 다 처음 쓰다듬을 때 마련한다. 휴대폰은 같이 떨린다 */
let context: AudioContext | null = null, now: { id: string; source: AudioBufferSourceNode; gain: GainNode } | null = null, mew: Promise<AudioBuffer | null> | null = null, stop = 0, shook = 0, greeted = -Infinity, petting = ''
const loops = new Map<string, AudioBuffer>()
function start(id: string, context: AudioContext) {
  const voice = VOICES[id] ?? VOICES.dding; let loop = loops.get(id); if (!loop) { const data = purrLoop(voice, id.length + voice.beat | 0); loop = context.createBuffer(1, data.length, RATE); loop.copyToChannel(data, 0); loops.set(id, loop) }
  const source = context.createBufferSource(), gain = context.createGain(); source.buffer = loop; source.loop = true; gain.gain.value = 0; source.connect(gain).connect(context.destination); source.start(0, Math.random() * loop.duration); return { id, source, gain }
}
/** 짧은 울음 한 번. 고양이마다 높이가 다르고, 자꾸 울지는 않는다 */
async function greet(id: string, context: AudioContext) {
  const at = performance.now(); if (at - greeted < 20_000) return; greeted = at
  mew ??= fetch(mewFile).then(got => got.arrayBuffer()).then(got => context.decodeAudioData(got)).catch(() => null)
  const sound = await mew; if (!sound) { mew = null; return } if (petting !== id || performance.now() - at > 1500) return // 늦게 받았으면 다음에
  const source = context.createBufferSource(), gain = context.createGain(); source.buffer = sound; source.playbackRate.value = (VOICES[id] ?? VOICES.dding).mew * (.97 + Math.random() * .06); gain.gain.value = .16; source.connect(gain).connect(context.destination); source.start()
}
/** 쓰다듬는 손이 닿을 때마다 부른다. 손을 떼면 저절로 잦아든다. 사람이 누른 뒤에만 불리므로 저절로 소리 나는 일은 없다 */
export function purr(id: string, strength: number) {
  try {
    context ??= new AudioContext(); if (context.state !== 'running') void context.resume(); const time = context.currentTime
    if (now?.id !== id) { if (now) { now.gain.gain.setTargetAtTime(0, time, .1); now.source.stop(time + .8) } now = start(id, context) }
    if (petting !== id) { petting = id; void greet(id, context) }
    now.gain.gain.setTargetAtTime(.2 + strength * .38, time, .35); now.source.playbackRate.setTargetAtTime(.97 + strength * .05, time, .6); clearTimeout(stop); stop = window.setTimeout(quiet, 900)
    const at = performance.now(); if (at - shook > 480 && matchMedia('(pointer: coarse)').matches) { shook = at; navigator.vibrate?.([14, 26, 14, 26, 14, 26, 14, 26, 14, 26, 14]) }
  } catch { /* 소리를 못 내는 브라우저 */ }
}
/** 잦아들고 나면 소리 장치도 쉬게 한다 */
function quiet() { clearTimeout(stop); if (!context || !now) return; now.gain.gain.setTargetAtTime(0, context.currentTime, .4); stop = window.setTimeout(() => void context?.suspend(), 3000) }
/** 일어나거나 소리를 껐을 때 */
export function hush() { petting = ''; quiet() }
