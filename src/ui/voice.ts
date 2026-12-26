/** 고양이마다의 목소리. beat는 1초에 떠는 횟수(진짜는 21~27번), breath는 숨 한 번의 초, body는 몸집(클수록 낮게 울림), husk는 숨소리, mew는 울음의 높이 */
export interface Voice { beat: number; breath: number; body: number; husk: number; mew: number }
export const VOICES: Record<string, Voice> = {
  dding: { beat: 23, breath: 1.4, body: 1.12, husk: .9, mew: .7 }, hongcha: { beat: 25.6, breath: 1.22, body: .96, husk: .8, mew: .84 }, godeung: { beat: 24.6, breath: 1.16, body: 1, husk: 1.1, mew: .8 }, hodong: { beat: 21.8, breath: 1.5, body: 1.2, husk: 1, mew: .66 },
  tomok: { beat: 24, breath: 1.34, body: 1.08, husk: 1.2, mew: .74 }, tomok2: { beat: 26.2, breath: 1.14, body: .93, husk: .8, mew: .88 }, cheese: { beat: 22.8, breath: 1.3, body: 1.1, husk: .9, mew: .72 }, kkam: { beat: 25, breath: 1.26, body: 1.02, husk: 1, mew: .78 },
}
export const RATE = 22050
const BREATHS = 5
/** 몸이 울리는 높이(Hz), 세기, 잦아드는 시간(초). 위로 갈수록 여리고 짧아 이불 속에서처럼 먹먹하다 */
const MODES = [[52, .5, .016], [96, .62, .013], [165, .5, .01], [270, .5, .008], [410, .5, .0065], [640, .42, .0055], [950, .2, .004]] as const
/** 골골송 한 바퀴. 떨림 하나하나의 세기와 사이가 조금씩 달라 모터처럼 들리지 않는다. 끝을 넘는 소리는 처음에 겹쳐 이음매가 없다 */
export function purrLoop(voice: Voice, seed = 7): Float32Array<ArrayBuffer> {
  let state = seed * 7919 + 1; const random = () => { state = (state * 48271) % 2147483647; return state / 2147483647 }, wide = () => random() + random() - 1
  const spans = Array.from({ length: BREATHS }, () => voice.breath * (1 + wide() * .1)), long = Math.round(spans.reduce((sum, one) => sum + one, 0) * RATE), out = new Float32Array(long), puff = new Float32Array(long), air = new Float32Array(long)
  const ring = (at: number, force: number, bright: number) => {
    const start = Math.round(at * RATE), swell = Math.round(RATE * .0016)
    for (const [hz, loud, fade] of MODES) {
      const turn = 2 * Math.PI * hz / voice.body * (1 + wide() * .05) / RATE, size = force * loud * (1 + wide() * .45) * (hz > 200 ? bright : 1), phase = wide() * .7, drop = Math.exp(-1 / (fade * voice.body * RATE)); let sine = Math.sin(phase) * size, cosine = Math.cos(phase) * size; const dx = Math.cos(turn) * drop, dy = Math.sin(turn) * drop
      for (let i = 0, end = Math.round(fade * 6 * RATE); i < end; i++) { out[(start + i) % long] += sine * (i < swell ? i / swell : 1); const next = sine * dx + cosine * dy; cosine = cosine * dx - sine * dy; sine = next }
    }
    for (let i = 0, end = Math.round(.022 * RATE); i < end; i++) puff[(start + i) % long] += force * bright * Math.min(1, i / (swell * 2)) * Math.exp(-i / (.006 * RATE))
  }
  let from = 0
  for (const span of spans) {
    const inhale = span * (.52 + wide() * .03)
    for (const [begin, last, drawn] of [[from, inhale, true], [from + inhale, span - inhale, false]] as const) { // 들숨은 여리고 맑게, 날숨은 크고 낮게. 숨이 바뀔 때 잠깐 잦아든다
      const loud = (drawn ? .68 : 1) * (1 + wide() * .14), pace = voice.beat * (drawn ? 1.03 : .97)
      for (let t = .02 + random() * .01; t < last - .025;) { const part = t / last, hill = Math.sin(Math.PI * part ** (drawn ? .85 : .7)) ** .8, force = loud * (.1 + .9 * hill) * (1 + wide() * .38); ring(begin + t, force, drawn ? 1.15 : .9); ring(begin + t + (.3 + random() * .12) / pace, force * (.18 + random() * .22), .8); t += (1 + wide() * .07) / (pace * (.95 + .1 * hill)) }
      for (let i = 0, end = Math.round(last * RATE); i < end; i++) air[(Math.round(begin * RATE) + i) % long] = Math.sin(Math.PI * i / end) ** 1.4 * (drawn ? 1 : .75)
    }
    from += span
  }
  let low = 0, mid = 0, deep = 0; const noise = Float32Array.from({ length: long }, () => random() * 2 - 1)
  for (let lap = 0; lap < 2; lap++) for (let i = 0; i < long; i++) { low += (noise[i] - low) * .2; mid += (low - mid) * .2; deep += (mid - deep) * .05; if (lap) out[i] += (mid - deep) * (puff[i] * 2.4 + air[i] * .1) * voice.husk } // 두 바퀴째만 써서 거르개도 이어진다
  let sum = 0; for (const one of out) sum += one * one; const scale = .15 / Math.sqrt(sum / long); for (let i = 0; i < long; i++) out[i] = Math.tanh(out[i] * scale) // 모두 같은 크기. 튀는 꼭지는 둥글게
  return out
}
