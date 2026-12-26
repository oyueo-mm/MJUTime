/** 카카오톡 안에서 열렸는지. 인앱 브라우저는 파일 저장과 공유가 막혀 있고, 기기에 따라 3D가 안 켜진다 */
export const inKakao = /KAKAOTALK/i.test(navigator.userAgent)
/** 보던 주소 그대로 휴대폰의 기본 브라우저에서 연다 */
export const openOutside = () => { location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}` }
/** 인앱 브라우저는 새 복사 방법을 막을 때가 있어 예전 방법으로 한 번 더 한다 */
export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true } catch { /* 아래로 */ }
  const field = document.createElement('textarea'); field.value = text; field.readOnly = true; field.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text'
  document.body.append(field); field.select(); field.setSelectionRange(0, text.length)
  try { return document.execCommand('copy') } catch { return false } finally { field.remove() }
}
