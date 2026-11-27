export interface DrillItem {
  id: string;
  /** 한국어 프롬프트 */
  ko: string;
  /** 정답 영어 문장 */
  en: string;
  /** 이 변형에서만 짚어 줄 포인트 */
  point: string;
}

export interface PatternDrill {
  id: string;
  pattern: string;
  patternKo: string;
  meaning: string;
  icon: string;
  level: string;
  tip: string;
  items: DrillItem[];
}

/**
 * 스픽(Speak)식 패턴 집중 스피킹 드릴.
 * 핵심 패턴 하나를 4가지 상황으로 연속 발화하며 입에 붙입니다.
 */
export const PATTERN_DRILLS: PatternDrill[] = [
  {
    id: "could-i-get",
    pattern: "Could I get ~?",
    patternKo: "~ 주시겠어요?",
    meaning: "카페·식당·매장에서 무엇을 달라고 할 때 쓰는 가장 안전한 공손한 요청 표현",
    icon: "☕",
    level: "일상 · 초급",
    tip: "Can I get보다 한 단계 공손하고, I want보다 훨씬 부드럽습니다. 뒤에는 명사만 붙이면 됩니다.",
    items: [
      { id: "cig-1", ko: "아메리카노 한 잔 주세요.", en: "Could I get an Americano?", point: "Americano 앞에는 모음 소리라 an" },
      { id: "cig-2", ko: "영수증 주시겠어요?", en: "Could I get a receipt?", point: "receipt는 p를 읽지 않습니다 /rɪˈsiːt/" },
      { id: "cig-3", ko: "창가 자리로 주시겠어요?", en: "Could I get a window seat?", point: "자리·좌석은 seat, table은 식당 테이블" },
      { id: "cig-4", ko: "물 한 잔 더 주시겠어요?", en: "Could I get another glass of water?", point: "'한 잔 더'는 one more가 아니라 another" },
    ],
  },
  {
    id: "do-you-have",
    pattern: "Do you have ~?",
    patternKo: "~ 있나요?",
    meaning: "매장·호텔·식당에서 원하는 것이 있는지 먼저 물어볼 때",
    icon: "🛎️",
    level: "여행 · 초급",
    tip: "뒤에 any를 붙이면 '혹시 ~ 있나요'라는 느낌이 살아납니다. Do you guys have는 회화체입니다.",
    items: [
      { id: "dyh-1", ko: "빈방 있나요?", en: "Do you have any rooms available?", point: "빈방은 an empty room이 아니라 a room available" },
      { id: "dyh-2", ko: "무료 와이파이 있나요?", en: "Do you have free Wi-Fi?", point: "와이파이는 셀 수 없이 free Wi-Fi로" },
      { id: "dyh-3", ko: "이거 더 큰 사이즈 있나요?", en: "Do you have this in a larger size?", point: "사이즈 앞에는 전치사 in" },
      { id: "dyh-4", ko: "오늘 저녁 자리 있나요?", en: "Do you have any tables available tonight?", point: "식당 자리는 table로 물어봅니다" },
    ],
  },
  {
    id: "could-you",
    pattern: "Could you ~?",
    patternKo: "~ 해 주시겠어요?",
    meaning: "상대에게 부탁하거나 정중히 요청할 때 쓰는 비즈니스 기본 패턴",
    icon: "💼",
    level: "비즈니스 · 중급",
    tip: "동사원형이 바로 오고, 끝에 for me를 붙이면 부탁이 한결 부드러워집니다.",
    items: [
      { id: "cy-1", ko: "자료를 다시 보내 주시겠어요?", en: "Could you send the file again?", point: "다시 보내다는 resend 한 단어로도 가능" },
      { id: "cy-2", ko: "조금 더 크게 말씀해 주시겠어요?", en: "Could you speak a little louder?", point: "비교급 louder, more loudly보다 자연스러움" },
      { id: "cy-3", ko: "회의 시간을 3시로 옮겨 주시겠어요?", en: "Could you move the meeting to 3?", point: "시간을 옮길 때는 move ~ to + 시각" },
      { id: "cy-4", ko: "이 부분 확인해 주시겠어요?", en: "Could you check this part for me?", point: "for me를 붙이면 부탁이 부드러워집니다" },
    ],
  },
];

export const DRILL_MAP: Record<string, PatternDrill> = Object.fromEntries(
  PATTERN_DRILLS.map((d) => [d.id, d])
);
