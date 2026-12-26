/** 고양이마다의 목소리. tone은 골골송의 빠르기와 높이, warm은 낮은 울림(dB), mew는 울음의 높이. 진짜 고양이 사이의 차이(1초에 21~27번 떪)를 넘지 않는다 */
export const VOICES: Record<string, { tone: number; warm: number; mew: number }> = {
  dding: { tone: .96, warm: 2, mew: .7 }, hongcha: { tone: 1.05, warm: 0, mew: .84 }, godeung: { tone: 1.02, warm: -1, mew: .8 }, hodong: { tone: .92, warm: 3, mew: .66 },
  tomok: { tone: .98, warm: 1, mew: .74 }, tomok2: { tone: 1.08, warm: -1, mew: .88 }, cheese: { tone: .94, warm: 2, mew: .72 }, kkam: { tone: 1, warm: 0, mew: .78 },
}
/** `purr.mp3`에서 되풀이하는 토막의 시작과 길이(초). 앞뒤로 같은 소리가 조금씩 더 있어 어디서 풀어도 이음매가 없다 */
export const LEAD = .15, LAP = 9.58084
