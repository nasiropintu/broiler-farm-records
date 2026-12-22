export type BilingualText = {
  en: string;
  bn: string;
};

export type DailyPeriod = "morning" | "afternoon" | "evening";

export const DAILY_PERIOD_TASKS: Array<{ period: DailyPeriod; text: BilingualText }> = [
  {
    period: "morning",
    text: {
      en: "Check chick activity and distribution; inspect temperature at chick height; confirm clean water and starter feed; check crop filling; remove dead chicks and record count.",
      bn: "বাচ্চার চলাফেরা ও অবস্থান দেখুন; বাচ্চার উচ্চতায় তাপমাত্রা মাপুন; পরিষ্কার পানি ও স্টার্টার খাবার নিশ্চিত করুন; ক্রপ ভরা পরীক্ষা করুন; মৃত বাচ্চা সরিয়ে সংখ্যা লিখুন।",
    },
  },
  {
    period: "afternoon",
    text: {
      en: "Check drinking and feeding; observe panting or huddling; check litter for wet patches; ensure ventilation without direct drafts.",
      bn: "পানি ও খাবার খাওয়া দেখুন; হাঁপানো বা গাদাগাদি করছে কি না দেখুন; ভেজা লিটার পরীক্ষা করুন; সরাসরি ঠান্ডা বাতাস ছাড়া বাতাস চলাচল নিশ্চিত করুন।",
    },
  },
  {
    period: "evening",
    text: {
      en: "Refill feed and water; check brooder and backup power; secure doors and predator barriers; record mortality, feed and water.",
      bn: "খাবার-পানি দিন; ব্রুডার ও বিকল্প বিদ্যুৎ পরীক্ষা করুন; দরজা ও শিকারি প্রাণী ঠেকানোর ব্যবস্থা দেখুন; মৃত্যু, খাদ্য ও পানির হিসাব লিখুন।",
    },
  },
];

export const DAY_TASKS: BilingualText[] = [
  {
    en: "Confirm chick count, delivery condition, hatchery details and vaccination record; place chicks promptly; show water and feed; check crop filling.",
    bn: "বাচ্চার সংখ্যা, অবস্থা, হ্যাচারির তথ্য ও টিকার রেকর্ড নিন; দ্রুত ব্রুডিংয়ে দিন; পানি-খাবার চিনিয়ে দিন; ক্রপ পরীক্ষা করুন।",
  },
  {
    en: "Check chick distribution, temperature, feed and water access; remove wet litter; record mortality.",
    bn: "বাচ্চার অবস্থান, তাপমাত্রা, খাবার-পানির নাগাল দেখুন; ভেজা লিটার সরান; মৃত্যু লিখুন।",
  },
  {
    en: "Inspect activity, droppings, navel and legs; check drinker function and brooder safety.",
    bn: "চলাফেরা, বিষ্ঠা, নাভি ও পা দেখুন; পানির পাত্র ও ব্রুডারের নিরাপত্তা পরীক্ষা করুন।",
  },
  {
    en: "Expand brooding area if crowded; adjust feeder/drinker positions; check ventilation.",
    bn: "ভিড় হলে ব্রুডিংয়ের জায়গা বাড়ান; খাবার-পানির পাত্র ঠিক করুন; বাতাস চলাচল দেখুন।",
  },
  {
    en: "Weigh a small representative sample; inspect flock uniformity and litter.",
    bn: "কিছু প্রতিনিধিত্বমূলক পাখির ওজন নিন; ঝাঁকের সমতা ও লিটার দেখুন।",
  },
  {
    en: "Clean drinkers; check heating, curtains, backup power and leaks.",
    bn: "পানির পাত্র পরিষ্কার করুন; তাপ, পর্দা, বিকল্প বিদ্যুৎ ও লিক পরীক্ষা করুন।",
  },
  {
    en: "Review first-week mortality, sample weight, feed use and expenses; verify vaccine plan with vet.",
    bn: "প্রথম সপ্তাহের মৃত্যু, নমুনা ওজন, খাদ্য ও খরচ পর্যালোচনা করুন; পশুচিকিৎসকের সঙ্গে টিকার পরিকল্পনা নিশ্চিত করুন।",
  },
  {
    en: "Continue daily checks; expand space as needed; monitor temperature and litter moisture.",
    bn: "দৈনিক পরীক্ষা চালান; প্রয়োজনমতো জায়গা বাড়ান; তাপমাত্রা ও লিটারের আর্দ্রতা দেখুন।",
  },
  {
    en: "Adjust heat gradually only when bird behaviour and weather allow; keep fresh air moving.",
    bn: "পাখির আচরণ ও আবহাওয়া অনুযায়ী ধীরে তাপ কমান; তাজা বাতাস চলাচল রাখুন।",
  },
  {
    en: "Check feeder and drinker height; ensure all birds can reach feed and water.",
    bn: "খাবার ও পানির পাত্রের উচ্চতা ঠিক করুন; সব পাখি নাগাল পাচ্ছে কি না দেখুন।",
  },
  {
    en: "Inspect legs, walking, droppings and respiratory signs; seek vet advice for abnormalities.",
    bn: "পা, হাঁটা, বিষ্ঠা ও শ্বাসের লক্ষণ দেখুন; অস্বাভাবিক হলে পশুচিকিৎসকের পরামর্শ নিন।",
  },
  {
    en: "Check ammonia smell at bird level, ventilation and wet litter; correct source of moisture.",
    bn: "পাখির উচ্চতায় অ্যামোনিয়ার গন্ধ, বাতাস ও ভেজা লিটার দেখুন; আর্দ্রতার কারণ ঠিক করুন।",
  },
  {
    en: "Weigh sample; compare with breed/feed guide; review feed and vaccination records with vet.",
    bn: "নমুনা ওজন নিন; জাত ও খাদ্য নির্দেশিকার সঙ্গে তুলনা করুন; খাদ্য ও টিকার রেকর্ড দেখুন।",
  },
  {
    en: "Check water flow and daily consumption; clean drinkers and prevent leakage.",
    bn: "পানির প্রবাহ ও দৈনিক খরচ দেখুন; পানির পাত্র পরিষ্কার ও লিক বন্ধ করুন।",
  },
  {
    en: "Inspect flock uniformity, legs and litter; adjust space and equipment.",
    bn: "ঝাঁকের সমতা, পা ও লিটার দেখুন; জায়গা ও সরঞ্জাম ঠিক করুন।",
  },
  {
    en: "Check feed quality, storage, expiry and stock; do not use mouldy feed.",
    bn: "খাদ্যের মান, সংরক্ষণ, মেয়াদ ও মজুত দেখুন; ছত্রাকযুক্ত খাবার দেবেন না।",
  },
  {
    en: "Review health observations; contact veterinarian for suspected disease; avoid routine antibiotics.",
    bn: "স্বাস্থ্য পর্যবেক্ষণ দেখুন; রোগ সন্দেহে পশুচিকিৎসক ডাকুন; নিয়মিত অ্যান্টিবায়োটিক দেবেন না।",
  },
  {
    en: "Inspect litter across the shed; remove wet/caked patches and check drinker leaks.",
    bn: "পুরো শেডের লিটার দেখুন; ভেজা/জমাট অংশ সরান ও পানির লিক দেখুন।",
  },
  {
    en: "Weigh sample and calculate average; review mortality and feed conversion trend.",
    bn: "নমুনা ওজন নিয়ে গড় হিসাব করুন; মৃত্যু ও খাদ্য ব্যবহারের প্রবণতা দেখুন।",
  },
  {
    en: "Check heat stress, ventilation, water availability and bird distribution more frequently.",
    bn: "তাপজনিত চাপ, বাতাস, পানি ও পাখির অবস্থান বেশি করে পরীক্ষা করুন।",
  },
  {
    en: "Review total feed use, bird count and estimated cost per surviving bird.",
    bn: "মোট খাদ্য, পাখির সংখ্যা ও জীবিত পাখিপ্রতি আনুমানিক খরচ দেখুন।",
  },
  {
    en: "Weigh sample; compare growth; begin checking local buyers and live-bird prices.",
    bn: "নমুনা ওজন নিন; বৃদ্ধি তুলনা করুন; স্থানীয় ক্রেতা ও জীবন্ত মুরগির দাম খোঁজ শুরু করুন।",
  },
  {
    en: "Check floor space, feeder/drinker capacity and ventilation for larger birds.",
    bn: "বড় পাখির জন্য জায়গা, খাবার-পানির পাত্রের সক্ষমতা ও বাতাস দেখুন।",
  },
  {
    en: "Inspect litter, breast/feet condition and signs of lameness; correct wet areas.",
    bn: "লিটার, বুক-পায়ের অবস্থা ও খোঁড়ানোর লক্ষণ দেখুন; ভেজা জায়গা ঠিক করুন।",
  },
  {
    en: "Weigh sample and estimate market readiness; compare extra feed cost with likely sale return.",
    bn: "নমুনা ওজন নিয়ে বিক্রির প্রস্তুতি দেখুন; অতিরিক্ত খাদ্য খরচের সঙ্গে সম্ভাব্য বিক্রির টাকা তুলনা করুন।",
  },
  {
    en: "Contact buyers; ask current price, weighing method, transport and payment terms.",
    bn: "ক্রেতার সঙ্গে কথা বলুন; বর্তমান দাম, ওজনের পদ্ধতি, পরিবহন ও টাকা দেওয়ার শর্ত জানুন।",
  },
  {
    en: "Review all medicines and withdrawal periods; do not sell before label/vet withdrawal ends.",
    bn: "সব ওষুধ ও বিরতির সময় দেখুন; লেবেল/পশুচিকিৎসকের বিরতি শেষ হওয়ার আগে বিক্রি নয়।",
  },
  {
    en: "Review flock weight distribution and mortality; plan sale date based on weight and economics.",
    bn: "ওজনের পার্থক্য ও মৃত্যু দেখুন; ওজন ও হিসাব অনুযায়ী বিক্রির দিন ঠিক করুন।",
  },
  {
    en: "Recheck buyers, transport, crates, scales and records; avoid unnecessary feed withdrawal.",
    bn: "ক্রেতা, পরিবহন, খাঁচা, দাঁড়িপাল্লা ও রেকর্ড নিশ্চিত করুন; অকারণে দীর্ঘক্ষণ খাবার বন্ধ রাখবেন না।",
  },
  {
    en: "Weigh representative birds; calculate expected live kg and revenue; check withdrawal periods.",
    bn: "প্রতিনিধিত্বমূলক পাখির ওজন নিন; মোট জীবন্ত কেজি ও বিক্রির টাকা হিসাব করুন; ওষুধের বিরতি দেখুন।",
  },
  {
    en: "Confirm buyer and sale terms; prepare clean transport crates and gentle catching plan.",
    bn: "ক্রেতা ও বিক্রির শর্ত নিশ্চিত করুন; পরিষ্কার পরিবহন খাঁচা ও সাবধানে ধরার পরিকল্পনা করুন।",
  },
  {
    en: "Sell when target weight and market conditions are suitable; record count and actual live weight.",
    bn: "লক্ষ্য ওজন ও বাজার অনুকূলে হলে বিক্রি করুন; সংখ্যা ও প্রকৃত জীবন্ত ওজন লিখুন।",
  },
  {
    en: "Complete sale if ready; reconcile bird count, total kg, price and costs.",
    bn: "প্রস্তুত হলে বিক্রি শেষ করুন; পাখির সংখ্যা, মোট কেজি, দাম ও খরচ মিলিয়ে নিন।",
  },
  {
    en: "Complete sale records; remove remaining birds; record unsold/dead birds accurately.",
    bn: "বিক্রির হিসাব শেষ করুন; অবশিষ্ট পাখি সরান; অবিক্রীত/মৃত পাখির সঠিক হিসাব লিখুন।",
  },
  {
    en: "Remove litter and manure safely; clean feeders, drinkers and shed; wash and disinfect. Dry shed fully and close batch accounts.",
    bn: "লিটার ও বিষ্ঠা নিরাপদে সরান; পাত্র ও শেড পরিষ্কার, ধোয়া ও জীবাণুমুক্ত করুন। শেড শুকিয়ে ব্যাচের হিসাব বন্ধ করুন।",
  },
];

export const PREP_TASKS: BilingualText[] = [
  { en: "Remove old litter, dust and manure", bn: "পুরোনো লিটার, ধুলো ও বিষ্ঠা সরান" },
  { en: "Wash floor, walls, feeders and drinkers", bn: "মেঝে, দেয়াল, খাবার ও পানির পাত্র ধুয়ে নিন" },
  { en: "Disinfect with an approved poultry product at label dilution", bn: "অনুমোদিত পোল্ট্রি জীবাণুনাশক লেবেলের মাত্রায় ব্যবহার করুন" },
  { en: "Allow surfaces to dry; keep chicks away from fumes", bn: "শুকাতে দিন; গন্ধ/বাষ্প থাকা অবস্থায় বাচ্চা আনবেন না" },
  { en: "Spread clean, dry litter about 2–4 cm initially", bn: "প্রথমে প্রায় ২–৪ সেমি পরিষ্কার শুকনো লিটার দিন" },
  { en: "Set up a draft-free brooding zone", bn: "সরাসরি বাতাসমুক্ত ব্রুডিং এলাকা তৈরি করুন" },
  { en: "Test brooder and safe backup heat/power", bn: "ব্রুডার ও নিরাপদ বিকল্প তাপ/বিদ্যুৎ পরীক্ষা করুন" },
  { en: "Check thermometer at chick height", bn: "বাচ্চার উচ্চতায় থার্মোমিটার রাখুন" },
  { en: "Check water supply, drinkers and leaks", bn: "পানি, পানির পাত্র ও লিক পরীক্ষা করুন" },
  { en: "Place starter feed and feeders within easy reach", bn: "স্টার্টার খাবার ও পাত্র সহজ নাগালে রাখুন" },
  { en: "Secure openings against rodents, wild birds and predators", bn: "ইঁদুর, বন্য পাখি ও শিকারি প্রাণীর প্রবেশ বন্ধ করুন" },
  { en: "Prepare curtains without blocking fresh air", bn: "তাজা বাতাস বন্ধ না করে পর্দা প্রস্তুত করুন" },
  { en: "Prepare footbath and dedicated footwear", bn: "ফুটবাথ ও নির্দিষ্ট জুতা রাখুন" },
  { en: "Save hatchery contact and vaccination record", bn: "হ্যাচারির যোগাযোগ ও টিকার রেকর্ড রাখুন" },
  { en: "Prepare weighing scale and daily record sheet", bn: "ওজন মাপার যন্ত্র ও দৈনিক রেকর্ড প্রস্তুত করুন" },
];

export const EQUIPMENT_LIST: BilingualText[] = [
  { en: "Brooder / heater", bn: "ব্রুডার / হিটার" },
  { en: "Thermometer", bn: "থার্মোমিটার" },
  { en: "Feeders", bn: "খাবারের পাত্র" },
  { en: "Drinkers", bn: "পানির পাত্র" },
  { en: "Covered water storage", bn: "ঢাকনাযুক্ত পানির পাত্র" },
  { en: "Clean dry litter", bn: "পরিষ্কার শুকনো লিটার" },
  { en: "Brooding guard", bn: "ব্রুডিং গার্ড" },
  { en: "Curtains / netting", bn: "পর্দা / নেট" },
  { en: "Brushes and buckets", bn: "ব্রাশ ও বালতি" },
  { en: "Approved disinfectant", bn: "অনুমোদিত জীবাণুনাশক" },
  { en: "Weighing scale", bn: "ওজন মাপার যন্ত্র" },
  { en: "Measuring jug", bn: "মাপার জগ" },
  { en: "Footbath and dedicated footwear", bn: "ফুটবাথ ও নির্দিষ্ট জুতা" },
  { en: "Record book", bn: "রেকর্ড খাতা" },
];

export type BatchChecklistState = {
  tasks: Record<string, boolean>;
  prep: Record<number, boolean>;
  equipment: Record<number, boolean>;
};

const CHECKLIST_STORAGE_KEY = "shedline-checklists-v1";

function readAllChecklists(): Record<string, BatchChecklistState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function loadBatchChecklists(batchId: string): BatchChecklistState {
  const key = batchId || "default";
  const all = readAllChecklists();
  const existing = all[key];
  return {
    tasks: existing?.tasks ?? {},
    prep: existing?.prep ?? {},
    equipment: existing?.equipment ?? {},
  };
}

export function saveBatchChecklists(batchId: string, state: BatchChecklistState): void {
  if (typeof window === "undefined") return;
  const key = batchId || "default";
  const all = readAllChecklists();
  all[key] = state;
  window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(all));
}

export function addDaysToIso(startDateIso: string, offsetDays: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateIso)) return "";
  const d = new Date(`${startDateIso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function getFarmDayNumber(startDateIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateIso)) return null;
  const start = new Date(`${startDateIso}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((todayMidnight.getTime() - start.getTime()) / 86400000) + 1;
}
