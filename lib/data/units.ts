export type Theme = "daily" | "travel" | "business";
export type QType = "choice" | "tiles";

export interface Vocab {
  word: string;
  phonetic: string;
  ko: string;
  note?: string;
}

export interface Question {
  id: string;
  type: QType;
  /** 한국어 상황 설명 */
  ko: string;
  /** 화면에 보여줄 영어 문장 (빈칸은 ___) */
  prompt: string;
  /** choice: 빈칸에 들어갈 말 / tiles: 완성 문장 */
  answer: string;
  options?: string[];
  tiles?: string[];
  /** 정답이 채워진 완성 문장 (듣기·따라말하기용) */
  sentence: string;
  phonetic: string;
  nuance: string;
  tip: string;
  vocab: Vocab[];
}

export interface Unit {
  id: string;
  theme: Theme;
  title: string;
  subtitle: string;
  icon: string;
  questions: Question[];
}

export interface ThemeMeta {
  id: Theme;
  label: string;
  en: string;
  icon: string;
  accent: string;
}

export const THEMES: ThemeMeta[] = [
  { id: "daily", label: "일상", en: "Daily life", icon: "☕", accent: "brand" },
  { id: "travel", label: "여행", en: "Travel", icon: "✈️", accent: "ai" },
  { id: "business", label: "비즈니스", en: "Business", icon: "💼", accent: "sun" },
];

export const UNITS: Unit[] = [
  {
    id: "daily-cafe",
    theme: "daily",
    title: "카페에서 주문하기",
    subtitle: "음료 주문 · 옵션 · 결제",
    icon: "☕",
    questions: [
      {
        id: "cafe-1",
        type: "choice",
        ko: "카운터에서 아이스 아메리카노 한 잔을 주문합니다.",
        prompt: "Could I get ___ iced Americano, please?",
        answer: "an",
        options: ["an", "a", "the", "some"],
        sentence: "Could I get an iced Americano, please?",
        phonetic: "/kʊd aɪ ɡɛt ən aɪst əˌmɛrɪˈkɑːnoʊ pliːz/",
        nuance: "Americano는 모음 소리(/ə/)로 시작해서 a가 아니라 an을 씁니다. a iced라고 하면 원어민 귀에는 딱 걸립니다.",
        tip: "더 자연스럽게는 \"I'll have an iced Americano, please.\" — 주문할 때 I'll have가 가장 흔합니다.",
        vocab: [
          { word: "iced", phonetic: "/aɪst/", ko: "얼음을 넣은", note: "hot coffee의 반대" },
          { word: "Could I get", phonetic: "/kʊd aɪ ɡɛt/", ko: "~ 주시겠어요?", note: "Can I get보다 한 단계 공손" },
        ],
      },
      {
        id: "cafe-2",
        type: "choice",
        ko: "직원이 \"여기서 드실 건가요, 포장인가요?\"라고 물었습니다. 포장이라고 답합니다.",
        prompt: "Could you make it ___ , please?",
        answer: "to go",
        options: ["to go", "for go", "go out", "take out go"],
        sentence: "Could you make it to go, please?",
        phonetic: "/tuː ɡoʊ/",
        nuance: "미국식은 to go, 영국식은 takeaway입니다. 매장에서 먹는 건 for here. take out은 동사로는 쓰지만 \"to take out\"처럼 전치사 자리에 그대로 넣으면 어색합니다.",
        tip: "가장 짧은 답은 \"To go, please.\" — 캐셔가 Is that for here or to go?라고 물으면 이렇게만 답해도 됩니다.",
        vocab: [
          { word: "to go", phonetic: "/tuː ɡoʊ/", ko: "포장", note: "반대말 for here" },
          { word: "for here", phonetic: "/fər hɪr/", ko: "매장에서 먹기" },
        ],
      },
      {
        id: "cafe-3",
        type: "tiles",
        ko: "얼음을 빼고 달라고 정중하게 부탁합니다.",
        prompt: "얼음은 빼 주세요.",
        answer: "Could I get it without ice?",
        tiles: ["get", "Could", "without", "it", "I", "ice?"],
        sentence: "Could I get it without ice?",
        phonetic: "/wɪˈðaʊt aɪs/",
        nuance: "한국식으로 No ice, please라고 해도 통하지만, without ice가 훨씬 자연스럽습니다. 얼음을 적게는 less ice라고 합니다.",
        tip: "얼음을 적게 달라고 할 때는 \"Could I get it with less ice?\" — 한국 카페에서 자주 쓰는 요청입니다.",
        vocab: [
          { word: "without", phonetic: "/wɪˈðaʊt/", ko: "~ 없이" },
          { word: "less", phonetic: "/lɛs/", ko: "더 적게", note: "fewer는 셀 수 있는 것" },
        ],
      },
      {
        id: "cafe-4",
        type: "choice",
        ko: "계산대에서 카드로 결제하겠다고 말합니다.",
        prompt: "I'll pay ___ card.",
        answer: "by",
        options: ["by", "with", "on", "in"],
        sentence: "I'll pay by card.",
        phonetic: "/baɪ kɑːrd/",
        nuance: "결제 수단은 by card / in cash입니다. with는 도구를 말할 때라 \"pay with my card\"처럼 소유격이 붙어야 자연스럽습니다.",
        tip: "카드를 건네며 한마디로는 \"Card, please.\" — 실제 매장에서는 이 한 마디가 가장 흔합니다.",
        vocab: [
          { word: "pay by card", phonetic: "/peɪ baɪ kɑːrd/", ko: "카드로 결제하다" },
          { word: "receipt", phonetic: "/rɪˈsiːt/", ko: "영수증", note: "p는 묵음" },
        ],
      },
    ],
  },
  {
    id: "daily-shopping",
    theme: "daily",
    title: "매장에서 쇼핑하기",
    subtitle: "사이즈 · 착용 · 반품",
    icon: "🛍️",
    questions: [
      {
        id: "shop-1",
        type: "choice",
        ko: "옷을 들고 다른 색상이 있는지 묻습니다.",
        prompt: "Do you have this ___ a different color?",
        answer: "in",
        options: ["in", "on", "with", "by"],
        sentence: "Do you have this in a different color?",
        phonetic: "/ɪn ə ˈdɪfərənt ˈkʌlər/",
        nuance: "색이나 사이즈 앞에는 전치사 in을 씁니다. \"in blue\", \"in a medium\"처럼요. with a different color라고 하면 색이 붙어 있는 물건처럼 들립니다.",
        tip: "\"Does this come in black?\" — 색상 종류를 물을 때 원어민이 자주 쓰는 표현입니다.",
        vocab: [
          { word: "different", phonetic: "/ˈdɪfərənt/", ko: "다른" },
          { word: "come in", phonetic: "/kʌm ɪn/", ko: "(색·사이즈가) 나오다" },
        ],
      },
      {
        id: "shop-2",
        type: "tiles",
        ko: "한 사이즈 큰 것으로 달라고 합니다.",
        prompt: "한 사이즈 큰 걸로 주세요.",
        answer: "Could I get one size bigger?",
        tiles: ["size", "I", "one", "get", "Could", "bigger?"],
        sentence: "Could I get one size bigger?",
        phonetic: "/wʌn saɪz ˈbɪɡər/",
        nuance: "비교급 앞에 one size를 붙이면 '한 치수'라는 뜻이 됩니다. a size bigger도 가능하지만 one size bigger가 더 자연스럽습니다.",
        tip: "작은 사이즈는 \"one size smaller\", 한 치수 크게는 \"a size up\"이라고도 합니다.",
        vocab: [
          { word: "size", phonetic: "/saɪz/", ko: "치수" },
          { word: "a size up", phonetic: "/ə saɪz ʌp/", ko: "한 치수 크게" },
        ],
      },
      {
        id: "shop-3",
        type: "choice",
        ko: "입어봐도 되는지 물어봅니다.",
        prompt: "Can I ___ this on?",
        answer: "try",
        options: ["try", "wear", "fit", "put"],
        sentence: "Can I try this on?",
        phonetic: "/kæn aɪ traɪ ðɪs ɑːn/",
        nuance: "입어보는 행위는 try on입니다. wear는 이미 입고 있는 상태, fit은 사이즈가 맞다는 뜻이라 이 자리에 넣으면 의미가 달라집니다.",
        tip: "피팅룸은 fitting room, 미국 매장에서는 fitting room 또는 dressing room이라고 합니다.",
        vocab: [
          { word: "try on", phonetic: "/traɪ ɑːn/", ko: "입어보다" },
          { word: "fitting room", phonetic: "/ˈfɪtɪŋ ruːm/", ko: "피팅룸" },
        ],
      },
      {
        id: "shop-4",
        type: "choice",
        ko: "반품 규정이 어떻게 되는지 묻습니다.",
        prompt: "What's your ___ policy?",
        answer: "return",
        options: ["return", "refund", "repay", "give back"],
        sentence: "What's your return policy?",
        phonetic: "/rɪˈtɜːrn ˈpɑːləsi/",
        nuance: "매장에서 쓰는 고정 표현이 return policy(반품 규정)입니다. refund는 '환불금'이라는 명사라 refund policy도 쓰이지만, 교환이 포함된 규정은 return policy가 정확합니다.",
        tip: "\"How long do I have to return this?\" — 반품 기한을 물을 때 더 구체적인 표현입니다.",
        vocab: [
          { word: "return", phonetic: "/rɪˈtɜːrn/", ko: "반품하다" },
          { word: "exchange", phonetic: "/ɪksˈtʃeɪndʒ/", ko: "교환하다" },
        ],
      },
    ],
  },
  {
    id: "travel-airport",
    theme: "travel",
    title: "공항 체크인",
    subtitle: "카운터 · 수하물 · 탑승구",
    icon: "✈️",
    questions: [
      {
        id: "air-1",
        type: "choice",
        ko: "체크인 카운터가 어디인지 물어봅니다.",
        prompt: "Where is the ___ counter?",
        answer: "check-in",
        options: ["check-in", "check", "checking", "checkin"],
        sentence: "Where is the check-in counter?",
        phonetic: "/tʃɛk ɪn ˈkaʊntər/",
        nuance: "공항의 체크인 카운터는 check-in counter로 굳어진 명사입니다. check counter라고 하면 '점검대'처럼 들립니다.",
        tip: "탑승 수속은 check in(동사), 수속대는 check-in counter/desk로 구분합니다.",
        vocab: [
          { word: "check-in", phonetic: "/tʃɛk ɪn/", ko: "탑승 수속" },
          { word: "boarding pass", phonetic: "/ˈbɔːrdɪŋ pæs/", ko: "탑승권" },
        ],
      },
      {
        id: "air-2",
        type: "tiles",
        ko: "창가 자리로 부탁드린다고 말합니다.",
        prompt: "창가 자리로 부탁드립니다.",
        answer: "A window seat, please.",
        tiles: ["seat,", "window", "A", "please."],
        sentence: "A window seat, please.",
        phonetic: "/ə ˈwɪndoʊ siːt/",
        nuance: "좌석을 부탁할 때는 명사구만으로 충분합니다. 통로 쪽은 aisle seat(/aɪl/ — '아일'), 창가 쪽은 window seat입니다.",
        tip: "정중하게 길게 말하면 \"Could I get a window seat if possible?\"",
        vocab: [
          { word: "window seat", phonetic: "/ˈwɪndoʊ siːt/", ko: "창가 좌석" },
          { word: "aisle seat", phonetic: "/aɪl siːt/", ko: "통로 좌석", note: "s는 묵음" },
        ],
      },
      {
        id: "air-3",
        type: "choice",
        ko: "이 가방을 기내에 들고 타도 되는지 물어봅니다.",
        prompt: "Can I ___ this bag on board?",
        answer: "take",
        options: ["take", "bring", "carry", "hold"],
        sentence: "Can I take this bag on board?",
        phonetic: "/ɑːn bɔːrd/",
        nuance: "기내에 가지고 타다는 take ~ on board입니다. bring은 '가져오다'라 방향이 반대가 되고, carry는 손에 들고 옮긴다는 동작만 남습니다.",
        tip: "기내 수하물은 carry-on (bag) — \"Is this okay as a carry-on?\"이 실제로 가장 많이 쓰입니다.",
        vocab: [
          { word: "on board", phonetic: "/ɑːn bɔːrd/", ko: "기내에" },
          { word: "carry-on", phonetic: "/ˈkæri ɑːn/", ko: "기내 수하물" },
        ],
      },
      {
        id: "air-4",
        type: "choice",
        ko: "환승 정보를 어디서 받는지 물어봅니다.",
        prompt: "Where can I get ___ information?",
        answer: "transfer",
        options: ["transfer", "transit", "connect", "change"],
        sentence: "Where can I get transfer information?",
        phonetic: "/ˈtrænsfɜːr ˌɪnfərˈmeɪʃn/",
        nuance: "transfer는 갈아타는 행위 자체, transit은 공항의 환승 구역을 뜻합니다. '환승 안내'는 transfer information, '환승 구역'은 transit area로 씁니다.",
        tip: "실전에서는 \"Where do I transfer for Tokyo?\" 한 문장이면 충분합니다.",
        vocab: [
          { word: "transfer", phonetic: "/ˈtrænsfɜːr/", ko: "환승하다" },
          { word: "transit area", phonetic: "/ˈtrænzɪt ˈeriə/", ko: "환승 구역" },
        ],
      },
    ],
  },
  {
    id: "travel-hotel",
    theme: "travel",
    title: "호텔 체크인",
    subtitle: "예약 · 객실 요청 · 조식",
    icon: "🏨",
    questions: [
      {
        id: "hotel-1",
        type: "choice",
        ko: "프런트에서 예약했다며 체크인하겠다고 말합니다.",
        prompt: "I'd like to check ___ . I have a reservation.",
        answer: "in",
        options: ["in", "out", "on", "up"],
        sentence: "I'd like to check in. I have a reservation.",
        phonetic: "/tʃɛk ɪn/",
        nuance: "check in은 도착해 방을 배정받는 것, check out은 나가며 정산하는 것입니다. 호텔에서는 동사로 나눠 쓰고, 명사일 때만 check-in/check-out으로 붙여 씁니다.",
        tip: "예약자 이름을 말할 때는 \"It's under Lee.\" — '이 이름으로 예약돼 있어요'라는 뜻입니다.",
        vocab: [
          { word: "reservation", phonetic: "/ˌrezərˈveɪʃn/", ko: "예약" },
          { word: "under (a name)", phonetic: "/ˈʌndər/", ko: "~ 이름으로" },
        ],
      },
      {
        id: "hotel-2",
        type: "tiles",
        ko: "조용한 방으로 부탁한다고 말합니다.",
        prompt: "조용한 방으로 부탁드려요.",
        answer: "Could I have a quiet room?",
        tiles: ["a", "have", "Could", "room?", "quiet", "I"],
        sentence: "Could I have a quiet room?",
        phonetic: "/kʊd aɪ hæv ə ˈkwaɪət ruːm/",
        nuance: "호텔에서 요청할 때 have a room이 get a room보다 차분하게 들립니다. quiet의 발음은 /ˈkwaɪət/ — '콰이엇'에 가깝습니다.",
        tip: "층을 지정하려면 \"Could I have a room on a higher floor?\"를 덧붙입니다.",
        vocab: [
          { word: "quiet", phonetic: "/ˈkwaɪət/", ko: "조용한" },
          { word: "higher floor", phonetic: "/ˈhaɪər flɔːr/", ko: "더 높은 층" },
        ],
      },
      {
        id: "hotel-3",
        type: "choice",
        ko: "조식이 몇 시부터인지 묻습니다.",
        prompt: "What time is breakfast ___?",
        answer: "served",
        options: ["served", "opened", "started", "given"],
        sentence: "What time is breakfast served?",
        phonetic: "/sɜːrvd/",
        nuance: "조식은 '제공되는' 것이므로 수동태 is served가 자연스럽습니다. What time does breakfast start?도 맞지만, 호텔 안내문에서 가장 흔한 표현은 served입니다.",
        tip: "장소까지 물으면 \"Where is breakfast served?\" — 조식장 위치를 묻는 한 문장입니다.",
        vocab: [
          { word: "serve", phonetic: "/sɜːrv/", ko: "제공하다" },
          { word: "complimentary", phonetic: "/ˌkɑːmplɪˈmentəri/", ko: "무료의", note: "호텔 조식에 자주 붙는 말" },
        ],
      },
      {
        id: "hotel-4",
        type: "choice",
        ko: "체크아웃 후에 짐을 맡길 수 있는지 묻습니다.",
        prompt: "Can I ___ my luggage after check-out?",
        answer: "leave",
        options: ["leave", "put", "place", "give"],
        sentence: "Can I leave my luggage after check-out?",
        phonetic: "/liːv maɪ ˈlʌɡɪdʒ/",
        nuance: "호텔에 짐을 맡기는 것은 leave my luggage입니다. put/place는 어디에 놓는다는 물리적 위치만 말하고, 보관해 준다는 뜻이 빠집니다.",
        tip: "보관 서비스는 \"Could you keep my bags until this evening?\" — 시간을 붙이면 바로 처리됩니다.",
        vocab: [
          { word: "luggage", phonetic: "/ˈlʌɡɪdʒ/", ko: "짐", note: "불가산명사, luggages 아님" },
          { word: "keep", phonetic: "/kiːp/", ko: "맡아 두다" },
        ],
      },
    ],
  },
  {
    id: "biz-meeting",
    theme: "business",
    title: "비즈니스 미팅",
    subtitle: "일정 · 발표 · 정리",
    icon: "🤝",
    questions: [
      {
        id: "biz-1",
        type: "choice",
        ko: "회의 일정을 3시로 잡자고 제안합니다.",
        prompt: "Could we ___ the meeting for 3?",
        answer: "schedule",
        options: ["schedule", "book", "set", "hold"],
        sentence: "Could we schedule the meeting for 3?",
        phonetic: "/ˈskedʒuːl/",
        nuance: "schedule A for 시간은 'A를 그 시간에 잡다'는 정해진 결합입니다. set은 시간을 정한다는 뜻은 있지만 for와 함께 쓰면 어색합니다.",
        tip: "일정을 미룰 때는 \"Can we push it to 4?\" — 구어에서 가장 흔한 표현입니다.",
        vocab: [
          { word: "schedule", phonetic: "/ˈskedʒuːl/", ko: "일정을 잡다" },
          { word: "push it to", phonetic: "/pʊʃ ɪt tuː/", ko: "~로 미루다" },
        ],
      },
      {
        id: "biz-2",
        type: "tiles",
        ko: "그 부분은 다시 확인해서 알려 주겠다고 말합니다.",
        prompt: "그 부분은 제가 다시 확인하고 연락드릴게요.",
        answer: "Let me check and get back to you.",
        tiles: ["and", "me", "back", "Let", "get", "check", "to", "you."],
        sentence: "Let me check and get back to you.",
        phonetic: "/ɡɛt bæk tuː juː/",
        nuance: "get back to you는 '나중에 답을 주다'는 비즈니스 필수 표현입니다. I will answer you later보다 훨씬 자연스럽고, 답을 준다는 약속이 분명합니다.",
        tip: "언제까지인지 붙이면 신뢰가 생깁니다 — \"I'll get back to you by tomorrow.\"",
        vocab: [
          { word: "get back to", phonetic: "/ɡɛt bæk tuː/", ko: "회신하다" },
          { word: "follow up", phonetic: "/ˈfɑːloʊ ʌp/", ko: "후속 조치하다" },
        ],
      },
      {
        id: "biz-3",
        type: "choice",
        ko: "동료에게 자료를 화면에 띄워 달라고 부탁합니다.",
        prompt: "Could you ___ the slide up?",
        answer: "put",
        options: ["put", "bring", "show", "take"],
        sentence: "Could you put the slide up?",
        phonetic: "/pʊt ðə slaɪd ʌp/",
        nuance: "화면에 띄우다는 put up a slide / bring up a slide입니다. show the slide는 '슬라이드를 보여주다'로 뜻은 통하지만 up이 붙는 결합이 더 자연스럽습니다.",
        tip: "화면 공유는 \"Could you share your screen?\" — 요즘 온라인 미팅에서는 이 표현이 기본입니다.",
        vocab: [
          { word: "put up", phonetic: "/pʊt ʌp/", ko: "(화면에) 띄우다" },
          { word: "share screen", phonetic: "/ʃer skriːn/", ko: "화면을 공유하다" },
        ],
      },
      {
        id: "biz-4",
        type: "choice",
        ko: "발표자가 핵심을 짚어 설명해 줘서 고맙다고 말합니다.",
        prompt: "Thank you for ___ us through the key points.",
        answer: "walking",
        options: ["walking", "taking", "bringing", "leading"],
        sentence: "Thank you for walking us through the key points.",
        phonetic: "/ˈwɔːkɪŋ ʌs θruː/",
        nuance: "walk someone through는 '하나하나 짚어 설명하다'는 비즈니스 관용 표현입니다. take/bring/lead는 이 자리에서 '데려가다'로만 들립니다.",
        tip: "회의 마무리에는 \"Thanks for walking us through that.\" 한 문장이면 충분합니다.",
        vocab: [
          { word: "walk through", phonetic: "/wɔːk θruː/", ko: "차근차근 설명하다" },
          { word: "key points", phonetic: "/kiː pɔɪnts/", ko: "핵심 사항" },
        ],
      },
    ],
  },
  {
    id: "biz-email",
    theme: "business",
    title: "이메일·메신저",
    subtitle: "회신 · 첨부 · 마감",
    icon: "✉️",
    questions: [
      {
        id: "mail-1",
        type: "choice",
        ko: "빠른 회신을 부탁하며 메일을 맺습니다.",
        prompt: "Looking forward to your ___ reply.",
        answer: "prompt",
        options: ["prompt", "fast", "quick", "soon"],
        sentence: "Looking forward to your prompt reply.",
        phonetic: "/prɑːmpt/",
        nuance: "격식 메일에서 '신속한'은 prompt를 씁니다. fast/quick은 속도만 말하고 격식이 없어 비즈니스 메일 맺음말에 어울리지 않습니다.",
        tip: "조금 더 부드럽게는 \"I'd appreciate your reply by Friday.\" — 기한까지 함께 전합니다.",
        vocab: [
          { word: "prompt", phonetic: "/prɑːmpt/", ko: "신속한" },
          { word: "at your earliest convenience", phonetic: "/kənˈviːniəns/", ko: "가급적 빠른 시일 내에" },
        ],
      },
      {
        id: "mail-2",
        type: "tiles",
        ko: "파일을 첨부해 다시 보낸다고 알립니다.",
        prompt: "파일을 첨부하여 다시 보내드립니다.",
        answer: "I'm resending the file as an attachment.",
        tiles: ["the", "as", "I'm", "attachment.", "file", "an", "resending"],
        sentence: "I'm resending the file as an attachment.",
        phonetic: "/rɪˈsendɪŋ ... əˈtætʃmənt/",
        nuance: "한국어 '첨부하여'를 attached로만 옮기면 어색합니다. 파일을 다시 보낼 때는 resend the file as an attachment가 정확합니다.",
        tip: "본문 첫 줄에는 \"Please find the file attached.\" — 첨부 알림의 표준 문장입니다.",
        vocab: [
          { word: "attachment", phonetic: "/əˈtætʃmənt/", ko: "첨부 파일" },
          { word: "resend", phonetic: "/ˌriːˈsend/", ko: "다시 보내다" },
        ],
      },
      {
        id: "mail-3",
        type: "choice",
        ko: "이번 주 금요일까지 가능한지 마감을 확인합니다.",
        prompt: "Would it be possible ___ Friday?",
        answer: "by",
        options: ["by", "until", "till", "in"],
        sentence: "Would it be possible by Friday?",
        phonetic: "/baɪ ˈfraɪdeɪ/",
        nuance: "by Friday는 '금요일까지(그때까지 완료)', until Friday는 '금요일까지 계속'입니다. 마감을 물을 때 until을 쓰면 기한이 아니라 지속으로 읽힙니다.",
        tip: "\"Can you get it to me by Friday?\"가 가장 자연스러운 마감 요청입니다.",
        vocab: [
          { word: "by", phonetic: "/baɪ/", ko: "~까지 (완료)" },
          { word: "deadline", phonetic: "/ˈdedlaɪn/", ko: "마감" },
        ],
      },
      {
        id: "mail-4",
        type: "choice",
        ko: "회의 일정을 변경해야 할 것 같다고 정중히 알립니다.",
        prompt: "I'm afraid we need to ___ the meeting.",
        answer: "reschedule",
        options: ["reschedule", "rearrange", "replace", "remove"],
        sentence: "I'm afraid we need to reschedule the meeting.",
        phonetic: "/ˌriːˈskedʒuːl/",
        nuance: "일정을 다시 잡는 것은 reschedule입니다. rearrange는 순서를 바꾼다는 뜻이라 날짜를 옮긴다는 의미가 빠집니다.",
        tip: "사과를 앞에 붙이면 부드럽습니다 — \"I'm afraid we need to reschedule. Apologies for the short notice.\"",
        vocab: [
          { word: "reschedule", phonetic: "/ˌriːˈskedʒuːl/", ko: "일정을 다시 잡다" },
          { word: "short notice", phonetic: "/ʃɔːrt ˈnoʊtɪs/", ko: "갑작스러운 통보" },
        ],
      },
    ],
  },
];

export const ALL_QUESTIONS: Question[] = UNITS.flatMap((u) => u.questions);
export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);
export const UNIT_MAP: Record<string, Unit> = Object.fromEntries(UNITS.map((u) => [u.id, u]));
