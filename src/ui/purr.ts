/** 골골송. 소리 파일 없이 만든다: 낮은 잡음을 1초에 스물다섯 번쯤 떨고, 들숨과 날숨으로 커졌다 작아진다. 휴대폰은 같이 떨린다 */
let kit: { context: AudioContext; gain: GainNode } | null = null, stop = 0, shook = 0
function build() {
  const context = new AudioContext(), rate = context.sampleRate, beats = 75, long = Math.round(rate * 3), data = context.createBuffer(1, long, rate), out = data.getChannelData(0); let low = 0, deep = 0
  for (let i = 0; i < long; i++) { // 3초가 숨 한 번. 끝과 처음이 이어진다
    const t = i / long, inhale = t < .45, breath = .35 + .65 * Math.sin((inhale ? t / .45 : (t - .45) / .55) * Math.PI) ** .7, beat = (t * beats) % 1, puff = Math.exp(-beat * (inhale ? 5 : 3.6)) * Math.min(1, beat * 14)
    low += (Math.random() * 2 - 1 - low) * (inhale ? .085 : .06); deep += (low - deep) * .012; out[i] = (low - deep) * puff * breath * 2.6 + Math.sin(beat * Math.PI * 2) * puff * breath * .1
  }
  const source = context.createBufferSource(), gain = context.createGain(); source.buffer = data; source.loop = true; gain.gain.value = 0; source.connect(gain).connect(context.destination); source.start(); return { context, gain }
}
/** 쓰다듬는 손이 닿을 때마다 부른다. 손을 떼면 저절로 잦아든다. 사람이 누른 뒤에만 불리므로 저절로 소리 나는 일은 없다 */
export function purr(strength: number) {
  try {
    kit ??= build(); const { context, gain } = kit; if (context.state !== 'running') void context.resume(); gain.gain.setTargetAtTime(.12 + strength * .3, context.currentTime, .25); clearTimeout(stop); stop = window.setTimeout(hush, 900)
    const now = performance.now(); if (now - shook > 480 && matchMedia('(pointer: coarse)').matches) { shook = now; navigator.vibrate?.([14, 26, 14, 26, 14, 26, 14, 26, 14, 26, 14]) }
  } catch { /* 소리를 못 내는 브라우저 */ }
}
/** 잦아들고 나면 소리 장치도 쉬게 한다 */
export function hush() { clearTimeout(stop); if (!kit) return; const { context, gain } = kit; gain.gain.setTargetAtTime(0, context.currentTime, .3); stop = window.setTimeout(() => void context.suspend(), 2500) }
