/** 한 번 그려 그래픽카드로 넘기는 그림판에 쓴다. 이 표시가 없으면 브라우저가 그림을 그래픽카드에서 되읽어 넘겨 장마다 5ms쯤 더 든다(인문 여는 시간 1초 넘게 차이).
 *  걷는 동안 다시 그리는 땅 그림(`paint.ts`)에는 쓰지 않는다 */
export const SOFT: CanvasRenderingContext2DSettings = { willReadFrequently: true }
