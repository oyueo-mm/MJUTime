import { ABOUT, WORDS } from './about'
import { SHOPS, type Shop } from './info'

export type CampusId = 'human' | 'nature'
export type Point = [number, number]
type NatureSkin = 'hallbase' | 'stucco' | 'curtain' | 'mjblank' | 'mintbox' | 'peach' | 'sandstone' | 'greystone' | 'siding' | 'greysiding' | 'yellowboard' | 'greypanel' | 'cement' | 'cementdark' | 'podium' | 'darkbrick' | 'dormcream' | 'dormpeach' | 'orangebrick' | 'steelboard' | 'glasswall' | 'ivorytile' | 'mintboard' | 'camel' | 'beige' | 'greycon' | 'cream2' | 'welfare' | 'chapelrock' | 'chapelstone' | 'chapelbrick' | 'chapeldrum' | 'greybrick' | 'palepanel' | 'greyslit' | 'slateblank' | 'darkpanel' | 'louver' | 'bluewall' | 'sandwall' | 'redblank' | 'gymcream' | 'gymband' | 'gymband2' | 'scigrid' | 'mjgrid' | 'mjstone' | 'mjrough' | 'columns' | 'creampanel' | 'darkglass' | 'paleglass' | 'redwall'
export type SkinId = NatureSkin | 'h-main' | 'miraeblank' | 'redblankwall' | 'mainend' | 'mainwhite' | 'adminback' | 'mccbrick' | 'mccfront' | 'mccgallery' | 'mccslit' | 'mccwall' | 'mccdeck' | 'mccshop' | 'pinktile' | 'gymtile' | 'gymstone' | 'drum' | 'h-student' | 'clayface' | 'h-mirae' | 'miraebrick' | 'miraetop' | 'intleast' | 'studentblank' | 'studentgrey' | 'studentgreyblank' | 'h-intl' | 'intltop' | 'dormwhite' | 'blank' | 'greywall' | 'balcony' | 'h-admin' | 'h-dorm' | 'cream' | 'white' | 'brick' | 'base' | 'stripes' | 'tiles' | 'slate' | 'tall' | 'darkbase' | 'pillars' | 'stone' | 'slabs' | 'sparse' | 'teal' | 'frames' | 'slits' | 'glass' | 'grid' | 'solid' | 'shed' | 'dorm' | 'pinkbase' | 'hanok'

export interface Place {
  id: string
  campus: CampusId
  name: string
  no?: string
  alias?: string[]
  /** OSM way id. 여러 동이면 여러 개. */
  osm?: string[]
  /** OSM에 없거나 두 건물이 한 윤곽으로 묶인 경우 직접 넣은 윤곽(m). */
  rings?: Point[][]
  floors: number
  below?: number
  /** 준공·개관 (YYYY-MM). 모르면 비움. */
  opened?: string
  use: string
  /** 안에 있는 것, '이름 3층' 꼴. 가게와 편의시설은 여기 말고 info.ts에 적으면 앞에 붙는다 */
  inside?: string[]
  /** 벽 모양 */
  skin: SkinId
  /** 건물이 아닌 곳(문, 공원, 동상). 층수와 모양은 쓰지 않는다 */
  open?: boolean
  /** 화면에 적을 규모. 비우면 층수로 적는다 */
  size?: string
  /** 추정으로 채운 부분. 만드는 사람이 보는 메모이고 화면에는 안 보인다. '층수'로 시작하면 층수 칸을 숨긴다 */
  guess?: string
}
export interface Stop { place: string; text: string }
export interface Campus {
  id: CampusId
  name: string
  city: string
  address: string
  /** 첫 화면 카메라: 바라보는 점, 거리, 방위각(도), 내려보는 각도(도) */
  view: { at: Point; distance: number; heading: number; tilt: number }
  /** 걷기 시작점과 바라보는 점 */
  gate: { at: Point; look: Point }
  course: { title: string; stops: Stop[] }
}

const NO_FLOORS = '층수 자료가 없거나 서로 달라 높이는 어림값'

export const campuses: Record<CampusId, Campus> = {
  human: {
    id: 'human', name: '인문캠퍼스', city: '서울', address: '서울 서대문구 거북골로 34',
    view: { at: [-300, 275], distance: 430, heading: 18, tilt: 38 },
    gate: { at: [-222, 313], look: [-252, 277] },
    course: {
      title: '처음 온 날',
      stops: [
        { place: 'h-gate', text: '여기서 시작해요. 담 없이 트여 있어요.' },
        { place: 'h-admin', text: '은행과 행정 부서가 있는 건물. 뒤쪽은 도서관 앞 광장이에요.' },
        { place: 'h-library', text: '물결 모양 유리 벽의 도서관. 열람실은 1층, 자료는 3·4층.' },
        { place: 'h-intl', text: '도서관 맞은편 강의동. 예전 이름은 경상관.' },
        { place: 'h-student', text: '학생식당은 3층. 평일 점심은 11:30~14:00.' },
        { place: 'h-main', text: '예전엔 본관이라 불렀어요. 교학팀이 가장 많이 모인 강의동.' },
        { place: 'h-mcc', text: '옥상은 운동장, 아래는 강의실과 상점. 2021년에 문을 열었어요.' },
      ],
    },
  },
  nature: {
    id: 'nature', name: '자연캠퍼스', city: '용인', address: '경기 용인시 처인구 명지로 116',
    view: { at: [85, -35], distance: 560, heading: 62, tilt: 38 },
    gate: { at: [93.6, -266], look: [100, -190] },
    course: {
      title: '언덕 끝까지',
      stops: [
        { place: 'n-gate', text: '둥글게 선 돌기둥이 정문. 여기서 나무 길이 명진당까지 곧게 뻗어요.' },
        { place: 'n-chapel', text: '부채꼴 공연·예배 건물. 셔틀버스 타는 곳이 바로 앞이에요.' },
        { place: 'n-student', text: '학생식당, 카페, 편의점이 모두 1층.' },
        { place: 'n-garden', text: '명진당 북쪽 공원. 나무 사이로 돌길이 이어져요.' },
        { place: 'n-myeongjin', text: '도서관과 박물관이 있어요. 식당은 지하.' },
        { place: 'n-create', text: '비스듬한 유리 상자를 얹은 모양. 4층에 빵집이 있어요.' },
        { place: 'n-stadium', text: '트랙과 잔디 구장. 서쪽을 따라 관중석이 휘어 있어요.' },
        { place: 'n-horse', text: '구름 위에서 공을 짚은 흰 말. 체육관 앞 잔디에 있어요.' },
        { place: 'n-gym', text: '백마상 건너, 팔각 지붕을 얹은 체육관.' },
        { place: 'n-hambak', text: '빵집과 편의점은 3층. 차세대과학관과 다리로 이어져요.' },
        { place: 'n-design', text: '건축과 디자인을 가르치는 언덕 위 건물.' },
        { place: 'n-eng3', text: '가장 안쪽 언덕의 붉은 벽돌 건물. 여기가 끝이에요.' },
      ],
    },
  },
}

export const places: Place[] = [
  // 인문: 층수·준공은 학교 시설 현황(2023) 기준
  { id: 'h-main', campus: 'human', name: '종합관', no: '1', alias: ['본관'], osm: ['462990137'], rings: [[[-397.4, 273.4], [-299.2, 269.2], [-298.1, 287.7], [-396.3, 292.2]]], floors: 10, below: 1, opened: '1971-08', use: '강의동', inside: ['대강당 10층', '인문대학 교학팀 7층', '사회과학대학 교학팀 6층', '미디어·휴먼라이프대학 교학팀 6층', 'AI·소프트웨어융합대학 교학팀 3층', '교목실 2층', '방목기초교육대학 교학팀 1층', 'PC실 1층'], skin: 'h-main' },
  { id: 'h-student', campus: 'human', name: '학생회관', no: '2', alias: ['회관'], osm: ['462990141'], rings: [[[-284.4, 279.6], [-253.8, 277.3], [-255.5, 254.3], [-286.1, 256.6]]], floors: 10, below: 1, opened: '1982-02', use: '식당·동아리', inside: ['창의융합공간 4층', '휴게실 3층', '소강당 1층'], skin: 'h-student' },
  { id: 'h-mirae', campus: 'human', name: '미래관', alias: ['별관'], osm: ['640328305'], rings: [[[-457.4, 282.6], [-455.6, 303.2], [-403.7, 298.8], [-404.9, 278.4]]], floors: 6, below: 1, opened: '1982-09', use: '강의동', inside: ['미래융합대학 교학팀 2층'], skin: 'h-mirae' },
  { id: 'h-intl', campus: 'human', name: '국제관', no: '4', alias: ['경상관'], osm: ['462990138'], rings: [[[-248.1, 178.4], [-228.2, 178], [-225.7, 249.1], [-245.8, 249.7]]], floors: 9, below: 1, opened: '1982-09', use: '강의동', inside: ['멀티미디어실 1층'], skin: 'h-intl' },
  { id: 'h-admin', campus: 'human', name: '행정동', no: '5', osm: ['462990140'], rings: [[[-221.2, 286.6], [-202.9, 285.6], [-195.3, 279.2], [-181.8, 267.9], [-168.2, 285.4], [-172, 288.5], [-175.6, 291.6], [-179, 294.6], [-182.4, 297.7], [-185.6, 300.5], [-189.3, 303.4], [-193, 306], [-197, 307.5], [-200.9, 308], [-205, 308.5], [-209, 308.9], [-213, 309.2], [-216.6, 309.5], [-219.8, 309.7]]], floors: 5, below: 1, opened: '1997-06', use: '행정', inside: ['대학일자리플러스센터 1층'], skin: 'h-admin', guess: '길 쪽은 거리뷰에서 잼. 북쪽 마당과 층별 높이는 영상과 항공사진을 보고 어림' },
  { id: 'h-library', campus: 'human', name: '방목학술정보관', no: '9', alias: ['도서관', '인문도서관'], osm: ['462990139'], floors: 4, below: 3, opened: '2010-01', use: '도서관', inside: ['인문·사회과학 자료실 4층', '자연과학·예체능 자료실 3층', '디지털정보자료실 3층', '그룹스터디룸 2층', '한국학자료관 2층', '대학사료실 2층', '열람실 1층', '국제회의장 1층', '주차장 지하'], skin: 'glass', guess: '바깥선은 항공사진, 층 높이와 창은 거리뷰와 탐방 영상을 보고 어림' },
  { id: 'h-mcc', campus: 'human', name: 'MCC관', no: '10', alias: ['베리타스홀', '코이노니아홀'], osm: ['1127358152'], floors: 2, below: 2, opened: '2021-08', use: '강의실·상점·운동장', inside: ['경영대학 교학팀 4층', '아너칼리지 교학팀 3층', '대학원 교학팀 3층', '베리타스홀', '코이노니아홀', '다목적 체육관', '옥상 운동장'], size: '4개 층', skin: 'glass', guess: '층 높이와 계단 치수는 사진을 보고 어림' },
  { id: 'h-dorm', campus: 'human', name: '생활관', alias: ['기숙사'], osm: ['462990142'], floors: 7, below: 2, opened: '2006-02', use: '기숙사', inside: ['운영사무실 4층', '택배실 1층', '휴게실'], size: '9개 층', skin: 'h-dorm', guess: '학교 연혁은 지상 7층, 생활관 안내는 9층. 연혁을 따름' },

  // 자연: 이름은 학교 안내도, 층수·개관은 공개 위키, 생활관 층수는 생활관 안내 기준
  { id: 'n-student', campus: 'nature', name: '학생회관', no: '1', osm: ['778045622'], rings: [[[-9.8, -202.6], [25.6, -225.6], [31, -217.2], [31, -226.2], [37.6, -230.4], [40, -229.4], [52.4, -209.2], [28.6, -193.8], [22, -203.2], [-0.4, -188.4]]], floors: 5, below: 2, opened: '1982-12', use: '식당·동아리', inside: ['학생지원팀 2층', '여학생 휴게실 2층'], skin: 'beige' },
  { id: 'n-create', campus: 'nature', name: '창조예술관', no: '2', alias: ['창조관', '예술관'], osm: ['778045618'], rings: [[[189.6, -142.2], [211.8, -113.2], [277.8, -157], [260, -186]]], floors: 6, opened: '2014-12', use: '강의동·행정', inside: ['스포츠·예술대학 교학팀 2층'], skin: 'slits', guess: NO_FLOORS },
  { id: 'n-myeongjin', campus: 'nature', name: '명진당', no: '3', alias: ['도서관', '자연도서관', '박물관'], osm: ['778045619'], rings: [[[137.8, -104.2], [102.6, -82], [131.6, -37.1], [166.6, -58.7]]], floors: 6, below: 1, opened: '1984-09', use: '도서관·박물관', inside: ['열람실 4·5층', '그룹스터디룸 4층', '노트북열람실 1층'], skin: 'frames' },
  { id: 'n-eng1', campus: 'nature', name: '제1공학관', no: '4', alias: ['1공학관', '공학관'], rings: [[[-25.4, -93.6], [-13.4, -76.6], [57.6, -122.8], [46, -140]]], floors: 5, below: 1, opened: '1982-12', use: '강의동', skin: 'stripes' },
  { id: 'n-eng5', campus: 'nature', name: '제5공학관', no: '5', alias: ['5공학관', 'IT관'], rings: [[[27, -80.4], [70, -13.6], [85.6, -24], [42.6, -90.8], [46.6, -95.6], [39.4, -107.4], [22.4, -99.8], [21.2, -99], [30, -85], [26, -82]]], floors: 7, opened: '1985-11', use: '강의동', inside: ['반도체·ICT대학 교학팀 5층', '스마트시스템공과대학 교학팀 2층'], skin: 'tall' },
  { id: 'n-culture', campus: 'nature', name: '체육문화관', no: '6', alias: ['예체능관'], rings: [[[335.2, -82.9], [348.7, -61.4], [340.9, -56.5], [346.8, -47], [326, -34.2], [318.6, -50.4], [336.6, -61.4], [329.1, -73], [310.7, -61.8], [298.9, -75.7], [319.6, -88.4], [326.5, -77.4]]], floors: 4, opened: '1990-05', use: '강의동', skin: 'stone' },
  { id: 'n-gym', campus: 'nature', name: '체육관', no: '7', rings: [[[277, -70.6], [252, -54.6], [246.4, -26], [262, -1], [291.6, 4.6], [316.6, -11], [323, -40], [306, -64.6]]], floors: 4, below: 1, opened: '1990-05', use: '체육관', skin: 'solid', guess: '지붕 경사는 안내도를 보고 어림' },
  { id: 'n-eng2', campus: 'nature', name: '제2공학관', no: '8', alias: ['2공학관', '에코바이오관'], rings: [[[-47.3, -31.7], [-32.3, -41.3], [9.7, 24.3], [-5.3, 34.3]]], floors: 8, below: 1, opened: '1992-02', use: '강의동', skin: 'tiles' },
  { id: 'n-hambak', campus: 'nature', name: '함박관', no: '9', osm: ['778045625', '778045627', '778045628'], rings: [[[108.4, 44.8], [121, 64], [130.4, 58], [138.6, 73.6], [175.6, 49.6], [167, 35], [174, 28.6], [161, 9]]], floors: 5, below: 1, opened: '1997-05', use: '강의동', skin: 'slabs' },
  { id: 'n-athlete', campus: 'nature', name: '명승관', no: '10', alias: ['선수숙소'], osm: ['778045649'], floors: 3, below: 1, use: '선수 숙소', inside: ['선수 식당 1층', '매점 1층', '웨이트룸 지하'], skin: 'camel', guess: '뒷면은 어림' },
  { id: 'n-rotc', campus: 'nature', name: '학군단', no: '11', alias: ['ROTC'], osm: ['778045645'], floors: 2, opened: '1998-04', use: '학군단', inside: ['행정실'], skin: 'mintboard', guess: '뒷면은 어림' },
  { id: 'n-design', campus: 'nature', name: '디자인조형센터', no: '12', alias: ['건축관', '디자인관', '건축대학'], osm: ['778045636', '778045637', '778045638'], floors: 5, below: 1, opened: '1997-02', use: '건축·디자인', skin: 'cream', guess: NO_FLOORS },
  { id: 'n-eng4', campus: 'nature', name: '제4공학관', no: '13', alias: ['4공학관', '토목환경관'], osm: ['778045640'], floors: 3, below: 1, opened: '2000-03', use: '토목 강의·연구', inside: ['측량기자재실 1층', '토질실험실 1층', '측량실험실 2층', '토목연구정보센터 3층'], skin: 'pillars' },
  { id: 'n-lab14', campus: 'nature', name: '구조재료실험동', no: '14', osm: ['778045643'], floors: 2, use: '실험동', inside: ['구조재료실험실 1층', '콘크리트구조연구실 2층'], skin: 'shed', guess: '층수는 바깥 사진을 보고 어림' },
  { id: 'n-lab15', campus: 'nature', name: '수리모형실험동', no: '15', osm: ['778045642'], floors: 2, use: '실험동', inside: ['수리모형실험실 1층', '수리연구실 2층'], skin: 'shed', guess: '층수는 바깥 사진을 보고 어림' },
  { id: 'n-bangmok', campus: 'nature', name: '방목기념관', no: '16', rings: [[[25, 59.6], [29, 56.4], [34, 53.6], [38, 52.3], [42, 51.7], [46, 52], [51, 53.8], [55.4, 57], [50.6, 62], [46, 65.6], [39, 69.6], [32, 72.2]]], floors: 4, below: 1, opened: '1999-06', use: '기념관·식당', inside: ['대회의실 1층'], skin: 'solid', guess: '윤곽은 항공사진을 보고 어림' },
  { id: 'n-coop', campus: 'nature', name: '산학협력관', no: '17', osm: ['778045624', '778045629', '778045630'], rings: [[[69.9, 68.9], [81.3, 85.3], [88.2, 80.6], [88.9, 81.6], [101.7, 73.6], [89.2, 55.5]], [[90.4, 84.6], [97, 96.2], [115.2, 83.6], [109.2, 73.3]]], floors: 8, below: 1, opened: '1999-12', use: '산학협력', inside: ['산학협력단 3층', '시설관리팀 1층', '대회의실 8층'], skin: 'teal' },
  { id: 'n-lab18', campus: 'nature', name: '공동실험동', no: '18', osm: ['778045653', '778045654'], rings: [[[-121, -144.6], [-108.4, -124], [-62, -156.4], [-77, -177]], [[-68, -146.6], [-53.4, -125], [-42, -131.8], [-55.4, -153.6]]], floors: 1, opened: '1998-09', use: '실험동', inside: ['공동공작기계실 1층', '재료강도실습실 1층', '도자기연구소 1층'], skin: 'glass' },
  { id: 'n-eng3', campus: 'nature', name: '제3공학관', no: '19', alias: ['3공학관', '전기전자공학관'], osm: ['778045644'], floors: 6, below: 1, opened: '2003-11', use: '강의동', skin: 'brick' },
  { id: 'n-welfare', campus: 'nature', name: '학생복지관', no: '21', alias: ['복지관'], osm: ['778045623'], rings: [[[-18.2, -201.6], [-32.8, -192.4], [-9.8, -156.2], [5.4, -166]]], floors: 3, below: 1, opened: '2010-11', use: '편의시설', inside: ['휴게실 3층'], skin: 'welfare' },
  { id: 'n-chapel', campus: 'nature', name: '60주년채플관', no: '22', alias: ['채플관', '배움의교회'], osm: ['778045621'], rings: [[[-5.5, -290.7], [-43.9, -265.5], [-41.2, -261.3], [-34.3, -263.5], [-33.8, -263.4], [-34.3, -257.4], [-33.1, -251.6], [-30.4, -246.3], [-26.3, -241.9], [-21.3, -238.8], [-15.5, -237.1], [-9.6, -237.1], [-3.8, -238.6], [1.3, -241.7], [5.4, -246.0], [8.2, -251.3], [9.4, -257.1], [9.1, -263.0], [7.2, -268.7], [3.8, -273.6], [-0.8, -277.4], [0.0, -282.3]]], floors: 4, opened: '2008-12', use: '공연·예배', inside: ['교목실 4층'], skin: 'solid' },
  { id: 'n-science', campus: 'nature', name: '차세대과학관', no: '23', osm: ['778045626'], rings: [[[177.6, 1.2], [207.6, 50.4], [232, 34.6], [199.6, -13]]], floors: 7, opened: '2008-10', use: '실험·연구', skin: 'grid' },
  { id: 'n-hybrid', campus: 'nature', name: '하이브리드구조실험센터', no: '24', osm: ['778045639'], floors: 3, opened: '2009-02', use: '실험동', skin: 'shed', guess: NO_FLOORS },
  { id: 'n-dorm1', campus: 'nature', name: '명현관', no: '30', alias: ['제1생활관', '기숙사'], osm: ['778045666'], floors: 5, below: 1, use: '기숙사', inside: ['휴게실 4층', '세탁실 지하'], skin: 'dorm' },
  { id: 'n-dorm2', campus: 'nature', name: '명덕관', no: '31', alias: ['제2생활관', '기숙사'], osm: ['778045667'], floors: 5, below: 1, use: '기숙사', inside: ['운영팀 3층', '종합상황실 2층', '열람실 1층', '세탁실 1층'], skin: 'dorm' },
  { id: 'n-dorm3', campus: 'nature', name: '제3생활관 3동', no: '32', alias: ['기숙사'], osm: ['778045663'], floors: 5, below: 1, use: '기숙사', inside: ['열람실 1층', '세탁실 1층', '휴게실 4층'], skin: 'dorm' },
  { id: 'n-dorm4', campus: 'nature', name: '제3생활관 4동', no: '33', alias: ['기숙사'], osm: ['778045662'], floors: 10, below: 1, use: '기숙사', inside: ['열람실 1층', '세탁실 1층', '휴게실 1층'], skin: 'dorm' },
  { id: 'n-dorm5', campus: 'nature', name: '제3생활관 5동', no: '34', alias: ['기숙사'], osm: ['778045664'], floors: 10, below: 1, use: '기숙사', inside: ['열람실 1층', '세탁실 1층', '휴게실 1층'], skin: 'dorm' },
  { id: 'n-dormb', campus: 'nature', name: '제3생활관 복지동', no: '35', alias: ['기숙사'], osm: ['778045665'], floors: 2, below: 1, use: '기숙사 식당·편의', skin: 'pinkbase', guess: '문 자리는 어림' },
  { id: 'n-tennis', campus: 'nature', name: '실내테니스장', no: '84', osm: ['778045631'], floors: 2, opened: '2003-09', use: '체육시설', inside: ['코트 1층', '관람석 1층'], skin: 'shed', guess: '층수는 바깥 사진을 보고 어림' },
]
/** '학생식당 1층' */
export const shopText = ({ name, floor }: Shop) => floor ? `${name} ${floor}` : name
export const shopsOf = (place: Place): Shop[] => SHOPS[place.id] ?? []
for (const place of places) if (SHOPS[place.id]) place.inside = [...SHOPS[place.id].map(shopText), ...place.inside ?? []]
/** 건물이 아닌 곳. 코스와 찾기, 길찾기에 나온다 */
const open = (id: string, campus: CampusId, name: string, use: string, alias?: string[]): Place => ({ id, campus, name, use, alias, floors: 0, skin: 'solid', open: true })
export const spots: Place[] = [
  open('h-gate', 'human', '정문', '들머리'), open('n-gate', 'nature', '정문', '들머리'),
  open('h-field', 'human', '운동장', 'MCC관 옥상'), open('h-court', 'human', '농구장', 'MCC관 옥상'), open('h-minju', 'human', '강경대민주광장', '쉼터'), open('h-kang', 'human', '강경대 열사 동상', '동상'),
  open('h-pond', 'human', '명지호수', '산책로·연못'), open('h-stele', 'human', '양호거사비', '서울시 유형문화재'), open('h-letters', 'human', 'MCC관 앞 정원', '정원'),
  open('n-garden', 'nature', '명원', '공원'), open('n-horse', 'nature', '백마상', '조각'), open('n-stadium', 'nature', '대운동장', '운동장', ['종합운동장']), open('n-field', 'nature', '소운동장', '축구장'),
  open('n-courts', 'nature', '테니스장', '운동 코트'), open('n-jokgu', 'nature', '족구장', '운동 코트'), open('n-futsal', 'nature', '풋살장', '운동 코트'), open('n-hoops', 'nature', '농구장', '운동 코트'), open('n-tennis2', 'nature', '야외테니스장', '운동 코트'),
  open('n-theatre', 'nature', '야외음악당', '공연장'), open('n-hanok', 'nature', '실험한옥', '한옥'), open('n-pavilion', 'nature', '정자', '쉼터'), open('n-shuttle', 'nature', '셔틀버스 타는 곳', '채플관 앞 주차장'), open('n-stop', 'nature', '명지대 정류장', '버스 정류장'),
]
export const byId = new Map([...places, ...spots].map(place => [place.id, place]))
export const placesOf = (campus: CampusId) => places.filter(place => place.campus === campus)
export const spotsOf = (campus: CampusId) => spots.filter(place => place.campus === campus)
export const aboutOf = (place: Place): string | undefined => ABOUT[place.id]
const plain = (text: string) => text.replace(/[\s·]/g, '').toLowerCase()
/** 한 낱말이 얼마나 맞는지. 작을수록 가깝고 9는 안 맞음 */
function rank(place: Place, q: string) {
  const name = plain(place.name), alias = (place.alias ?? []).map(plain), words = (WORDS[place.id] ?? []).map(plain), inside = [place.use, ...(place.inside ?? [])].map(plain)
  if (name === q || place.no === q || place.no && `${place.no}번` === q) return 0
  if (alias.includes(q)) return .6
  if (words.includes(q)) return .8
  if (name.includes(q)) return 1
  if (alias.some(text => text.includes(q))) return 2
  if (inside.some(text => text.startsWith(q))) return 2.6
  if (inside.some(text => text.includes(q)) || kinds.some(kind => kind.name === q && (kind.id === 'spot' ? place.open : offers(place, kind.id).length > 0 || kind.test?.test(place.use)))) return 3
  return q.length > 1 && words.some(text => text.includes(q)) ? 3.4 : 9
}
/** 건물 이름, 별명, 안에 있는 것으로 찾는다. '함박관 편의점'처럼 띄어 쓰면 모두 맞는 곳 */
export function search(query: string, campus: CampusId): Place[] {
  const whole = plain(query); if (!whole) return placesOf(campus)
  const parts = query.trim().split(/\s+/).map(plain).filter(text => text && !/^(명지대|명지대학교|인문캠|자연캠|인문캠퍼스|자연캠퍼스)$/.test(text))
  const side = /자연캠/.test(whole) ? 'nature' : /인문캠/.test(whole) ? 'human' : campus
  const fit = (place: Place) => Math.min(rank(place, whole), parts.length ? Math.max(...parts.map(part => rank(place, part))) + (parts.length > 1 ? .2 : 0) : 9)
  return [...places, ...spots].map(place => ({ place, score: fit(place) })).filter(item => item.score < 9)
    .map(item => ({ ...item, score: item.score + (item.place.campus === side ? 0 : 1) })).sort((a, b) => a.score - b.score).map(item => item.place)
}

/** 모아 보기. 가게는 info.ts에 적은 갈래로, 나머지는 안내에 적힌 이름으로 고르고, 명소는 `spots` 그대로. 화면에 단추가 있는 것은 App.tsx의 ICONS */
export const kinds: { id: string; name: string; test?: RegExp }[] = [
  { id: 'spot', name: '명소' }, { id: 'food', name: '식당' }, { id: 'cafe', name: '카페' }, { id: 'store', name: '편의점' },
  { id: 'read', name: '도서관', test: /도서관|자료실|열람실/ },
  { id: 'mart', name: '마트' }, { id: 'bank', name: '은행' }, { id: 'copy', name: '복사' },
  { id: 'dorm', name: '기숙사', test: /^기숙사$/ },
]
/** 그 건물에서 고른 갈래에 드는 것 */
export function offers(place: Place, kind: string): string[] {
  const test = kinds.find(item => item.id === kind)?.test
  return test ? (place.inside ?? []).filter(text => test.test(text)) : shopsOf(place).filter(item => item.kinds.some(one => one === kind)).map(shopText)
}
/** 건물마다 이름표에 적을 말. 여럿이면 첫째와 나머지 수 */
export function collect(kind: string, campus: CampusId): Map<string, string> {
  if (kind === 'spot') return new Map(spotsOf(campus).map(place => [place.id, place.name]))
  const found = new Map<string, string>(), test = kinds.find(item => item.id === kind)?.test
  for (const place of placesOf(campus)) {
    const hits = offers(place, kind)
    if (hits.length) found.set(place.id, hits.length > 1 ? `${hits[0]} 외 ${hits.length - 1}곳` : hits[0]); else if (test?.test(place.use)) found.set(place.id, place.name)
  }
  return found
}
/** 가게를 뺀 나머지의 층별 묶음. 높은 층부터. */
export function byFloor(place: Place): { floor: string; items: string[] }[] {
  const groups = new Map<string, string[]>(), shops = new Set(shopsOf(place).map(shopText))
  for (const text of place.inside ?? []) if (!shops.has(text)) {
    const match = /^(.*) (지하|[\d·]+층)$/.exec(text), floor = match?.[2] ?? ''
    groups.set(floor, [...groups.get(floor) ?? [], match?.[1] ?? text])
  }
  const rank = (floor: string) => floor === '지하' ? -1 : floor ? parseInt(floor) : -2
  return [...groups].map(([floor, items]) => ({ floor, items })).sort((a, b) => rank(b.floor) - rank(a.floor))
}
