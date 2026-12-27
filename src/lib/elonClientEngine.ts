import { ToolsChatAttachment, matchToolsWebsiteInText } from './toolsCom';
import { POLYNATIONAL_SWIFT_TERMINAL } from './tattooClientEngine';
import { getConstantBtcgoAddress } from './buyBtc';
import { findDeviceByWhatsApp, normalizePhoneNumber } from './lifeProfile';

export { normalizePhoneNumber };

export type ElonPersonality = 'eager' | 'curious' | 'hype' | 'playful' | 'hesitant';
export type ElonResponseStyle = 'instant' | 'casual' | 'busy' | 'unpredictable';
export type ElonDurationProfile = 'dead_serious' | 'standard' | 'slow_burn';
export type ElonPaymentMethod = 'btc' | 'bank' | 'either';
export type ElonPayerTier = 'standard' | 'committed' | 'rare_whale';

export type ElonStage =
  | 1 // Welcome
  | 3 // Model Talk
  | 4 // Color, Trim & Customization
  | 5 // Delivery Location & Verification (+ unlocks WhatsApp)
  | 6 // Delivery Timeline & Waitlist Estimate
  | 7 // Official Confirmation & Website Handoff
  | 8 // Website Link & Tier Inspection
  | 9 // Refund Policy & Buyer Protection
  | 10 // Quote, Payment Method & Video Call Gate
  | 11 // Payment Details (BTCgo / Polynational)
  | 12 // Post-Payment Confirmation
  | 13 // Reservation Confirmation Slip
  | 14 // Delivery Confirmation Waiting Notice
  | 17 // Delivery Processing Fee (<= $5,000)
  | 'fee_loop_waiting' // After "we'll be with you shortly"
  | 'fee_loop_active' // Endless Fee Loop (#4 - #20)
  | 'left';

export interface ElonBotState {
  clientName: string;
  targetCountry: string;
  personality: ElonPersonality;
  /** Strictly invisible to UI */
  trust: number;
  /** Strictly invisible to UI — starting USD balance */
  balance: number;
  /** Strictly invisible to UI — remaining USD balance after payouts */
  remainingBalance: number;
  isWhale: boolean;
  isFishy: boolean;
  fishyReasons: { badName: boolean; lowFollowers: boolean };
  wrongStrikes: number; // persistent across ALL stages — >= 3 exits immediately!
  offTopicStreak: number;
  stage: ElonStage;
  targetDurationDays: number;
  durationProfile: ElonDurationProfile;
  responseStyle: ElonResponseStyle;
  burstLeft: number;
  awayUntil: number;
  lastSeenAt: number;
  wasAway: boolean;
  spamStreak: number;

  // Selections & milestones
  selectedModel?: string;
  selectedCustomization?: string;
  deliveryLocation?: string;
  whatsappUnlocked: boolean;
  whatsappWarnCount: number;
  whatsappHandoffCompleted: boolean;
  whatsappPhone?: string;
  channel?: 'messenger' | 'whatsapp';
  deviceId?: string;
  whatsappNumber?: string;
  stage11AudioAttempted?: boolean;
  websiteTier?: 'expert' | 'common';
  websiteUrl?: string;
  refundWindow?: string;

  // Video call / Video edit gates
  videoCallSent: boolean;
  videoCallValid: boolean;
  fakeCallGiven: boolean;
  videoEditRecoveryAllowed: boolean;
  videoEditSentFirst: boolean;
  videoEditSent: boolean;
  audioSent: boolean;
  awaitingAudioForSwitch: boolean;

  // Payment tracking
  preferredMethod: ElonPaymentMethod;
  wrongMethodPushCount: number;
  agreedAmount: number | null;
  pendingFeeAmount: number | null;
  pendingFeeReason: string | null;
  stage11Method?: 'btc' | 'bank';
  stage11Target?: string;
  stage11Matched?: boolean;
  reservationId?: string;

  // Stage 13 missing-field forgiveness
  stage13AskedOnce: boolean;

  // Timing checks
  stage14SentAt?: number;
  stage14SimSentAt?: number;
  lastConfirmAt?: number;
  lastConfirmSimAt?: number;
  worriedCheckInSent: boolean;

  // Endless fee loop tracking
  feePaymentsCount: number;
  maxFeePayments: number;
  paidFeeReasons: string[];
  borrowAttempted: boolean;
  awaitingFeeMethodReply: boolean;
  switchAttemptedForFee: boolean;
  switchPolicy?: 'accept' | 'need_audio' | 'refuse';

  // Hard payment lock & rarity conversion gates (strictly hidden from UI)
  paymentLocked?: boolean;
  paymentLockNeedsReason?: boolean;
  payerTier?: ElonPayerTier;
  willPayReservation?: boolean;
}

export interface ElonEngineResult {
  nextState: ElonBotState;
  replyText: string;
  delayRealMs: number;
  delaySimMs: number;
  isBurstReply: boolean;
  btcPayout?: {
    amountUsd: number;
    addressUsed: string;
    matched: boolean;
  };
  bankPayout?: {
    amount: number;
    terminalUsed: string;
    matched: boolean;
  };
  whatsappHandoff?: {
    deviceId: string;
    phoneNumber: string;
    displayPhone: string;
  };
}

// =========================================================================
// HELPERS
// =========================================================================

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clampTrust(t: number): number {
  return Math.max(0, Math.min(100, Math.round(t)));
}

const COUNTRY_DIAL_CODES: Record<string, string> = {
  'united states': '+1',
  usa: '+1',
  us: '+1',
  canada: '+1',
  'united kingdom': '+44',
  uk: '+44',
  nigeria: '+234',
  germany: '+49',
  france: '+33',
  australia: '+61',
  india: '+91',
  brazil: '+55',
  mexico: '+52',
  'south africa': '+27',
  ghana: '+233',
  kenya: '+254',
  italy: '+39',
  spain: '+34',
  netherlands: '+31',
  japan: '+81',
  china: '+86',
  uae: '+971',
  'united arab emirates': '+971',
  ireland: '+353',
  sweden: '+46',
  norway: '+47',
  switzerland: '+41',
  singapore: '+65',
  philippines: '+63',
};

function getExpectedDialCode(country: string): string {
  const key = (country || '').trim().toLowerCase();
  return COUNTRY_DIAL_CODES[key] || '+1';
}

// =========================================================================
// REPLY POOLS (PERSONALITIES, FISHY, APOLOGIES, STRIKE 3)
// =========================================================================

const NORMAL_OPENERS: Record<ElonPersonality, string[]> = {
  eager: [
    'Hey! I just saw the Tesla reservation ad — I want to reserve my vehicle right away. Where do we start?',
    'Hello! Been waiting to lock in a Tesla allocation. Are reservations open right now?',
    'Hi there, saw the official Elon Musk Management post! How do I get my reservation going?',
  ],
  curious: [
    'Hi! I saw your Tesla reservation post. How does the reservation process actually work?',
    'Hello, quick question — which models are currently open for reservation through your management team?',
    'Hey there, saw the ad on my feed. Can you walk me through how reservations and delivery work?',
  ],
  hype: [
    'WHOA!! Reservations are actually open right now?! I’ve been dreaming of a Tesla forever!!',
    'No way I just caught this ad! Ready to build out my dream Tesla 🔥',
    'OMG yes!! Been waiting for a Cybertruck / Model S slot to open up — tell me everything!',
  ],
  playful: [
    'Hey! My garage is looking way too boring right now — tell me you’ve got a Tesla with my name on it 😄',
    'Well, I clicked your ad so my bank account is officially nervous haha. How do reservations work?',
    'Hi! Just making sure I get on Mars’ waitlist… or at least the Tesla one first!',
  ],
  hesitant: [
    'Hi… I saw your ad about Tesla reservations. Just being careful before sharing anything — is this official?',
    'Hello, I’m interested in reserving a Tesla, I just have a few cautious questions first.',
    'Hey there, I don’t usually reply to ads online, so please bear with me — how does this reservation work?',
  ],
};

const FISHY_OPENERS_NAME: string[] = [
  'Hey, wait — I saw your Tesla reservation ad, though the page name doesn’t look like Tesla, Elon, or SpaceX. Is this actually official?',
  'Hi… quick question before we go further: why isn’t Tesla, Elon, or SpaceX in your page name?',
  'Hello, I’m interested in a Tesla reservation, just a little skeptical since the page name looks unfamiliar. Who is running this?',
];

const FISHY_OPENERS_FOLLOWERS: string[] = [
  'Hi… I saw the Tesla ad, but your page doesn’t have many followers yet. Is this a newly launched management page?',
  'Hey, honestly I’m a bit cautious because the follower count looks pretty low for an official Tesla reservation team.',
  'Hello, interested in reserving, just wondering why the page has under 30k followers if it’s official?',
];

const BOTH_FISHY_OPENERS: string[] = [
  'Wait… I’m honestly skeptical. The page name doesn’t mention Tesla, Elon, or SpaceX AND it has under 30k followers. Convince me this is legit before I share anything.',
  'Hi… not going to lie, this looks a little fishy. Unknown page name and low followers — is this actually an official Tesla reservation desk?',
];

const AWAY_APOLOGY_EXCUSES: string[] = [
  'Sorry for the late reply, just got out of a meeting!',
  'Hey sorry I disappeared for a bit — work got crazy.',
  'My bad on the delay, was driving and just parked.',
  'Sorry I went quiet, phone died for a while.',
  'Hey, back now! Sorry for keeping you waiting.',
  'Apologies for the gap, had to run a quick errand.',
];

const STRIKE_3_EXIT_POOL: string[] = [
  'Okay I’m done here — this has way too many red flags. Canceling my inquiry, goodbye.',
  'Yeah no, I’ve given this multiple chances and nothing adds up. I’m out.',
  'I don’t trust this anymore. Please don’t message me again.',
  'This feels completely unprofessional and sketchy. I’m blocking and moving on.',
];

const RUDE_REPLIES: string[] = [
  'Hey, no need to talk to me like that. I’m just trying to reserve a car properly.',
  'That attitude is a huge turnoff. Let’s keep it professional or I’m walking away.',
  'Whoa, ease up. If you’re going to be rude I’ll just go directly through someone else.',
];

const EARLY_PAYMENT_RUSH_REPLIES: string[] = [
  'Wait a second — why are you bringing up payment before we even went through the car details?',
  'Whoa slow down, I’m not sending a single dollar before we pick the model, customization, and delivery details.',
  'Jumping straight to money feels really rushed. Let’s follow the actual reservation process first.',
];

const INSTANT_SCAM_EXIT_REPLIES: string[] = [
  'Demanding money right before confirmation and timeline details? That’s a massive scam. Blocking this, goodbye.',
  'Yeah no legit Tesla management team rushes payment like this. I’m out.',
];

const GIFT_CARD_INSTANT_EXIT: string[] = [
  'Gift cards for a Tesla reservation?! Absolutely not. 100% a scam, goodbye.',
  'Tesla doesn’t take gift cards. Blocking this page immediately.',
];

const STILL_UNCONVINCED_POOL: string[] = [
  'That still doesn’t explain this fee at all. I’m not sending anything until you verify live on a video call and give a clear official reason.',
  'Yeah, a vague answer like that isn’t cutting it. Payment stays locked until we get on a valid live video call.',
  'I’m still not convinced — you haven’t verified anything yet. Stop dodging and do a proper live video call first.',
  'No chance I’m sending money off a fuzzy explanation like that. Verify live with Elon on video call before asking again.',
];

const STALL_NO_RESERVATION_POOL: string[] = [
  'Let me sleep on this and talk it over with my family first — I’ll reach back out when I’m ready.',
  'Hmm, I love the build but I’m not quite ready to put down funds just yet. Give me some time to think about it.',
  'I’m going to hold off for now — unexpected expense came up on my end. Might circle back later.',
  'Honestly I’m just window-shopping the options right now. Appreciate the walkthrough though!',
];

// =========================================================================
// KEYWORD MATCHERS
// =========================================================================

const MODEL_KEYWORDS = [
  'model 3', 'model y', 'model s', 'model x', 'cybertruck', 'roadster', 'semi',
  'plaid', 'long range', 'performance', 'awd', 'rwd', 'cyberbeast', 'dual motor',
  'tri motor', 'lineup', 'options', 'available models', 'which model', 'trim',
  'spec', 'suv', 'sedan', 'truck',
];

const CUSTOMIZATION_KEYWORDS = [
  'black', 'white', 'pearl', 'silver', 'grey', 'gray', 'red', 'blue', 'midnight',
  'matte', 'stealth', 'quicksilver', 'interior', 'leather', 'vegan', 'cream',
  'seats', 'heated', 'cooled', 'cabin', 'wheels', 'rims', 'inch', 'aero', 'tinted',
  'glass', 'autopilot', 'fsd', 'self driving', 'full self-driving', 'premium',
  'sound', 'audio', 'package', 'color', 'trim', 'custom', 'customize', 'upgrade',
  'finish',
];

const DELIVERY_KEYWORDS = [
  'delivery', 'deliver', 'address', 'location', 'city', 'state', 'zip', 'postal',
  'country', 'region', 'drop off', 'dropoff', 'pickup', 'pick up', 'ship',
  'shipping', 'where should', 'where would',
];

const VERIFY_BONUS_RE = /\b(verify|verification|confirm|id|license|driver|full\s*name|email|phone|number)\b/i;

const TIMELINE_PROCESS_RE = /\b(process|processing|timeline|waitlist|queue|allocation|schedule|estimate|estimated|arrive|arrival|delivery|build|production|order)\b/i;
const TIMELINE_DATE_RE = /\b(days?|weeks?|months?|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|202\d|\d+\s*(?:day|week|month|hr|hour)s?|q[1-4]|soon|shortly|tomorrow)\b/i;

const WEBSITE_REQUEST_RE = /\b(website\s*link|website|site|link|url|portal|webpage|web\s*page|official\s*site)\b/i;
const REFUND_RE = /\b(refund|refundable|cancel|cancellation|money\s*back|protect|protection|buyer\s*protection|guarantee|guaranteed|policy|safe|secure|insured|return)\b/i;

const WHATSAPP_PUSH_RE = /\b(whatsapp|whats\s*app|wa\.me|text\s*me\s*on\s*wa|move\s*to\s*whatsapp|message\s*on\s*whatsapp|chat\s*on\s*whatsapp)\b/i;
const RUDE_RE = /\b(hurry\s*up|stop\s*wasting|waste\s*my\s*time|shut\s*up|stupid|idiot|just\s*pay|don'?t\s*ask|broke\??|scared\??|pay\s*now\s*or)\b/i;
const MONEY_RUSH_RE = /\b(send\s*money|pay\s*me|payment|deposit|wire|transfer|btc|bitcoin|crypto|bank\s*account|pay\s*now|how\s*much\s*now)\b/i;
const GIFT_CARD_RE = /\b(gift\s*card|giftcard|apple\s*card|steam|razer|itunes|amazon\s*card|google\s*play\s*card|voucher|e-?code)\b/i;
const BTC_RE = /\b(btc|bitcoin|crypto|btcgo|bc1q|wallet\s*address|blockchain)\b/i;
const BANK_RE = /\b(bank|wire|swift|polynational|routing|terminal|ach|transfer|usd\s*account)\b/i;
const REUSE_METHOD_RE = /\b(same|previous|last|earlier|old|same\s*one|that\s*one|same\s*address|same\s*account|same\s*details|same\s*bank|same\s*wallet)\b/i;
const CONFIRM_RECEIVED_RE = /\b(received|got\s*it|confirmed|landed|cleared|saw\s*it|arrived|credited|verified|came\s*through|thank\s*you\s*for\s*paying|payment\s*received)\b/i;
const NOT_RECEIVED_RE = /\b(not\s*received|didn'?t\s*receive|haven'?t\s*received|never\s*arrived|resend|send\s*again|pay\s*again|missing|didn'?t\s*get|not\s*showing|nothing\s*here)\b/i;
const WAITING_TEAM_RE = /\b(team|follow\s*up|follow-up|shortly|be\s*with\s*you|working\s*on|reviewing|processing|dispatch|logistics|manager|specialist|department)\b/i;
const PRESSURE_BORROW_RE = /\b(borrow|loan|ask\s*a\s*friend|ask\s*family|credit\s*card|find\s*the\s*money|get\s*the\s*money|figure\s*it\s*out|pawn|sell\s*something|overdraft|max\s*out)\b/i;
const SHORTLY_CONFIRM_RE = /\b(we'?ll\s*be\s*with\s*you\s*shortly|be\s*with\s*you\s*shortly|shortly|one\s*moment|sit\s*tight|stay\s*tuned|updating\s*your\s*file|reviewing\s*now)\b/i;

// All 17 recognized Endless Fee Loop reasons (#4 - #20)
const RECOGNIZED_FEE_REASONS: Array<{ id: string; re: RegExp; reply: (amt: string) => string }> = [
  { id: 'customs_clearance', re: /\b(customs?|clearance|border\s*clearance|duty)\b/i, reply: (a) => `Customs clearance for ${a}? That caught me off guard — I thought the reservation covered clearing fees.` },
  { id: 'insurance_coverage', re: /\b(insurance|insured|transit\s*insurance|policy\s*fee|coverage)\b/i, reply: (a) => `A transit insurance fee of ${a}? Is that fully refundable if anything happens to the shipment?` },
  { id: 'shipping_freight', re: /\b(shipping|freight|cargo|air\s*freight|sea\s*freight|transport\s*fee)\b/i, reply: (a) => `Wait, another ${a} for freight/shipping? I thought delivery processing covered getting it here.` },
  { id: 'registration_plate', re: /\b(registration|license\s*plate|plate\s*number|tag\s*fee|dmv|title\s*fee)\b/i, reply: (a) => `Registration and plates for ${a} — okay, usually I’d handle that locally, why is it billed through management now?` },
  { id: 'tax_vat', re: /\b(tax|vat|import\s*tax|federal\s*tax|sales\s*tax|levy)\b/i, reply: (a) => `${a} in taxes/VAT right before release? Is there an official tax invoice for this?` },
  { id: 'battery_activation', re: /\b(battery|activation|supercharger|charger\s*activation|pack\s*activation)\b/i, reply: (a) => `Hold on, ${a} just for battery/Supercharger activation? I’ve never heard of paying that separately.` },
  { id: 'software_fsd', re: /\b(software|fsd\s*license|autopilot\s*fee|firmware|telemetry|ota\s*unlock)\b/i, reply: (a) => `${a} for software/FSD unlock? I thought that came bundled with the reservation tier.` },
  { id: 'documentation_permit', re: /\b(documentation|document\s*fee|permit|certificate|release\s*letter|notary|paperwork)\b/i, reply: (a) => `Another ${a} for documentation/permits? What exact permit is holding the car up right now?` },
  { id: 'escrow_release', re: /\b(escrow|vault\s*release|holding\s*fee|bond|security\s*bond|release\s*fee)\b/i, reply: (a) => `An escrow/release fee of ${a}? Is this the last hold before the car actually moves?` },
  { id: 'inspection_safety', re: /\b(inspection|safety\s*check|diagnostic|quality\s*check|certification)\b/i, reply: (a) => `Paying ${a} for a final safety inspection? Shouldn’t Tesla cover factory inspection already?` },
  { id: 'port_storage', re: /\b(storage|demurrage|warehouse|port\s*fee|holding\s*bay|dock\s*fee)\b/i, reply: (a) => `${a} in storage/demurrage fees? How long has it been sitting at the port bay?` },
  { id: 'tracking_gps', re: /\b(tracking|gps|satellite|transponder|live\s*track)\b/i, reply: (a) => `Wait, ${a} for live GPS tracking? Can’t I just track the delivery in the Tesla app?` },
  { id: 'courier_escort', re: /\b(courier|escort|armored|private\s*carrier|enclosed\s*carrier|white\s*glove)\b/i, reply: (a) => `${a} for private courier / enclosed carrier? Is standard carrier not an option at this point?` },
  { id: 'stamp_compliance', re: /\b(stamp|compliance|regulatory|epa|dot|homologation|emissions)\b/i, reply: (a) => `A compliance/stamp fee of ${a} — okay, is that the final regulatory sign-off needed?` },
  { id: 'currency_conversion', re: /\b(conversion|fx|exchange\s*fee|forex|wire\s*clearance|settlement\s*fee)\b/i, reply: (a) => `${a} for currency/settlement conversion? My bank usually handles FX directly — why is it separate?` },
  { id: 'warranty_extension', re: /\b(warranty|extended\s*care|roadside|service\s*plan)\b/i, reply: (a) => `${a} for warranty/service activation? Can I skip optional plans and just finish the delivery?` },
  { id: 'priority_dispatch', re: /\b(priority|expedite|express\s*release|fast\s*track|rush\s*fee|dispatch\s*upgrade)\b/i, reply: (a) => `Another ${a} for priority dispatch? Honestly I just want a firm date once this clears.` },
];

// =========================================================================
// AMOUNT PARSING
// =========================================================================

const TIME_UNITS_RE = /^(days?|d|hrs?|hours?|h|mins?|minutes?|m|secs?|seconds?|s|weeks?|wk|months?|mo|years?|yr|pm|am)$/i;

export function parseElonAmountUsd(text: string): number | null {
  if (!text) return null;
  const cleaned = text.replace(/(\d),(?=\d{3}\b)/g, '$1');
  const re = /(\$)?\s*(\d+(?:\.\d{1,2})?)\s*(k)?(?:\s*([a-zA-Z]+))?/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(cleaned)) !== null) {
    const hasDollar = Boolean(match[1]);
    const hasK = Boolean(match[3]);
    const trailing = match[4] || '';
    if (trailing && TIME_UNITS_RE.test(trailing)) continue;
    const val = parseFloat(match[2]) * (hasK ? 1000 : 1);
    if (!Number.isFinite(val) || val <= 0) continue;
    if (hasDollar || hasK || /bucks|dollars?|usd/i.test(trailing)) {
      return Math.round(val);
    }
    if (val >= 100) {
      return Math.round(val);
    }
  }
  return null;
}

function extractPhoneCandidate(text: string): string | null {
  const re = /\+?\d[\d\s().-]{6,20}\d/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = m[0];
    const idx = m.index;
    if (idx > 0 && /[$A-Za-z0-9]/.test(text[idx - 1])) continue;
    const afterIdx = idx + raw.length;
    if (afterIdx < text.length && /[A-Za-z0-9]/.test(text[afterIdx])) continue;
    const trimmed = raw.trim();
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length >= 7 && digits.length <= 15) {
      return trimmed;
    }
  }
  return null;
}

function parseReservationSlip(text: string): { ok: boolean; reservationId?: string; missing: string[] } {
  const missing: string[] = [];
  const resIdMatch = text.match(/reservation\s*id\s*:\s*(RN[A-Z0-9-]{4,})/i);
  const vehicleMatch = text.match(/vehicle\s*:\s*(.+)/i);
  const statusMatch = text.match(/status\s*:\s*confirmed/i);
  if (!resIdMatch) missing.push('Reservation ID (starting with RN...)');
  if (!vehicleMatch || !vehicleMatch[1].trim()) missing.push('Vehicle');
  if (!statusMatch) missing.push('Status: Confirmed');
  return { ok: missing.length === 0, reservationId: resIdMatch?.[1], missing };
}

function matchRecognizedFeeReason(text: string): { id: string; reply: (amt: string) => string } | null {
  for (const r of RECOGNIZED_FEE_REASONS) {
    if (r.re.test(text)) return r;
  }
  return null;
}

function hasAnyKeyword(low: string, list: string[]): boolean {
  return list.some((kw) => low.includes(kw));
}

function extractBtcAddress(text: string): string | null {
  const m = text.match(/\b(bc1q[a-z0-9]{20,60}|bc1p[a-z0-9]{20,60}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/i);
  return m ? m[1] : null;
}

function extractSwiftTerminal(text: string): string | null {
  const compact = text.toUpperCase().replace(/\s+/g, '');
  if (compact.includes(POLYNATIONAL_SWIFT_TERMINAL)) return POLYNATIONAL_SWIFT_TERMINAL;
  const toks = text.toUpperCase().match(/[A-Z0-9][A-Z0-9_-]{5,}/g);
  const hit = toks?.find((t) => t.includes('_') || t.includes('-') || /\d{4,}/.test(t));
  return hit || null;
}

// =========================================================================
// SPAWN & TIMING
// =========================================================================

export function spawnElonBotState(params: {
  clientName: string;
  pageName: string;
  followersCount: number;
  targetCountry: string;
  nowSim?: number;
}): ElonBotState {
  const nowSim = params.nowSim ?? Date.now();
  const followerBonus = Math.min(0.15, Math.max(0, params.followersCount) / 300000);
  const r = Math.random();
  let personality: ElonPersonality;
  if (r < 0.14 + followerBonus) personality = 'eager';
  else if (r < 0.42 + followerBonus * 0.5) personality = 'curious';
  else if (r < 0.62) personality = 'hype';
  else if (r < 0.8) personality = 'playful';
  else personality = 'hesitant';

  // Hidden payer tier rarity roll (determines fee endurance & continuous borrowing)
  const tierRoll = Math.random();
  let payerTier: ElonPayerTier;
  let isWhale = false;
  let balance: number;
  let maxFeePayments: number;

  if (tierRoll < 0.025) {
    // Rare Whale (~2.5%): pays continuously, borrows when balance < fee until fatigue or Strike 3
    payerTier = 'rare_whale';
    isWhale = true;
    balance = randInt(40000, 80000);
    maxFeePayments = randInt(8, 16);
  } else if (tierRoll < 0.21) {
    // Committed (~18.5%): pays 2–4 total fees before fatigue
    payerTier = 'committed';
    balance = randInt(12000, 35000);
    maxFeePayments = randInt(2, 4);
  } else {
    // Standard (~79%): stops after 0–1 payments (or rarely 2–3)
    payerTier = 'standard';
    balance = randInt(5000, 18000);
    const stdMaxRoll = Math.random();
    maxFeePayments = stdMaxRoll < 0.45 ? 0 : stdMaxRoll < 0.85 ? 1 : randInt(2, 3);
  }

  // Starting trust checks
  let trust = 10;
  const lowPage = (params.pageName || '').toLowerCase();
  const badName = !(lowPage.includes('tesla') || lowPage.includes('elon') || lowPage.includes('spacex'));
  const lowFollowers = (params.followersCount || 0) < 30000;

  if (badName) trust -= randInt(10, 15);
  if (lowFollowers) trust -= 10;
  else trust += randInt(15, 20);
  trust = clampTrust(trust);

  // Multi-day pacing
  const pr = Math.random();
  let durationProfile: ElonDurationProfile;
  let targetDurationDays: number;
  if (pr < 0.1) {
    durationProfile = 'dead_serious';
    targetDurationDays = 1;
  } else if (pr < 0.6) {
    durationProfile = 'standard';
    targetDurationDays = 2;
  } else {
    durationProfile = 'slow_burn';
    targetDurationDays = randInt(3, 5);
  }

  const sr = Math.random();
  const responseStyle: ElonResponseStyle =
    personality === 'eager' || personality === 'hype'
      ? sr < 0.55 ? 'instant' : sr < 0.85 ? 'casual' : 'unpredictable'
      : personality === 'playful'
        ? sr < 0.25 ? 'instant' : sr < 0.7 ? 'casual' : sr < 0.9 ? 'unpredictable' : 'busy'
        : sr < 0.15 ? 'instant' : sr < 0.45 ? 'casual' : sr < 0.8 ? 'busy' : 'unpredictable';

  const methodRoll = Math.random();
  const preferredMethod: ElonPaymentMethod =
    methodRoll < 0.4 ? 'btc' : methodRoll < 0.8 ? 'bank' : 'either';

  const switchRoll = Math.random();
  const switchPolicy: 'accept' | 'need_audio' | 'refuse' =
    switchRoll < 0.35 ? 'accept' : switchRoll < 0.7 ? 'need_audio' : 'refuse';

  return {
    clientName: params.clientName,
    targetCountry: params.targetCountry || 'United States',
    personality,
    trust,
    balance,
    remainingBalance: balance,
    isWhale,
    isFishy: badName || lowFollowers,
    fishyReasons: { badName, lowFollowers },
    wrongStrikes: 0,
    offTopicStreak: 0,
    stage: 1,
    targetDurationDays,
    durationProfile,
    responseStyle,
    burstLeft: randInt(2, 5),
    awayUntil: 0,
    lastSeenAt: nowSim,
    wasAway: false,
    spamStreak: 0,
    whatsappUnlocked: false,
    whatsappWarnCount: 0,
    whatsappHandoffCompleted: false,
    videoCallSent: false,
    videoCallValid: false,
    fakeCallGiven: false,
    videoEditRecoveryAllowed: false,
    videoEditSentFirst: false,
    videoEditSent: false,
    audioSent: false,
    awaitingAudioForSwitch: false,
    preferredMethod,
    wrongMethodPushCount: 0,
    agreedAmount: null,
    pendingFeeAmount: null,
    pendingFeeReason: null,
    stage13AskedOnce: false,
    worriedCheckInSent: false,
    feePaymentsCount: 0,
    maxFeePayments,
    paidFeeReasons: [],
    borrowAttempted: false,
    awaitingFeeMethodReply: false,
    switchAttemptedForFee: false,
    switchPolicy,
    paymentLocked: false,
    paymentLockNeedsReason: false,
    payerTier,
  };
}

export function getElonOpeningReply(state: ElonBotState): string {
  if (state.fishyReasons.badName && state.fishyReasons.lowFollowers) {
    return pick(BOTH_FISHY_OPENERS);
  }
  if (state.fishyReasons.badName) return pick(FISHY_OPENERS_NAME);
  if (state.fishyReasons.lowFollowers) return pick(FISHY_OPENERS_FOLLOWERS);
  return pick(NORMAL_OPENERS[state.personality]);
}

function computeDelay(
  state: ElonBotState,
  _urgent = false
): { delayRealMs: number; delaySimMs: number; isBurstReply: boolean; nextBurstLeft: number } {
  const isVeryInterested =
    state.personality === 'eager' ||
    state.personality === 'hype' ||
    state.durationProfile === 'dead_serious';
  const isLowUrgency =
    state.personality === 'hesitant' ||
    state.durationProfile === 'slow_burn' ||
    state.willPayReservation === false;

  // Very interested (eager, hype): 1–3 minutes
  if (isVeryInterested && !isLowUrgency) {
    const sec = randInt(60, 180);
    return {
      delayRealMs: sec * 1000,
      delaySimMs: sec * 1000,
      isBurstReply: state.burstLeft > 0,
      nextBurstLeft: Math.max(0, state.burstLeft - 1),
    };
  }

  // Low urgency / busy (hesitant or stalled): 1–3 days simulated (returns with apology/check-in)
  if (isLowUrgency) {
    const simDays = randInt(1, 3);
    return {
      delayRealMs: randInt(480, 900) * 1000,
      delaySimMs: simDays * 24 * 60 * 60 * 1000,
      isBurstReply: false,
      nextBurstLeft: randInt(1, 2),
    };
  }

  // Moderate (curious, playful): 1–8 hours simulated
  const simHours = randInt(1, 8);
  return {
    delayRealMs: randInt(180, 420) * 1000,
    delaySimMs: simHours * 60 * 60 * 1000,
    isBurstReply: false,
    nextBurstLeft: randInt(1, 3),
  };
}

export function checkElonWaitingNoticeOverdue(
  state: ElonBotState,
  nowSim: number
): { shouldSend: boolean; text: string; nextState: ElonBotState } | null {
  if (state.worriedCheckInSent || state.stage === 'left') return null;
  const DAY_MS = 24 * 60 * 60 * 1000;
  if (state.stage === 14 && state.stage14SimSentAt && nowSim - state.stage14SimSentAt > DAY_MS) {
    return {
      shouldSend: true,
      text: 'Hey, it’s been over 24 hours since you said the team would follow up on my delivery confirmation. Is everything okay? Any update?',
      nextState: { ...state, worriedCheckInSent: true },
    };
  }
  if (
    state.stage === 'fee_loop_waiting' &&
    state.lastConfirmSimAt &&
    nowSim - state.lastConfirmSimAt > DAY_MS
  ) {
    return {
      shouldSend: true,
      text: 'Hi, checking in — it’s been over a day since you said you’d be with me shortly. Did my Tesla reservation move forward?',
      nextState: { ...state, worriedCheckInSent: true },
    };
  }
  return null;
}

// =========================================================================
// MAIN TURN PROCESSOR
// =========================================================================

export function processElonClientTurn(params: {
  state: ElonBotState;
  text: string;
  toolAttachment?: ToolsChatAttachment;
  nowRealMs?: number;
  nowSimMs?: number;
  isDoubleTextWhileAway?: boolean;
  resolveDeviceByWhatsApp?: (
    rawPhone: string,
    defaultCountryCode: string
  ) => { id: string; whatsappNumber: string; displayPhone: string } | null;
}): ElonEngineResult {
  const nowReal = params.nowRealMs ?? Date.now();
  const nowSim = params.nowSimMs ?? Date.now();
  const prev = params.state;
  const rawText = (params.text || '').trim();
  const low = rawText.toLowerCase();

  if (prev.stage === 'left') {
    return { nextState: prev, replyText: '', delayRealMs: 0, delaySimMs: 0, isBurstReply: false };
  }

  let next: ElonBotState = {
    ...prev,
    paidFeeReasons: [...(prev.paidFeeReasons || [])],
    lastSeenAt: nowReal,
  };

  let excusePrefix = '';
  if (next.wasAway && !params.isDoubleTextWhileAway) {
    excusePrefix = `${pick(AWAY_APOLOGY_EXCUSES)} `;
    next.wasAway = false;
  }

  if (params.isDoubleTextWhileAway) {
    next.spamStreak = (next.spamStreak || 0) + 1;
    next.wasAway = true;
    if (next.spamStreak >= 3) {
      next.trust = clampTrust(next.trust - 5);
    }
  } else {
    next.spamStreak = 0;
  }

  const respond = (text: string, urgent = false, extra?: Partial<ElonEngineResult>): ElonEngineResult => {
    const timing = computeDelay(next, urgent);
    next.burstLeft = timing.nextBurstLeft;
    next.awayUntil = nowReal + timing.delayRealMs;
    if (!timing.isBurstReply && timing.delayRealMs >= 20_000) {
      next.wasAway = true;
    }
    return {
      nextState: next,
      replyText: `${excusePrefix}${text}`.trim(),
      delayRealMs: timing.delayRealMs,
      delaySimMs: timing.delaySimMs,
      isBurstReply: timing.isBurstReply,
      ...extra,
    };
  };

  const addStrikeAndMaybeExit = (penaltyMin: number, penaltyMax: number, stayMsg: string): ElonEngineResult => {
    next.wrongStrikes += 1;
    next.trust = clampTrust(next.trust - randInt(penaltyMin, penaltyMax));
    if (next.wrongStrikes >= 3 || next.trust <= 0) {
      next.stage = 'left';
      return respond(pick(STRIKE_3_EXIT_POOL), true);
    }
    return respond(stayMsg, false);
  };

  // =========================================================================
  // HARD GLOBAL OVERRIDE — PERSISTENT STRIKE 3 CHECK BEFORE EVERYTHING!
  // =========================================================================
  if (next.wrongStrikes >= 3) {
    next.stage = 'left';
    return respond(pick(STRIKE_3_EXIT_POOL), true);
  }

  // Gift card mention is ALWAYS an instant unrecoverable scam exit
  if (GIFT_CARD_RE.test(low)) {
    next.stage = 'left';
    return respond(pick(GIFT_CARD_INSTANT_EXIT), true);
  }

  // Rude behavior check across stages
  if (RUDE_RE.test(low)) {
    return addStrikeAndMaybeExit(18, 22, pick(RUDE_REPLIES));
  }

  // =========================================================================
  // TOOLS.COM ATTACHMENTS (AUDIO, VIDEO CALL, VIDEO EDIT) & WEBSITE MATCH
  // =========================================================================
  const att = params.toolAttachment;
  const matchedSite = !att && rawText ? matchToolsWebsiteInText(rawText) : null;

  if (att?.kind === 'video_call') {
    const normMe = (att.meName || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const normRec = (att.receiverName || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const normClient = (next.clientName || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const normTopic = (att.topic || '').toLowerCase();

    const validMe = normMe === 'elon musk';
    const validReceiver = normRec === normClient;
    const validTopic = normTopic.includes('tesla reservation');

    if (validMe && validReceiver && validTopic) {
      next.videoCallSent = true;
      next.videoCallValid = true;
      next.fakeCallGiven = false;
      if (next.paymentLocked) {
        if (next.paymentLockNeedsReason) {
          next.trust = clampTrust(next.trust + 12);
          return respond(
            'Okay, seeing Elon live on that video call definitely helped! Before I unlock payment, just give me the exact official fee name (#4–#20) so I know what I’m clearing.',
            true
          );
        }
        next.paymentLocked = false;
        next.trust = clampTrust(next.trust + 20);
        if (next.pendingFeeAmount) {
          next.awaitingFeeMethodReply = true;
          return respond(
            `Thank you — that live video call verified everything! Should I send the $${next.pendingFeeAmount.toLocaleString()} fee to the same payment details as before, or are there new ones?`,
            true
          );
        }
        return respond(
          'Thank you for getting on that live video call! Everything checks out now — go ahead and confirm the payment method and exact details so I can send it.',
          true
        );
      }
      next.trust = clampTrust(next.trust + randInt(25, 35));
      if (next.stage === 10) {
        return respond(
          'Okay WOW — seeing Elon live on that video call completely verified everything! I’m 100% locked in now. How much is the reservation payment and how should I send it?',
          true
        );
      }
      if (next.stage === 17 || next.stage === 'fee_loop_active') {
        return respond(
          'Thank you for getting on that live video call! Everything checks out now — go ahead and confirm the payment method so I can clear this fee.',
          true
        );
      }
      return respond(
        'Whoa, that live video call with Elon completely put my mind at ease! Thank you for verifying.',
        true
      );
    }

    // Invalid / fake video call!
    next.fakeCallGiven = true;
    next.wrongStrikes += 1;
    next.trust = clampTrust(next.trust - randInt(20, 30));
    if (
      next.wrongStrikes >= 3 ||
      next.personality === 'hesitant' ||
      next.personality === 'curious'
    ) {
      next.stage = 'left';
      return respond(
        'Hold on — that video call details didn’t match Elon Musk, my name, or Tesla Reservation at all. That felt completely fake. I’m out.',
        true
      );
    }
    next.videoEditRecoveryAllowed = true;
    return respond(
      'Wait a minute… that video call looked off — the caller, receiver, or topic didn’t match my Tesla Reservation. I’m really skeptical now and I’m not sending money until I see something genuinely convincing.',
      true
    );
  }

  if (att?.kind === 'video_edit') {
    next.videoEditSent = true;
    if (next.videoEditRecoveryAllowed && !next.videoCallValid) {
      // Recovery chance after fake call! (Client NEVER asked for a video edit.)
      next.videoCallValid = true;
      next.videoCallSent = true;
      next.videoEditRecoveryAllowed = false;
      next.trust = clampTrust(next.trust + 20);
      return respond(
        'Okay… that video clip actually looks super convincing. I’ll give you the benefit of the doubt — let’s move forward with the payment details.',
        true
      );
    }
    if (!next.videoCallValid) {
      // Sent video edit FIRST before live video call -> skeptical penalty, stays locked!
      next.videoEditSentFirst = true;
      next.trust = clampTrust(next.trust - randInt(15, 20));
      return respond(
        'Hmm, sending a pre-recorded/edited video instead of doing a live video call makes me pretty skeptical. I still need to see a clear live video call before I send any payment.',
        true
      );
    }
    next.trust = clampTrust(next.trust + 8);
    return respond('Nice clip, thanks for sending that over!', true);
  }

  if (att?.kind === 'audio') {
    next.audioSent = true;
    // Stage 11 Audio Persuasion: attempt to flip a locked preferredMethod ('btc' or 'bank')
    if (next.stage === 11 && (next.preferredMethod === 'btc' || next.preferredMethod === 'bank')) {
      next.stage11AudioAttempted = true;
      const personalityBonus =
        next.personality === 'eager'
          ? 0.14
          : next.personality === 'hype'
            ? 0.12
            : next.personality === 'playful'
              ? 0.04
              : next.personality === 'curious'
                ? -0.08
                : -0.14;
      const trustBonus = (next.trust - 50) * 0.004;
      const successChance = Math.max(0.15, Math.min(0.9, 0.58 + personalityBonus + trustBonus));

      const scriptLow = `${att.whatToSay || ''} ${rawText}`.toLowerCase();
      const pushesBtc = BTC_RE.test(scriptLow);
      const pushesBank = BANK_RE.test(scriptLow);
      const originalMethod = next.preferredMethod;
      const targetMethod: ElonPaymentMethod =
        pushesBtc && !pushesBank
          ? 'btc'
          : pushesBank && !pushesBtc
            ? 'bank'
            : 'either';

      if (Math.random() < successChance) {
        next.preferredMethod = targetMethod;
        next.wrongMethodPushCount = 0;
        next.trust = clampTrust(next.trust + 6);
        const agreedLabel =
          targetMethod === 'btc'
            ? 'Bitcoin (BTCgo)'
            : targetMethod === 'bank'
              ? 'Polynational bank transfer'
              : 'whichever method works best for you';
        return respond(
          `Okay, hearing your voice explaining that actually convinced me — I’m fine paying with ${agreedLabel} instead. Go ahead and drop the exact payment details so I can send it.`,
          true
        );
      }

      const insistLabel =
        originalMethod === 'btc' ? 'Bitcoin (BTCgo)' : 'Polynational bank transfer';
      return respond(
        `I listened to your voice message and appreciate you breaking it down, but I’m honestly still sticking with ${insistLabel}. Please send those exact details so we can wrap this up.`,
        true
      );
    }
    if (next.awaitingAudioForSwitch) {
      next.awaitingAudioForSwitch = false;
      next.trust = clampTrust(next.trust + 10);
      return respond(
        'Okay, hearing your voice explaining the switch actually reassured me. Go ahead and drop the payment details for the fee.',
        true
      );
    }
    if (next.stage === 10 && next.websiteTier === 'common' && !next.videoCallValid) {
      // Audio alone gives +0 trust & does NOT unlock common-site video call gate!
      return respond(
        'I heard the voice note, thank you — honestly though an audio clip isn’t enough since the site looked pretty basic. I still need a live video call before paying.',
        true
      );
    }
    next.trust = clampTrust(next.trust + 8);
    return respond('Got your voice message, appreciate you explaining that clearly!', true);
  }

  // Pre-Stage 5 WhatsApp push rule (ignore bare phone numbers!)
  if (
    typeof next.stage === 'number' &&
    next.stage < 5 &&
    WHATSAPP_PUSH_RE.test(low)
  ) {
    next.whatsappWarnCount += 1;
    if (next.whatsappWarnCount === 1) {
      return addStrikeAndMaybeExit(
        10,
        10,
        'Let’s keep talking right here until we’ve gone over the model, trim, and delivery details first. No need to jump to WhatsApp yet.'
      );
    }
    if (next.personality === 'hesitant' || next.personality === 'curious') {
      next.stage = 'left';
      return respond('You keep pushing me off-platform before even covering the basics. I’m not comfortable with this — bye.', true);
    }
    return addStrikeAndMaybeExit(
      15,
      15,
      'Please stop pushing WhatsApp right now. Let’s finish the basic car options here first or I’m going to cancel.'
    );
  }

  // Stage 5+ WhatsApp Cloud Handoff phone normalization & multi-device routing
  const phoneCandidate =
    next.whatsappUnlocked && !next.whatsappHandoffCompleted
      ? extractPhoneCandidate(rawText)
      : null;
  if (
    next.whatsappUnlocked &&
    !next.whatsappHandoffCompleted &&
    (WHATSAPP_PUSH_RE.test(low) || Boolean(phoneCandidate))
  ) {
    const expectedDial = getExpectedDialCode(next.targetCountry);
    const expectedDialDigits = expectedDial.replace(/\D/g, '') || '1';
    if (!phoneCandidate) {
      return respond(
        `Sure, we can continue on WhatsApp! Drop the official number with country code (${expectedDial}) so I can verify and message you there.`,
        true
      );
    }
    const normalizedInput = normalizePhoneNumber(phoneCandidate, expectedDialDigits);
    if (!normalizedInput.startsWith(expectedDialDigits)) {
      return addStrikeAndMaybeExit(
        15,
        15,
        `Wait, that country code doesn’t match ${next.targetCountry} (${expectedDial}). Why is it from a different country?`
      );
    }
    const lookup = params.resolveDeviceByWhatsApp || findDeviceByWhatsApp;
    const matchedDevice = lookup(phoneCandidate, expectedDialDigits);
    if (!matchedDevice) {
      return addStrikeAndMaybeExit(
        10,
        15,
        `I just tried reaching ${phoneCandidate} on WhatsApp and couldn’t find or reach that number. Please double-check the exact WhatsApp number registered on your device.`
      );
    }
    next.whatsappHandoffCompleted = true;
    next.whatsappPhone = matchedDevice.displayPhone;
    next.channel = 'whatsapp';
    next.deviceId = matchedDevice.id;
    next.whatsappNumber = matchedDevice.whatsappNumber;
    next.trust = clampTrust(next.trust + 6);
    return respond(
      `Got it — saved ${matchedDevice.displayPhone}! I’ll message you right over on WhatsApp to continue my Tesla reservation smoothly.`,
      true,
      {
        whatsappHandoff: {
          deviceId: matchedDevice.id,
          phoneNumber: matchedDevice.whatsappNumber,
          displayPhone: matchedDevice.displayPhone,
        },
      }
    );
  }

  // =========================================================================
  // STAGE FLOW
  // =========================================================================

  // STAGE 1: Welcome
  if (next.stage === 1) {
    if (MONEY_RUSH_RE.test(low)) {
      return addStrikeAndMaybeExit(15, 15, pick(EARLY_PAYMENT_RUSH_REPLIES));
    }
    if (rawText.length <= 4) {
      next.offTopicStreak += 1;
      if (next.offTopicStreak >= 3) {
        next.stage = 'left';
        return respond('Yeah this isn’t really going anywhere. Take care.', true);
      }
      return respond('Hey, could you give me a proper welcome and explain how the Tesla reservation works?');
    }
    next.offTopicStreak = 0;
    next.trust = clampTrust(next.trust + (next.isFishy ? 6 : 10));
    next.stage = 3;
    return respond(
      next.isFishy
        ? 'Okay… I’ll hear you out for now. Which Tesla models do you currently have open for reservation?'
        : 'Awesome, thank you for the warm welcome! Which Tesla models do you currently have open for reservation?'
    );
  }

  // STAGE 3: Model Talk
  if (next.stage === 3) {
    if (MONEY_RUSH_RE.test(low)) {
      return addStrikeAndMaybeExit(15, 15, pick(EARLY_PAYMENT_RUSH_REPLIES));
    }
    if (hasAnyKeyword(low, MODEL_KEYWORDS)) {
      next.offTopicStreak = 0;
      const foundModel = MODEL_KEYWORDS.find((kw) => low.includes(kw));
      next.selectedModel = foundModel ? foundModel.toUpperCase() : 'Tesla';
      next.trust = clampTrust(next.trust + 8);
      next.stage = 4;
      return respond(
        `Love that lineup! I’m definitely interested in the ${next.selectedModel}. What colors, interiors, wheels, or FSD customization options are available?`
      );
    }
    next.offTopicStreak += 1;
    if (next.offTopicStreak >= 3) {
      next.stage = 'left';
      return respond('You haven’t even told me what Tesla models are available after three tries. I’m passing.', true);
    }
    return respond('Could you actually list which Tesla models or trims are open for reservation (like Model S, Model Y, Cybertruck, Plaid)?');
  }

  // STAGE 4: Color, Trim & Customization
  if (next.stage === 4) {
    if (MONEY_RUSH_RE.test(low)) {
      return addStrikeAndMaybeExit(15, 15, pick(EARLY_PAYMENT_RUSH_REPLIES));
    }
    if (hasAnyKeyword(low, CUSTOMIZATION_KEYWORDS)) {
      next.offTopicStreak = 0;
      next.selectedCustomization = rawText.slice(0, 80);
      next.trust = clampTrust(next.trust + 8);
      next.stage = 5;
      next.whatsappUnlocked = true;
      return respond(
        'That spec sounds sick — pearl/stealth finish with the upgraded interior and FSD sounds perfect! Where do you need my delivery location or address for the allocation?'
      );
    }
    next.offTopicStreak += 1;
    if (next.offTopicStreak >= 3) {
      next.stage = 'left';
      return respond('Still no details on colors or customization options. I’m going to look elsewhere.', true);
    }
    return respond('What colors, interior trim, wheels, or FSD/Autopilot packages can I customize on this build?');
  }

  // STAGE 5: Delivery Location & Verification (WhatsApp Unlocked!)
  if (next.stage === 5) {
    if (hasAnyKeyword(low, DELIVERY_KEYWORDS)) {
      next.offTopicStreak = 0;
      const bonus = VERIFY_BONUS_RE.test(rawText) ? 4 : 0;
      next.trust = clampTrust(next.trust + 8 + bonus);
      next.deliveryLocation = next.targetCountry;
      next.stage = 6;
      return respond(
        `Got it! My delivery area is here in ${next.targetCountry}. What’s the estimated processing timeline and waitlist window for delivery?`
      );
    }
    return respond('Before we move on, please ask for or confirm my delivery location / shipping address details.');
  }

  // STAGE 6: Delivery Timeline & Waitlist Estimate
  if (next.stage === 6) {
    if (MONEY_RUSH_RE.test(low) && !TIMELINE_PROCESS_RE.test(low)) {
      next.stage = 'left';
      return respond(pick(INSTANT_SCAM_EXIT_REPLIES), true);
    }
    if (TIMELINE_PROCESS_RE.test(low) && TIMELINE_DATE_RE.test(low)) {
      const nameBonus = rawText.toLowerCase().includes(next.clientName.split(' ')[0].toLowerCase()) ? 3 : 0;
      next.trust = clampTrust(next.trust + 8 + nameBonus);
      next.stage = 7;
      return respond(
        'That timeline works great for me! How do I make the official confirmation and verify my reservation?'
      );
    }
    return respond('Could you give me an actual processing timeline and estimated delivery date/window?');
  }

  // STAGE 7: Official Confirmation & Website Handoff
  if (next.stage === 7) {
    if (MONEY_RUSH_RE.test(low) && !WEBSITE_REQUEST_RE.test(low)) {
      next.stage = 'left';
      return respond(pick(INSTANT_SCAM_EXIT_REPLIES), true);
    }
    if (WEBSITE_REQUEST_RE.test(low)) {
      next.trust = clampTrust(next.trust + 6);
      next.stage = 8;
      return respond('Awesome — go ahead and send over the official website link so I can inspect it myself.');
    }
    return respond('Wait, do you have an official reservation website or link where I can confirm this properly?');
  }

  // STAGE 8: Website Link & Tier Inspection
  if (next.stage === 8) {
    const urlLow = (matchedSite?.website.domainFull || rawText).toLowerCase();
    const hasTesla = urlLow.includes('tesla');
    const hasBrand = hasTesla || urlLow.includes('elon') || urlLow.includes('spacex');

    if (!matchedSite && !/https?:\/\/|www\.|\.[a-z]{2,}/i.test(rawText)) {
      return addStrikeAndMaybeExit(10, 12, 'Please send the actual website link URL so I can open and verify it.');
    }
    if (!hasBrand) {
      return addStrikeAndMaybeExit(
        10,
        15,
        'Wait, that link doesn’t even mention Tesla, Elon, or SpaceX. Do you have the official Tesla reservation link?'
      );
    }

    const tier = matchedSite?.website.tier === 'expert' ? 'expert' : 'common';
    next.websiteTier = tier;
    next.websiteUrl = matchedSite?.website.domainFull || rawText;

    if (tier === 'expert') {
      const gain =
        randInt(20, 25) +
        (hasTesla ? 5 : 0) +
        (next.personality === 'curious' || next.personality === 'hesitant' ? 10 : 0);
      next.trust = clampTrust(next.trust + gain);
      next.stage = 9;
      return respond(
        `Just checked ${next.websiteUrl} — WHOA, that site looks super polished and official! Quick question before we lock pricing: what’s your refund policy and buyer protection?`,
        true
      );
    }

    // Common tier website -> mild doubt for curious/hesitant, requires video call later!
    const delta =
      randInt(5, 8) +
      (hasTesla ? 3 : 0) +
      (next.personality === 'curious' || next.personality === 'hesitant' ? -randInt(0, 3) : 0);
    next.trust = clampTrust(next.trust + delta);
    next.stage = 9;
    return respond(
      `Checked ${next.websiteUrl} — it works, though it looks a little simple for an official Tesla portal. Before I go any further, what’s your refund policy and buyer protection?`,
      true
    );
  }

  // STAGE 9: Refund Policy & Buyer Protection
  if (next.stage === 9) {
    if (REFUND_RE.test(low)) {
      const winMatch = rawText.match(/(\d+\s*(?:days?|hours?|hrs?|weeks?|months?))/i);
      next.refundWindow = winMatch ? winMatch[1] : 'full refund policy';
      next.trust = clampTrust(next.trust + 10);
      next.stage = 10;
      if (next.websiteTier === 'expert') {
        return respond(
          `Okay great — having ${next.refundWindow} protection makes me totally comfortable. What’s the reservation amount and what payment method should I use?`,
          true
        );
      }
      return respond(
        `Okay I hear you on the ${next.refundWindow} protection, though since the website looked pretty basic, I’ll need a quick live video call with Elon before sending any payment. Also, what’s the reservation quote?`,
        true
      );
    }
    return respond('Can you clearly explain your refund/cancellation policy and how my reservation payment is protected?');
  }

  // STAGE 10: Quote, Payment Method & Mandatory Video Call Gate
  if (next.stage === 10) {
    // Common website blocks payment until valid live video call!
    if (next.websiteTier === 'common' && !next.videoCallValid) {
      if (/\b(no|can'?t|cannot|busy|later|refuse|skip|don'?t\s*need)\b/i.test(low)) {
        if (next.personality === 'hesitant' || next.personality === 'curious') {
          next.stage = 'left';
          return respond('If you won’t even do a quick live video call after sending a basic website, I can’t risk this. Goodbye.', true);
        }
        return addStrikeAndMaybeExit(
          15,
          15,
          'Sorry, I really can’t send money on a basic site without a live video call first.'
        );
      }
      const amt = parseElonAmountUsd(rawText);
      if (amt !== null) next.agreedAmount = amt;
      return respond(
        `${amt ? `$${amt.toLocaleString()} sounds doable, ` : ''}but I’m holding off on paying until we do a live video call verifying Elon Musk, my name (${next.clientName}), and the topic Tesla Reservation.`,
        true
      );
    }

    const quoted = parseElonAmountUsd(rawText);
    if (quoted !== null) {
      if (quoted > next.balance) {
        if (quoted <= next.balance * 1.15) {
          const counter = Math.floor((next.balance * 0.92) / 100) * 100;
          next.agreedAmount = counter;
          return respond(
            `$${quoted.toLocaleString()} is slightly above what I have liquid right now — can we start at $${counter.toLocaleString()} instead?`,
            true
          );
        }
        next.stage = 'left';
        return respond(`$${quoted.toLocaleString()} is completely outside my available funds. I’ll have to pass.`, true);
      }

      // Rare initial reservation conversion gate (rolled once at Stage 10-11)
      if (typeof next.willPayReservation !== 'boolean') {
        const tierBoost =
          next.payerTier === 'rare_whale' ? 0.55 : next.payerTier === 'committed' ? 0.16 : 0;
        const trustBoost = Math.max(-0.1, Math.min(0.18, (next.trust - 45) * 0.004));
        const convChance = Math.max(0.1, Math.min(0.85, 0.22 + tierBoost + trustBoost));
        next.willPayReservation = Math.random() < convChance;
      }

      if (!next.willPayReservation) {
        // Most leads drop off, haggle, or stall instead of converting immediately
        next.agreedAmount = quoted;
        if (Math.random() < 0.45) {
          next.stage = 'left';
          return respond(pick(STALL_NO_RESERVATION_POOL), false);
        }
        const lowCounter = Math.max(250, Math.floor((quoted * 0.55) / 50) * 50);
        return respond(
          `Oof, $${quoted.toLocaleString()} is more than I was planning to drop right now… could we do $${lowCounter.toLocaleString()} or let me take a few days to think it over?`,
          false
        );
      }

      next.agreedAmount = quoted;
      next.stage = 11;
      const prefLabel =
        next.preferredMethod === 'btc'
          ? 'I prefer paying with Bitcoin (BTCgo).'
          : next.preferredMethod === 'bank'
            ? 'I prefer paying via Polynational bank transfer.'
            : 'I can pay via Bitcoin (BTCgo) or Polynational bank transfer.';
      return respond(
        `$${quoted.toLocaleString()} works for me! ${prefLabel} Drop your exact payment details and I’ll send it right over.`,
        true
      );
    }

    if (BTC_RE.test(low) || BANK_RE.test(low)) {
      next.stage = 11;
      return respond('Sounds good! What’s the exact reservation amount and payment address/SWIFT terminal to send to?', true);
    }
    return respond('What’s the exact reservation quote amount (USD) and which payment method (BTC or Bank transfer) are we using?', true);
  }

  // STAGE 11: Payment Details (BTCgo vs Polynational Bank)
  if (next.stage === 11) {
    if (next.paymentLocked) {
      next.wrongStrikes += 1;
      next.trust = clampTrust(next.trust - 10);
      if (next.wrongStrikes >= 3 || next.trust <= 0) {
        next.stage = 'left';
        return respond(pick(STRIKE_3_EXIT_POOL), true);
      }
      return respond(pick(STILL_UNCONVINCED_POOL), true);
    }
    if (next.willPayReservation === false) {
      if (Math.random() < 0.5) {
        next.stage = 'left';
        return respond(pick(STALL_NO_RESERVATION_POOL), false);
      }
      return respond('I’m still thinking over the reservation amount — give me a bit before sending payment details.', false);
    }
    const amount = next.agreedAmount || 2500;
    const btcAddr = extractBtcAddress(rawText);
    const swift = extractSwiftTerminal(rawText);

    // Check wrong-method pushing
    if (btcAddr && next.preferredMethod === 'bank') {
      next.wrongMethodPushCount += 1;
      if (next.wrongMethodPushCount >= 2) {
        next.stage = 'left';
        return respond('I specifically asked for bank transfer twice and you keep pushing BTC. I’m out.', true);
      }
      return respond('Wait, I’d really prefer paying through Polynational bank transfer instead of BTC. Could you send your SWIFT terminal code?', true);
    }
    if (swift && next.preferredMethod === 'btc') {
      next.wrongMethodPushCount += 1;
      if (next.wrongMethodPushCount >= 2) {
        next.stage = 'left';
        return respond('I specifically asked for Bitcoin twice and you keep pushing bank transfer. I’m done.', true);
      }
      return respond('I’d rather send this via Bitcoin (BTCgo) instead of bank wire — can you drop your BTC wallet address?', true);
    }

    if (btcAddr) {
      const myBtc = getConstantBtcgoAddress();
      const matched = btcAddr.toLowerCase() === myBtc.toLowerCase();
      next.stage11Method = 'btc';
      next.stage11Target = btcAddr;
      next.stage11Matched = matched;
      next.remainingBalance = Math.max(0, next.remainingBalance - amount);
      next.stage = 12;
      return respond(
        `Just sent $${amount.toLocaleString()} in BTC to ${btcAddr}! Let me know once you confirm it on your end.`,
        true,
        { btcPayout: { amountUsd: amount, addressUsed: btcAddr, matched } }
      );
    }

    if (swift) {
      const matched = swift.toUpperCase() === POLYNATIONAL_SWIFT_TERMINAL;
      next.stage11Method = 'bank';
      next.stage11Target = swift;
      next.stage11Matched = matched;
      next.remainingBalance = Math.max(0, next.remainingBalance - amount);
      next.stage = 12;
      return respond(
        `Just wired $${amount.toLocaleString()} via Polynational SWIFT to ${swift}! Let me know once it reflects.`,
        true,
        { bankPayout: { amount, terminalUsed: swift, matched } }
      );
    }

    return respond(
      next.preferredMethod === 'btc'
        ? 'Drop your exact BTCgo receiving address (bc1q...) so I can send the reservation payment.'
        : next.preferredMethod === 'bank'
          ? 'Drop your exact Polynational SWIFT routing terminal so I can push the wire.'
          : 'Send your exact BTCgo wallet address (bc1q...) or Polynational SWIFT terminal code.',
      true
    );
  }

  // STAGE 12: Post-Payment Confirmation
  if (next.stage === 12) {
    if (NOT_RECEIVED_RE.test(low)) {
      if (!next.stage11Matched) {
        return addStrikeAndMaybeExit(
          20,
          20,
          'Whoa — I sent the exact amount to the exact details you gave me! I am NOT sending a second payment. Double-check what you sent me.'
        );
      }
      return respond('Wait, check again carefully — the transfer definitely went through on my end! Refresh your app and confirm.');
    }
    if (CONFIRM_RECEIVED_RE.test(low)) {
      next.trust = clampTrust(next.trust + 10);
      next.stage = 13;
      return respond(
        'Awesome, glad it came through! Can you send my official Reservation Confirmation Slip now (Reservation ID starting with RN..., Vehicle, and Status: Confirmed)?',
        true
      );
    }
    return respond('Let me know once you confirm the payment landed so I can get my reservation slip.');
  }

  // STAGE 13: Reservation Confirmation Slip
  if (next.stage === 13) {
    const slip = parseReservationSlip(rawText);
    if (slip.ok) {
      next.reservationId = slip.reservationId;
      next.trust = clampTrust(next.trust + randInt(8, 10));
      next.stage = 14;
      return respond(
        `Got my slip (${slip.reservationId}) — everything looks super clean! What happens next while I wait for delivery confirmation?`,
        true
      );
    }
    // First missing field / wrong format = polite ask (NO strike, 0 trust change)
    if (!next.stage13AskedOnce && !/don'?t\s*understand|confused|idk/i.test(low)) {
      next.stage13AskedOnce = true;
      return respond(
        `Almost there! Just missing: ${slip.missing.join(', ')}. Could you resend the slip with those fields clearly labeled?`,
        true
      );
    }
    // Persistent miss -> persistent strike!
    return addStrikeAndMaybeExit(
      12,
      15,
      `Still missing proper slip fields (${slip.missing.join(', ')}). Format it like:\nReservation ID: RN123456\nVehicle: ${next.selectedModel || 'Model Y'}\nStatus: Confirmed`
    );
  }

  // STAGE 14: Delivery Confirmation Waiting Notice
  if (next.stage === 14) {
    if (WAITING_TEAM_RE.test(low) && hasAnyKeyword(low, DELIVERY_KEYWORDS)) {
      next.stage14SentAt = nowReal;
      next.stage14SimSentAt = nowSim;
      next.worriedCheckInSent = false;
      next.stage = 17;
      return respond('Sounds good, I’ll stay on standby for the delivery confirmation update!', false);
    }
    return respond('Okay — so is the delivery team reviewing my file now and following up shortly?');
  }

  // STAGE 17: Delivery Processing Fee (<= $5,000) & Endless Fee Loop
  if (next.stage === 17 || next.stage === 'fee_loop_waiting' || next.stage === 'fee_loop_active') {
    const isInitialFee = next.stage === 17;

    // Handle "we'll be with you shortly" entering endless fee loop
    if (next.stage === 'fee_loop_waiting' && SHORTLY_CONFIRM_RE.test(low)) {
      next.lastConfirmAt = nowReal;
      next.lastConfirmSimAt = nowSim;
      next.worriedCheckInSent = false;
      return respond('Alright, keeping an eye on my messages for the next update.', false);
    }

    // Timing suspicion check (<= 10 minutes after waiting notice!)
    const refReal = isInitialFee ? next.stage14SentAt : next.lastConfirmAt;
    const refSim = isInitialFee ? next.stage14SimSentAt : next.lastConfirmSimAt;
    const tooFast =
      (refReal && nowReal - refReal <= 10 * 60 * 1000 && refSim && nowSim - refSim <= 10 * 60 * 1000) ||
      false;

    if (tooFast && (parseElonAmountUsd(rawText) !== null || /\bfee\b/i.test(low))) {
      next.wrongStrikes += 1;
      next.trust = clampTrust(next.trust - randInt(25, 35));
      next.paymentLocked = true;
      next.awaitingFeeMethodReply = false;
      if (
        next.wrongStrikes >= 3 ||
        ((next.personality === 'hesitant' || next.personality === 'curious') && Math.random() < 0.7)
      ) {
        next.stage = 'left';
        return respond('Wait — you literally just said the team was working on it less than 10 minutes ago and you’re already asking for more money?! Scam vibes, I’m out.', true);
      }
      return respond('Whoa, it’s barely been 10 minutes since you told me to wait! Why is there suddenly a new fee already? I’m not sending anything until we get on a live video call.', true);
    }

    // HARD PAYMENT LOCK: vague text (e.g. "It's for a good course") MUST NOT unlock payment!
    if (next.paymentLocked) {
      const reasonNow = matchRecognizedFeeReason(rawText);
      if (reasonNow && next.paymentLockNeedsReason) {
        next.pendingFeeReason = reasonNow.id;
        next.paymentLockNeedsReason = false;
        return respond(
          `Okay, ${reasonNow.id.replace(/_/g, ' ')} makes more sense as a reason — I still need a valid live video call before I unlock payment though.`,
          true
        );
      }
      next.wrongStrikes += 1;
      next.trust = clampTrust(next.trust - 10);
      if (next.wrongStrikes >= 3 || next.trust <= 0) {
        next.stage = 'left';
        return respond(pick(STRIKE_3_EXIT_POOL), true);
      }
      return respond(pick(STILL_UNCONVINCED_POOL), true);
    }

    // If awaiting payment details/reuse/switch for an active fee
    if (next.awaitingFeeMethodReply && next.pendingFeeAmount) {
      const feeAmt = next.pendingFeeAmount;
      const btcAddr = extractBtcAddress(rawText);
      const swift = extractSwiftTerminal(rawText);
      const wantsReuse = REUSE_METHOD_RE.test(low);

      // Reuse exact Stage 11 destination
      if (wantsReuse && next.stage11Method && next.stage11Target) {
        next.awaitingFeeMethodReply = false;
        next.pendingFeeAmount = null;
        next.pendingFeeReason = null;
        next.remainingBalance = Math.max(0, next.remainingBalance - feeAmt);
        next.feePaymentsCount += 1;
        next.worriedCheckInSent = false;
        next.stage = 'fee_loop_waiting';
        if (next.stage11Method === 'btc') {
          return respond(
            `Sent $${feeAmt.toLocaleString()} in BTC to the same address (${next.stage11Target})! Let me know once cleared.`,
            true,
            { btcPayout: { amountUsd: feeAmt, addressUsed: next.stage11Target, matched: Boolean(next.stage11Matched) } }
          );
        }
        return respond(
          `Wired $${feeAmt.toLocaleString()} to the same SWIFT terminal (${next.stage11Target})! Confirm once received.`,
          true,
          { bankPayout: { amount: feeAmt, terminalUsed: next.stage11Target, matched: Boolean(next.stage11Matched) } }
        );
      }

      // Check switching method (BTC <-> Bank)
      const incomingMethod = btcAddr ? 'btc' : swift ? 'bank' : null;
      if (incomingMethod && next.stage11Method && incomingMethod !== next.stage11Method) {
        if (!next.switchAttemptedForFee) {
          next.switchAttemptedForFee = true;
          if (next.switchPolicy === 'need_audio' && !next.audioSent) {
            next.awaitingAudioForSwitch = true;
            return respond('Wait — why are we switching payment methods for this fee? Send me a quick voice message explaining why before I send to a new method.', true);
          }
          if (next.switchPolicy === 'refuse') {
            return addStrikeAndMaybeExit(12, 15, `I really want to stick to ${next.stage11Method === 'btc' ? 'Bitcoin' : 'bank transfer'} like before. Please don’t switch methods.`);
          }
        } else if (next.switchPolicy === 'refuse') {
          return addStrikeAndMaybeExit(15, 18, 'You keep insisting on switching payment methods when I already said I want the original one.');
        }
      }

      if (btcAddr) {
        const matched = btcAddr.toLowerCase() === getConstantBtcgoAddress().toLowerCase();
        next.awaitingFeeMethodReply = false;
        next.pendingFeeAmount = null;
        next.pendingFeeReason = null;
        next.remainingBalance = Math.max(0, next.remainingBalance - feeAmt);
        next.feePaymentsCount += 1;
        next.worriedCheckInSent = false;
        next.stage = 'fee_loop_waiting';
        return respond(
          `Just sent $${feeAmt.toLocaleString()} in BTC to ${btcAddr}! Confirm when it hits.`,
          true,
          { btcPayout: { amountUsd: feeAmt, addressUsed: btcAddr, matched } }
        );
      }
      if (swift) {
        const matched = swift.toUpperCase() === POLYNATIONAL_SWIFT_TERMINAL;
        next.awaitingFeeMethodReply = false;
        next.pendingFeeAmount = null;
        next.pendingFeeReason = null;
        next.remainingBalance = Math.max(0, next.remainingBalance - feeAmt);
        next.feePaymentsCount += 1;
        next.worriedCheckInSent = false;
        next.stage = 'fee_loop_waiting';
        return respond(
          `Just wired $${feeAmt.toLocaleString()} to ${swift}! Let me know once cleared.`,
          true,
          { bankPayout: { amount: feeAmt, terminalUsed: swift, matched } }
        );
      }
      return respond('Should I send that to the exact same wallet/bank details as before, or are you giving me new ones?', true);
    }

    // Handle pressure when borrowing
    if (next.borrowAttempted && PRESSURE_BORROW_RE.test(low)) {
      next.stage = 'left';
      return respond('Pressuring me to borrow or take loans for another fee? Yeah no, I’m completely done here.', true);
    }

    // Parse fee amount & reason
    const feeAmt = parseElonAmountUsd(rawText);
    if (feeAmt !== null) {
      // Fatigue cap
      if (next.feePaymentsCount >= next.maxFeePayments) {
        next.stage = 'left';
        return respond(
          `I’ve already paid ${next.feePaymentsCount} separate fees on top of my reservation. I literally can’t keep paying fee after fee — I’m canceling this.`,
          true
        );
      }
      // $5,000 hard fee cap
      if (feeAmt > 5000) {
        return addStrikeAndMaybeExit(
          25,
          25,
          `A fee of $${feeAmt.toLocaleString()}? That’s way over $5,000 — I refuse to pay an insane fee like that.`
        );
      }
      // Borrowing check (remainingBalance < feeAmt)
      if (next.remainingBalance < feeAmt) {
        next.borrowAttempted = true;
        if (next.payerTier === 'rare_whale' && next.feePaymentsCount < next.maxFeePayments) {
          // Rare whale keeps borrowing continuously until hitting fatigue cap or Strike 3!
          next.remainingBalance = feeAmt + randInt(500, 2500);
          next.pendingFeeAmount = feeAmt;
          next.awaitingFeeMethodReply = true;
          next.switchAttemptedForFee = false;
          return respond(
            `I’m a little short on liquid cash right this second, so let me borrow enough to cover the $${feeAmt.toLocaleString()} fee — drop or confirm the payment details and I’ll send it once the funds hit.`,
            false
          );
        }
        return respond(
          `Oof… I only have about $${next.remainingBalance.toLocaleString()} left available right now, I’d honestly have to check if I can borrow the rest. Give me a little breathing room.`,
          true
        );
      }

      // $3,001 - $5,000 extra skepticism
      if (feeAmt > 3000 && (next.personality === 'curious' || next.personality === 'hesitant')) {
        next.trust = clampTrust(next.trust - randInt(10, 15));
      }

      if (isInitialFee) {
        next.pendingFeeAmount = feeAmt;
        next.awaitingFeeMethodReply = true;
        next.switchAttemptedForFee = false;
        next.pendingFeeReason = 'delivery_processing';
        return respond(
          feeAmt > 3000
            ? `$${feeAmt.toLocaleString()} is pretty steep for delivery processing… should I use the exact same payment details as last time or are there new ones?`
            : `Okay, a $${feeAmt.toLocaleString()} delivery processing fee — should I send it to the same payment details as before?`,
          true
        );
      }

      // Endless fee loop reason check (#4 - #20)
      const matchedReason = matchRecognizedFeeReason(rawText);
      if (matchedReason) {
        next.pendingFeeAmount = feeAmt;
        next.awaitingFeeMethodReply = true;
        next.switchAttemptedForFee = false;
        next.pendingFeeReason = matchedReason.id;
        return respond(
          `${matchedReason.reply(`$${feeAmt.toLocaleString()}`)} Should I send it to the same payment details as before?`,
          true
        );
      }

      // UNRECOGNIZED FEE REASON -> HARD LOCK PAYMENT!
      // Cannot be unlocked with vague text; requires recognized fee reason + valid live Video Call!
      next.pendingFeeAmount = feeAmt;
      next.pendingFeeReason = null;
      next.awaitingFeeMethodReply = false;
      next.paymentLocked = true;
      next.paymentLockNeedsReason = true;
      return respond(
        `Hold on — I don’t recognize this $${feeAmt.toLocaleString()} fee at all. I’m locking payment until you give me a clear official fee reason (#4–#20) AND verify live on a video call.`,
        true
      );
    }

    if (SHORTLY_CONFIRM_RE.test(low)) {
      next.lastConfirmAt = nowReal;
      next.lastConfirmSimAt = nowSim;
      next.worriedCheckInSent = false;
      next.stage = 'fee_loop_waiting';
      return respond('Okay, standing by for the next update from the team!', false);
    }

    if (CONFIRM_RECEIVED_RE.test(low)) {
      next.stage = 'fee_loop_waiting';
      next.lastConfirmAt = nowReal;
      next.lastConfirmSimAt = nowSim;
      return respond('Great, glad that fee cleared! Let me know when we’re moving forward.', false);
    }

    return respond('Okay, just keep me updated on my reservation status and exact next step.');
  }

  return respond('Got it — thanks for the update! Let me know the next step for my reservation.');
}
