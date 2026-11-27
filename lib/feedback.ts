import { SCENARIO_MAP, type Scenario } from "./data/scenarios";
import { matchesAny, normalize } from "./text";

export interface CorrectionResult {
  original: string;
  corrected: string;
  points: string[];
  natural: string;
  naturalNote: string;
  source: "demo" | "ai";
}

const ARTICLE_NOUNS: Record<string, string> = {
  americano: "an",
  espresso: "an",
  "iced americano": "an",
  apple: "an",
  latte: "a",
  coffee: "a",
  tea: "a",
  receipt: "a",
  room: "a",
  table: "a",
  menu: "a",
  bag: "a",
  seat: "a",
  taxi: "a",
  reservation: "a",
  drink: "a",
  sandwich: "a",
  water: "a glass of",
  milk: "some",
  sugar: "some",
};

const KONGLISH: [RegExp, string, string][] = [
  [/\bhand ?phone\b/gi, "cell phone", "'핸드폰'은 Konglish — 영어로는 cell phone 또는 mobile phone입니다."],
  [/\bself[- ]?camera\b/gi, "selfie", "'셀카'는 Konglish — 영어로는 selfie입니다."],
  [/\beye shopping\b/gi, "window shopping", "'아이쇼핑'은 Konglish — 영어로는 window shopping입니다."],
  [/\bskin ?ship\b/gi, "physical closeness", "'스킨십'은 Konglish — 문맥에 따라 physical closeness로 풀어 씁니다."],
  [/\bone[- ]piece\b/gi, "dress", "옷의 '원피스'는 영어로 dress입니다."],
];

function capitalize(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function ensureFinalPunctuation(s: string): string {
  if (!s) return s;
  const isQuestion = /^(can|could|would|will|do|does|did|is|are|was|were|where|what|when|why|how|who|may|should|shall)\b/i.test(s);
  if (/[!?]$/.test(s)) return s;
  if (s.endsWith(".")) return isQuestion ? s.slice(0, -1) + "?" : s;
  return isQuestion ? s + "?" : s + ".";
}

/**
 * 키가 없을 때도 매끄럽게 동작하는 규칙 기반 교정 엔진.
 * 한국인 학습자가 자주 틀리는 지점(관사·공손도·Konglish·전치사)을 우선 짚습니다.
 */
export function correctDemo(text: string, scenarioId?: string): CorrectionResult {
  const original = text.trim().replace(/\s+/g, " ");
  let work = original;
  const points: string[] = [];

  const replace = (re: RegExp, repl: string, point?: string, label?: string) => {
    const before = work;
    work = work.replace(re, repl as string);
    if (work !== before && point) points.push(point);
    return label;
  };

  // 1) 공손도
  replace(/\bcan i\b/gi, "Could I", "요청할 때는 Can I보다 Could I가 한 단계 공손하게 들립니다.");

  // 2) Konglish
  for (const [re, repl, point] of KONGLISH) {
    const before = work;
    work = work.replace(re, repl);
    if (before !== work) points.push(point);
  }

  // 3) I want → I'd like (서비스 상황)
  replace(/\bi want\b/gi, "I'd like", "주문·요청에서는 I want보다 I'd like가 부드럽습니다.");

  // 4) give me → could I get
  replace(/\bgive me\b/gi, "Could I get", "Give me는 명령처럼 들립니다. Could I get이 자연스럽습니다.");

  // 5) 관사
  const nounAlt = Object.keys(ARTICLE_NOUNS)
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/ /g, "\\s+"))
    .join("|");
  const articleRe = new RegExp(`\\b(get|have|want|need|order|like)\\s+(${nounAlt})\\b`, "i");
  const m = work.match(articleRe);
  if (m) {
    const nounKey = m[2].toLowerCase().replace(/\s+/g, " ");
    const art = ARTICLE_NOUNS[nounKey] ?? "a";
    work = work.replace(articleRe, (_all, verb: string, noun: string) => `${verb} ${art} ${noun}`);
    points.push(`셀 수 있는 명사 앞에는 a/an이 필요합니다. (${art} ${m[2].toLowerCase()})`);
  }
  // a/an 일치 (모음 글자라도 소리가 자음인 단어는 제외)
  const beforeAn = work;
  work = work.replace(/\ba\s+(?=[aeiou])(?!uni|use|user|one|euro)/gi, (s) => (s[0] === "A" ? "An " : "an "));
  work = work.replace(/\ban\s+(?=[^aeiou\s])/gi, (s) => (s[0] === "A" ? "A " : "a "));
  work = work.replace(/\ban\s+(hour|honest)/gi, (s) => (s[0] === "A" ? "An " : "an "));
  if (beforeAn !== work && !points.some((p) => p.startsWith("셀 수 있는 명사"))) {
    points.push("a와 an은 뒤 단어의 첫 소리로 정합니다. (모음 소리 → an)");
  }

  // 6) without
  replace(/\bno ice\b/gi, "without ice", "'얼음 빼고'는 no ice보다 without ice가 자연스럽습니다.");

  // 7) 의문문 어순·동사
  replace(/\bhow much (is it|it is) cost\b/gi, "how much does it cost", "의문문에서는 does it cost 어순이 맞습니다.");
  replace(/\bwhere (i can|can i) get\b/gi, "where can I get", "의문문에서는 where + can I + 동사원형 어순입니다.");
  replace(/\bcheck in (counter|desk)\b/gi, "check-in $1", "공항·호텔의 수속대는 check-in counter처럼 붙임표를 씁니다.");

  // 8) 형용사 -ed/-ing (기분은 -ed)
  const feelingFix: [RegExp, string, string][] = [
    [/\bi(?:'m| am) boring\b/gi, "I'm bored", "기분을 말할 때는 -ed입니다. 사람이 지루해하면 I'm bored, 사물이 지루하면 It's boring."],
    [/\bi(?:'m| am) confusing\b/gi, "I'm confused", "헷갈리는 사람은 confused, 헷갈리게 하는 것은 confusing입니다."],
    [/\bi(?:'m| am) tiring\b/gi, "I'm tired", "피곤한 사람은 tired, 피곤하게 하는 일은 tiring입니다."],
    [/\bi(?:'m| am) interesting\b/gi, "I'm interested", "관심 있는 사람은 interested, 흥미로운 것은 interesting입니다."],
  ];
  for (const [re, repl, point] of feelingFix) {
    const before = work;
    work = work.replace(re, repl);
    if (before !== work) points.push(point);
  }

  // 9) 동사 결합
  replace(/\bdiscuss about\b/gi, "discuss", "discuss는 타동사라 about이 필요 없습니다.");
  replace(/\bexplain me\b/gi, "explain to me", "explain은 사람 앞에 to가 필요합니다. (explain to me)");
  replace(/\bi very (like|love)\b/gi, "I really $1", "'아주 좋아해'는 very like가 아니라 really like입니다.");
  replace(/\bgo to home\b/gi, "go home", "home은 부사라 to를 쓰지 않습니다. (go home)");
  replace(/\btoo much (expensive|cheap|big|small)\b/gi, "too $1", "too much는 명사와, 형용사에는 much 없이 too를 씁니다.");

  // 10) please 위치와 마침표
  const beforePlease = work;
  work = work.replace(/\s*,?\s*please\s*([.!?])?$/i, ", please$1");
  const hadPlease = /\bplease\b/i.test(beforePlease);
  if (/^(could|can|may|would)\b/i.test(work) && !hadPlease) {
    work = work.replace(/[.!?]?$/, ", please.");
    points.push("부탁 끝에 please를 한 번 붙이면 훨씬 정중하게 들립니다.");
  }

  work = ensureFinalPunctuation(capitalize(work.replace(/\bi\b/g, "I")));

  const natural = buildNatural(work, scenarioId, original);
  if (!points.length) {
    points.push("문법 오류는 없습니다. 강세와 끊어 읽기만 다듬으면 원어민처럼 들립니다.");
  }

  return {
    original,
    corrected: work,
    points: points.slice(0, 3),
    natural: natural.text,
    naturalNote: natural.note,
    source: "demo",
  };
}

function buildNatural(corrected: string, scenarioId: string | undefined, original: string): { text: string; note: string } {
  const scenario = scenarioId ? SCENARIO_MAP[scenarioId] : undefined;
  const noEnd = corrected.replace(/[.!?]+$/, "").replace(/,\s*please$/i, "").trim();
  const isRequest = /^(could|can|would|will|may)\b/i.test(noEnd);
  const isQuestion = /^(can|could|would|will|where|what|when|why|how|do|does|did|is|are)\b/i.test(noEnd);

  // 1) 주문·요청 구조는 그 자리에서 더 자연스러운 동사로 바꿔 줍니다.
  if (/^(could|can) i get\b/i.test(noEnd) && /\b(americano|latte|coffee|tea|juice|smoothie)\b/i.test(noEnd)) {
    return {
      text: `I'll have ${noEnd.replace(/^(could|can) i get\s+/i, "")}, please.`,
      note: "주문할 때는 I'll have + 명사가 가장 자연스럽고 빠릅니다.",
    };
  }
  if (/^i'?d like\b/i.test(noEnd)) {
    return {
      text: `I'll take ${noEnd.replace(/^i'?d like\s+/i, "")}, please.`,
      note: "I'd like도 훌륭하지만, 매장에서는 I'll take가 더 가볍게 들립니다.",
    };
  }

  // 2) 시나리오별 원어민 표현 (단어 단위로 매칭해 'where'를 'here'로 오인하지 않습니다)
  if (scenario) {
    for (const expr of scenario.naturals) {
      if (matchesAny(`${original} ${corrected}`, expr.match)) {
        return { text: expr.text, note: expr.note };
      }
    }
  }

  // 3) 일반 규칙
  if (/^(could|can) i get\b/i.test(noEnd)) {
    return {
      text: `I'll have ${noEnd.replace(/^(could|can) i get\s+/i, "")}, please.`,
      note: "주문·요청은 I'll have + 명사로도 충분합니다.",
    };
  }
  if (isQuestion && /^(what time|when)\b/i.test(noEnd)) {
    return {
      text: `Could you tell me ${noEnd.charAt(0).toLowerCase() + noEnd.slice(1)}?`,
      note: "What time 대신 Could you tell me로 감싸면 한층 정중한 질문이 됩니다.",
    };
  }
  if (isRequest && !/\bplease\b/i.test(noEnd)) {
    return { text: `${noEnd}, please.`, note: "부탁에는 please를 붙이면 한결 부드럽습니다." };
  }
  return {
    text: corrected,
    note: "그대로 써도 자연스럽습니다. 이 문장을 소리 내어 두 번 말해 보세요.",
  };
}

/** 키가 없을 때 쓰는 데모 대화 진행 (사용자 발화에 맞춰 음료 이름은 바꿔 줍니다) */
export function demoReply(
  scenario: Scenario,
  userTurnCount: number,
  userText?: string
): { ai: string; ko: string } {
  let idx = Math.min(userTurnCount, scenario.beats.length - 1);
  const said = (userText ?? "").toLowerCase();
  // 이미 답한 질문은 건너뛰어 대화가 자연스럽게 이어지게 합니다.
  const alreadyAnswered = (i: number) => {
    const line = scenario.beats[i]?.ai.toLowerCase() ?? "";
    if (scenario.id !== "cafe") return false;
    if (line.includes("how would you like to pay") && /\b(card|cash|pay|paying)\b/.test(said)) return true;
    if (line.includes("for here or to go") && /(to go|takeaway|for here)/.test(said)) return true;
    if (line.includes("milk or syrup") && /(no milk|without milk|no syrup|less ice|milk|syrup)/.test(said)) return true;
    return false;
  };
  if (alreadyAnswered(idx) && idx + 1 < scenario.beats.length) idx += 1;
  let ai =
    userTurnCount < scenario.beats.length ? scenario.beats[idx].ai : scenario.closings[userTurnCount % scenario.closings.length];
  const koBase = userTurnCount < scenario.beats.length ? scenario.beats[idx].ko : "그 밖에 더 필요한 게 있으신가요?";
  let koOut = koBase;

  if (scenario.id === "cafe" && userText) {
    const m = /\b(iced\s+)?(americano|latte|cappuccino|mocha|espresso|tea|coffee|smoothie|juice)\b/i.exec(userText);
    if (m) {
      const name = m[2].toLowerCase();
      const drink = `${m[1] ? "iced " : ""}${name}`;
      ai = ai.replace(/iced Americano/g, drink).replace(/\bAmericano\b/g, drink);
      const koName: Record<string, string> = {
        americano: "아메리카노",
        latte: "라떼",
        cappuccino: "카푸치노",
        mocha: "모카",
        espresso: "에스프레소",
        tea: "차",
        coffee: "커피",
        smoothie: "스무디",
        juice: "주스",
      };
      const koDrink = `${m[1] ? "아이스 " : ""}${koName[name] ?? "음료"}`;
      koOut = koOut.replace(/아이스 아메리카노/g, koDrink).replace(/아메리카노/g, koName[name] ?? "음료");
    }
  }
  return { ai, ko: koOut };
}

export function currentHint(scenario: Scenario, userTurnCount: number): string {
  const idx = Math.min(userTurnCount, scenario.beats.length - 1);
  return scenario.beats[idx].hint;
}
