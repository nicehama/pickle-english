export interface Mission {
  id: string;
  label: string;
  en: string;
  /** 이 중 하나라도 발화에 나오면 달성 */
  keywords: string[];
}

export interface ScenarioBeat {
  ai: string;
  ko: string;
  hint: string;
}

export interface NaturalExpr {
  match: string[];
  text: string;
  note: string;
}

export interface Scenario {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  place: string;
  level: string;
  minutes: number;
  persona: { name: string; role: string; emoji: string };
  missions: Mission[];
  beats: ScenarioBeat[];
  closings: string[];
  naturals: NaturalExpr[];
}

export const SCENARIOS: Scenario[] = [
  {
    id: "cafe",
    title: "카페에서 주문하기",
    subtitle: "음료 주문 · 옵션 · 결제",
    icon: "☕",
    place: "Bean & Berry 카페",
    level: "초급",
    minutes: 3,
    persona: { name: "Emma", role: "바리스타", emoji: "👩‍🍳" },
    missions: [
      { id: "cafe-order", label: "음료 주문하기", en: "Order a drink", keywords: ["americano", "latte", "coffee", "tea", "smoothie", "juice", "i'll have", "can i get", "could i get", "order"] },
      { id: "cafe-option", label: "옵션 변경 요청하기", en: "Change an option", keywords: ["ice", "iced", "milk", "oat", "soy", "syrup", "shot", "size", "extra", "less", "without", "warm", "hot"] },
      { id: "cafe-pay", label: "결제·포장 묻기", en: "Handle payment / takeaway", keywords: ["to go", "for here", "card", "cash", "pay", "receipt", "takeaway"] },
    ],
    beats: [
      { ai: "Hi there! Welcome to Bean & Berry. What can I get started for you today?", ko: "어서 오세요, 빈 앤 베리입니다. 무엇을 드릴까요?", hint: "I'll have an iced Americano, please." },
      { ai: "Sure, one iced Americano. Would you like it with any milk or syrup?", ko: "네, 아이스 아메리카노 한 잔이요. 우유나 시럽을 넣어 드릴까요?", hint: "No milk, but could I get it with less ice?" },
      { ai: "Got it — less ice. Is that for here or to go?", ko: "알겠습니다, 얼음 적게요. 매장에서 드세요, 포장이세요?", hint: "To go, please." },
      { ai: "Perfect. That comes to $4.50. How would you like to pay?", ko: "좋습니다. 4달러 50센트입니다. 어떻게 결제하시겠어요?", hint: "I'll pay by card. Could I get a receipt?" },
      { ai: "All set! Here's your receipt. Your drink will be ready at the end of the counter.", ko: "완료됐습니다. 영수증 여기 있습니다. 음료는 카운터 끝에서 받으시면 됩니다.", hint: "Thank you! Have a nice day." },
    ],
    closings: [
      "Was there anything else I can help you with?",
      "You're all set — enjoy your drink!",
      "No problem at all. Have a great day!",
    ],
    naturals: [
      { match: ["americano", "latte", "coffee", "drink", "order"], text: "I'll have an iced Americano with less ice, please.", note: "주문은 I'll have + 명사가 가장 자연스럽습니다." },
      { match: ["ice"], text: "Could I get it with light ice?", note: "한국식 'less ice'도 통하지만 카페에서는 light ice를 더 많이 씁니다." },
      { match: ["to go", "takeaway", "here"], text: "To go, please.", note: "캐셔의 for here or to go? 질문에는 이 세 단어면 충분합니다." },
      { match: ["card", "cash", "pay"], text: "I'll pay by card, thanks.", note: "결제 수단은 by card / in cash로 말합니다." },
      { match: ["receipt"], text: "Could I get a receipt, please?", note: "영수증은 receipt, 발음은 /rɪˈsiːt/입니다." },
    ],
  },
  {
    id: "airport",
    title: "공항 체크인",
    subtitle: "예약 확인 · 수하물 · 좌석",
    icon: "✈️",
    place: "인천공항 체크인 카운터",
    level: "중급",
    minutes: 4,
    persona: { name: "Daniel", role: "체크인 직원", emoji: "🧑‍✈️" },
    missions: [
      { id: "air-docs", label: "예약·여권 제시하기", en: "Show booking & passport", keywords: ["passport", "reservation", "booking", "here", "here's", "under"] },
      { id: "air-bag", label: "수하물 부치기", en: "Check a bag", keywords: ["bag", "luggage", "suitcase", "check", "carry"] },
      { id: "air-seat", label: "좌석 요청하기", en: "Request a seat", keywords: ["seat", "window", "aisle", "exit", "row"] },
    ],
    beats: [
      { ai: "Good morning. May I see your passport and booking reference, please?", ko: "안녕하세요. 여권과 예약 번호를 보여 주시겠어요?", hint: "Here's my passport. I have a reservation under Lee." },
      { ai: "Thank you. Are you checking any bags today?", ko: "감사합니다. 오늘 부치실 짐이 있으신가요?", hint: "Yes, I'd like to check one suitcase." },
      { ai: "One bag, twenty kilos. Would you prefer a window or an aisle seat?", ko: "짐 하나, 20킬로입니다. 창가석과 통로석 중 어느 쪽이 좋으세요?", hint: "A window seat, please." },
      { ai: "Here's your boarding pass. Your gate is 24, and boarding starts at 3:40.", ko: "탑승권 여기 있습니다. 탑승구는 24번이고, 탑승은 3시 40분에 시작합니다.", hint: "Could you tell me how long security takes?" },
      { ai: "Security is about fifteen minutes right now. Have a pleasant flight!", ko: "보안 검색은 지금 15분 정도 걸립니다. 즐거운 여행 되세요!", hint: "Thank you very much." },
    ],
    closings: [
      "Is there anything else I can help you with?",
      "You're all checked in. Have a good flight!",
      "Enjoy your trip!",
    ],
    naturals: [
      { match: ["passport", "reservation", "booking"], text: "Here's my passport — the booking is under Lee.", note: "예약자 이름은 under + 성으로 말합니다." },
      { match: ["bag", "suitcase", "luggage"], text: "I'd like to check one bag, please.", note: "짐을 부치다는 check a bag입니다." },
      { match: ["window", "aisle", "seat"], text: "Could I get a window seat if possible?", note: "if possible을 붙이면 정중함이 살아납니다." },
      { match: ["gate", "boarding", "security"], text: "Which gate do I board at?", note: "탑승구는 board at gate로 물어봅니다." },
    ],
  },
  {
    id: "meeting",
    title: "비즈니스 미팅",
    subtitle: "안건 · 의견 · 다음 단계",
    icon: "💼",
    place: "화상 미팅 (Teams)",
    level: "중급",
    minutes: 4,
    persona: { name: "Sarah", role: "글로벌 파트너 매니저", emoji: "👩‍💼" },
    missions: [
      { id: "meet-agenda", label: "일정·안건 맞추기", en: "Align on the agenda", keywords: ["agenda", "schedule", "start", "timeline", "minutes"] },
      { id: "meet-opinion", label: "의견 제시하기", en: "Share an opinion", keywords: ["i think", "suggest", "propose", "my view", "agree", "we need"] },
      { id: "meet-next", label: "다음 단계 합의하기", en: "Agree on next steps", keywords: ["follow up", "get back", "send", "next", "deadline", "by friday", "by monday"] },
    ],
    beats: [
      { ai: "Thanks for joining. Shall we start with the agenda for today?", ko: "참석해 주셔서 감사합니다. 오늘 안건부터 시작할까요?", hint: "Sure, let's start with the launch schedule." },
      { ai: "Right. What's your view on the launch timeline?", ko: "좋습니다. 출시 일정에 대해 어떻게 보시나요?", hint: "I think we need two more weeks to prepare." },
      { ai: "That makes sense. Who will follow up on the numbers?", ko: "일리 있네요. 숫자는 누가 후속 확인할까요?", hint: "I'll get back to you by Friday with the numbers." },
      { ai: "Great. Could you also send a short summary to the team?", ko: "좋습니다. 팀에 짧은 요약도 보내 주시겠어요?", hint: "Of course, I'll send it this afternoon." },
      { ai: "Perfect. Then let's wrap up here — thanks everyone.", ko: "완벽합니다. 그럼 여기서 마무리하죠. 다들 감사합니다.", hint: "Thank you, I'll follow up by email." },
    ],
    closings: [
      "Anything else you'd like to add before we close?",
      "Great, let's take that offline and follow up by email.",
      "Thanks again — talk soon.",
    ],
    naturals: [
      { match: ["agenda", "schedule", "start"], text: "Let's go with the agenda we shared.", note: "회의 시작은 Shall we start with the agenda?로 물으면 매끄럽습니다." },
      { match: ["i think", "suggest", "view", "agree"], text: "From my side, the timeline feels tight.", note: "의견은 From my side / In my view로 시작하면 부드럽습니다." },
      { match: ["follow up", "get back", "send", "by"], text: "I'll follow up by email by Friday.", note: "follow up on + 주제, by + 기한의 조합이 기본입니다." },
      { match: ["summary", "recap"], text: "I'll send a short recap right after this.", note: "회의 요약은 recap이 가장 흔한 단어입니다." },
    ],
  },
  {
    id: "hotel",
    title: "호텔 체크인",
    subtitle: "예약 · 객실 요청 · 조식",
    icon: "🏨",
    place: "Harbor Hotel 프런트",
    level: "초급",
    minutes: 3,
    persona: { name: "Min", role: "프런트 데스크", emoji: "🧑‍💼" },
    missions: [
      { id: "hotel-booking", label: "예약 확인하기", en: "Confirm the booking", keywords: ["reservation", "booking", "name", "check in", "checking", "here", "here's"] },
      { id: "hotel-room", label: "객실 요청하기", en: "Request a room", keywords: ["room", "quiet", "floor", "twin", "king", "view"] },
      { id: "hotel-info", label: "조식·부대시설 묻기", en: "Ask about facilities", keywords: ["breakfast", "wifi", "gym", "pool", "time", "served"] },
    ],
    beats: [
      { ai: "Good evening, welcome to Harbor Hotel. Are you checking in?", ko: "안녕하세요, 하버 호텔입니다. 체크인하시나요?", hint: "Yes, I have a reservation under Lee." },
      { ai: "Found it — two nights. Would you like a room on a higher floor?", ko: "찾았습니다, 2박이시네요. 높은 층 방으로 드릴까요?", hint: "Could I have a quiet room, please?" },
      { ai: "Certainly. Breakfast is served from 7 to 10 on the second floor.", ko: "물론입니다. 조식은 2층에서 7시부터 10시까지 제공됩니다.", hint: "Is breakfast included in the rate?" },
      { ai: "Yes, it's included. Is there anything else you need?", ko: "네, 포함되어 있습니다. 더 필요한 게 있으신가요?", hint: "Could you keep my bags after check-out?" },
      { ai: "Of course. Here's your key card — room 1204. Enjoy your stay!", ko: "물론입니다. 키 카드 여기 있습니다. 1204호입니다. 편히 지내세요!", hint: "Thank you very much." },
    ],
    closings: [
      "Anything else I can do for you?",
      "Just call the front desk if you need anything.",
      "Enjoy your stay with us!",
    ],
    naturals: [
      { match: ["reservation", "booking", "check in"], text: "I have a reservation under Lee.", note: "예약 확인은 under + 성 한 마디로 끝납니다." },
      { match: ["room", "quiet", "floor"], text: "Could I have a quiet room on a higher floor?", note: "요청은 Could I have로 시작하면 정중합니다." },
      { match: ["breakfast", "wifi", "gym"], text: "What time is breakfast served?", note: "시설 안내는 What time is ~ served?가 기본입니다." },
      { match: ["bag", "luggage", "check-out"], text: "Could you keep my bags until this evening?", note: "짐 보관은 keep my bags until + 시간입니다." },
    ],
  },
];

export const SCENARIO_MAP: Record<string, Scenario> = Object.fromEntries(
  SCENARIOS.map((s) => [s.id, s])
);
