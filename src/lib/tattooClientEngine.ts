import { createCloudGiftCardECode, GIFT_CARD_RATES } from './cardCosmicCloud';
import { ToolsChatAttachment, matchToolsWebsiteInText } from './toolsCom';

export type TattooPersonality = 'eager' | 'curious' | 'hype' | 'playful' | 'hesitant';
export type TattooPaymentStage =
  | 'trust_building'
  | 'price_agreed'
  | 'awaiting_method'
  | 'awaiting_details'
  | 'completed'
  | 'left';
export type TattooPaymentMethod = 'gift_card' | 'polynational' | null;
export type TattooResponseStyle = 'instant' | 'casual' | 'busy' | 'unpredictable';

export interface TattooBotState {
  personality: TattooPersonality;
  /** Strictly invisible to UI */
  trust: number;
  /** Strictly invisible to UI — max USD budget */
  balance: number;
  proofShown: boolean;
  countedProofs: string[];
  askedFullPayment: boolean;
  awaitingFullPrice?: boolean;
  paymentStage: TattooPaymentStage;
  paymentMethod: TattooPaymentMethod;
  agreedAmount: number | null;
  isFullPayment: boolean;
  responseStyle: TattooResponseStyle;
  burstLeft: number;
  awayUntil: number;
  lastSeenAt: number;
  spamStreak: number;
  giftCardWarnedOnce: boolean;
  preferredCardBrand: string;
}

export interface TattooEngineResult {
  nextState: TattooBotState;
  replyText: string;
  delayRealMs: number;
  delaySimMs: number;
  isBurstReply: boolean;
  /** If true, bot will generate real Card Cosmic cloud gift card code(s) when sending this reply */
  giftCardPayout?: {
    amount: number;
    brand: string;
  };
  /** If set, bank wire already executed (exact match credits USD; mismatch sends silently with $0 credited) */
  bankPayout?: {
    amount: number;
    terminalUsed: string;
    matched: boolean;
  };
}

export const POLYNATIONAL_SWIFT_TERMINAL = 'PNAT_US_NYXX_01';

// =========================================================================
// 5 PERSONALITIES × 20 EXACT OPENING REPLIES
// =========================================================================

const OPENING_REPLIES: Record<TattooPersonality, string[]> = {
  eager: [
    'Hey! I just saw your ad, I want to book a tattoo ASAP. How soon are you free?',
    'This work is insane. I’ve been looking for an artist just like this — how do I book?',
    'Hi! Are you taking new clients this week? I already know what I want.',
    'Saw your tattoo post and immediately messaged. What’s your availability looking like?',
    'Hello! I’m ready to lock in a spot. Can you tell me how booking works?',
    'Hey, love your style! I want to get started on my next piece right away.',
    'Hi there, do you have any openings left? I’m serious about booking.',
    'Just saw this on my feed — I need a tattoo from you. Where do we start?',
    'Hey! I’ve got my reference idea ready. Can we set up a session?',
    'Hello, I’d love to schedule a piece with you. What info do you need from me?',
    'Hi! How fast can I get in the chair? Your linework is crazy good.',
    'Saw your ad and had to DM. I’m ready when you are, what’s the next step?',
    'Hey! Looking to book my sleeve soon. Are your books currently open?',
    'Hi, I don’t want to miss your open slots. How do I reserve my spot?',
    'Hello! I’ve been saving for a solid tattoo and your post popped up at the right time.',
    'Hey there, I’m definitely booking with you. Walk me through your process!',
    'Hi! Can I get a quote and lock in my date today?',
    'Just clicked Send Message from your ad — I’m ready to book a session.',
    'Hello! You’re literally the exact vibe I’ve been searching for. Free soon?',
    'Hey! Count me in for a booking. How do I get on your calendar?',
  ],
  curious: [
    'Hi! Saw your tattoo ad — where is your studio located?',
    'Hello, how does booking a session with you usually work?',
    'Hey, quick question: do you do custom designs or only flash?',
    'Hi there! How long does a medium-sized piece usually take?',
    'Saw your post! Do you work with cover-ups or mostly fresh skin?',
    'Hello, what kind of ink and aftercare process do you recommend?',
    'Hey! Can I see a little more of your healed tattoo work?',
    'Hi, do you require a consultation before setting up the tattoo?',
    'Saw your ad on Facebook. What styles do you specialize in most?',
    'Hello! Are you available for walk-ins or strictly by appointment?',
    'Hey, just checking — what’s the minimum session time you book?',
    'Hi! If I send you a rough idea, can you sketch something original?',
    'Hello there, how far in advance do I usually need to book?',
    'Hey, do you do black and grey realism or mostly fine line?',
    'Hi! Is there anything I should know to prep before my first tattoo with you?',
    'Saw your post! How do you handle color tattoos on different skin tones?',
    'Hello, can I bring a friend with me to the appointment?',
    'Hey, do you offer touch-ups after the tattoo heals?',
    'Hi there, curious about how you price pieces — by the hour or by size?',
    'Hello! What days of the week are you normally in the shop?',
  ],
  hype: [
    'WHOA that tattoo work on your ad is straight fire!! 🔥',
    'Nah stop it, that shading is unreal! Had to message you immediately!',
    'Bro your linework is SO clean!! Obsessed with that post.',
    'Just scrolled past your ad and literally gasped. Pure art!',
    'You are crazy talented!! I NEED a piece from you someday soon.',
    'OMG that detail is wild! Best tattoo ad I’ve seen all week.',
    'Okay wow, your style goes so hard!! Do you do big back pieces?',
    'I’m literally showing this post to my friend right now, so sick!',
    'That contrast and texture is next level!! Respect!',
    'Your portfolio must be insane if that’s just one post. Loving it!',
    'Sheesh!! Cleanest ink I’ve seen on my feed in forever.',
    'I wasn’t even planning on getting inked today until I saw that post lol!',
    '10/10 art right there! Seriously blew my mind.',
    'You really snapped on that piece! Instant message from me.',
    'That tattoo looks painted on, unreal talent!!',
    'No way that’s real ink, it’s SO crisp! Amazing work!',
    'Every single detail hits hard! Keep killing it!',
    'I’m hyping this up because you deserve it — fire work!!',
    'Okay now I’m itching for a new tattoo after seeing your ad!!',
    'Definitely saving your page, this is elite-level work 🔥',
  ],
  playful: [
    'Be honest… is this going to hurt as bad as my ex’s texts? 😅',
    'My mom said no more tattoos, so naturally I clicked your ad.',
    'Hey! Trying to decide between groceries and fresh ink this month 😂',
    'If I cry during the session do I get a lollipop? Asking for a friend.',
    'Saw your ad and now my skin is complaining it’s too blank.',
    'Quick question: can you tattoo good life decisions on me?',
    'Hey! Promise you won’t spell my dog’s name wrong? lol',
    'I came here just to look and somehow I’m already messaging you.',
    'Is it weird if I bring snacks and a whole playlist to my session?',
    'My wallet is sweating just looking at your post, hi!',
    'Hey! I want something tiny… okay maybe a half sleeve, don’t judge me.',
    'So how many compliments does one of your tattoos legally guarantee?',
    'Tell me you’ve got a spot before I talk myself out of it haha.',
    'Do you take payment in jokes or only actual money? 😄',
    'Saw your work and suddenly remembered I have free will.',
    'Hey! My friends dared me to finally get the piece I keep talking about.',
    'Warning: I talk a lot when I’m nervous during tattoos. Still booking?',
    'Hi! Just doing some totally responsible late-night ad clicking.',
    'Can I get a tattoo that says I’m low maintenance? Asking seriously lol.',
    'Hey there! Looking for an artist who won’t laugh at my terrible sketch.',
  ],
  hesitant: [
    'Hi… I saw your ad. I’m kind of nervous because this would be my first tattoo.',
    'Hello, I’m interested, I’m just being careful before booking anyone online.',
    'Hey, I like the post, I’m just still deciding if I’m ready to commit.',
    'Hi there. Honestly I’ve heard stories about sketchy bookings, so I have questions first.',
    'Hello, I’m working with a tight budget right now, just exploring my options.',
    'Hey… is this really your own studio? Just want to be sure before sharing details.',
    'Hi, I love the style, I just need to think about the pain and healing time.',
    'Hello! Not ready to book right this second, just gathering a bit of info.',
    'Hey there, do you have real reviews or a way to verify your work?',
    'Hi, sorry to be cautious — I got burned trying to book someone before.',
    'Hello, I’m definitely interested, just want to make sure everything is legit.',
    'Hey, I might wait until I feel more comfortable. Can you tell me about your setup?',
    'Hi… how safe and sterile is the studio? I’m a little anxious about needles.',
    'Hello, just checking things out carefully — no rush on my end.',
    'Hey, could I see some proof that you’re really the artist behind this page?',
    'Hi there, I want a tattoo badly, I’m just hesitant about sending anything online.',
    'Hello, I’m comparing a couple artists right now before making a decision.',
    'Hey… is there a way we can talk properly before any money comes up?',
    'Hi, I’m interested in the idea, just unsure if now is the best time financially.',
    'Hello, I don’t usually reply to Facebook ads, so please bear with my questions.',
  ],
};

// =========================================================================
// PHASE 1 / 2 / 3 EXACT REPLY POOLS
// =========================================================================

const EARLY_PAYMENT_PUSHBACK: Record<TattooPersonality, string[]> = {
  eager: [
    'Whoa slow down a sec, we just started talking! Tell me a bit about the design & setup first.',
    'I’m definitely interested, just give me a minute to feel comfortable before we talk money.',
  ],
  curious: [
    'Wait, we haven’t even gone over the tattoo details yet. Can you answer my questions first?',
    'Hold on — jumping straight to payment feels rushed. Tell me more about your work first.',
  ],
  hype: [
    'Haha love the energy, wait a bit tho! Let’s actually chat about the tattoo first before pricing.',
    'Whoa easy there, I just got here! Tell me more about the process before we talk money.',
  ],
  playful: [
    'Buy me dinner first before asking for money lol! Let’s talk tattoo details first.',
    'Whoa straight to the wallet huh? 😅 Let’s vibe for a minute and talk about the piece.',
  ],
  hesitant: [
    'Yeah that’s a red flag for me… bringing up money right away makes me super uneasy.',
    'Hold on, why are we talking payment already? I barely know anything about your studio.',
  ],
};

const MID_TRUST_PROOF_HINTS: string[] = [
  'I’m liking how this sounds! Do you happen to have a voice note, quick video, or website I can check out?',
  'This feels pretty solid so far. Could you send a quick video call, clip, or link to your site just so I feel 100% sure?',
  'Almost ready to talk booking! Got any portfolio website or quick audio/video showing you’re the real deal?',
  'I’m definitely leaning in — seeing a quick clip, voice message, or official site would really put me at ease.',
];

const OPEN_BOOKING_DOOR: Record<TattooPersonality, string[]> = {
  eager: [
    'Okay I’m totally sold! What’s the booking deposit so I can lock in my spot?',
    'You’ve got me hyped and ready — how much is the deposit to hold my session?',
  ],
  curious: [
    'Everything checks out really well. What’s your deposit amount to reserve a date?',
    'Thanks for being so clear and patient! How much do you charge as a booking deposit?',
  ],
  hype: [
    'Yesss okay I’m locked in!! What’s the deposit to get on your calendar?',
    'Say less, you clearly know your craft! How much is the booking fee to secure my slot?',
  ],
  playful: [
    'Alright alright, you passed the vibe check! How much is the deposit to lock me in?',
    'Fine, take my money responsibly 😅 What’s the booking deposit to save my spot?',
  ],
  hesitant: [
    'Okay… I actually feel a lot better talking to you now. What’s the small deposit to hold an appointment?',
    'I appreciate you being transparent with me. How much is the deposit to reserve a slot?',
  ],
};

const GOOD_TRUST_REPLIES: Record<TattooPersonality, string[]> = {
  eager: [
    'Yes! That sounds super straightforward, thank you.',
    'Love that. You definitely know what you’re doing!',
    'Awesome, that actually makes me even more excited to book.',
  ],
  curious: [
    'That’s really helpful, thank you for breaking it down clearly.',
    'Good to know — I appreciate you actually answering properly.',
    'Makes total sense! That helps me plan everything out.',
  ],
  hype: [
    'See, THIS is why I messaged you!! So professional!',
    'Respect!! Love an artist who actually explains everything clean.',
    'Okay you’re making this so easy, love the vibe!',
  ],
  playful: [
    'Look at you being all professional and reassuring 😂 I like it!',
    'Okay okay, I’m officially impressed. Keep talking like that!',
    'Fair enough! You’re way easier to talk to than most artists.',
  ],
  hesitant: [
    'Thank you for being patient with me, that does make me feel a bit calmer.',
    'Okay, that’s reassuring to hear. I appreciate you not rushing me.',
    'Alright, that sounds fair and reasonable. Thanks for explaining.',
  ],
};

const NEUTRAL_REPLIES = [
  'Gotcha, thanks for replying.',
  'Okay I hear you! Tell me a bit more when you can.',
  'Alright, that makes sense.',
  'Okay cool, appreciate the heads up.',
];

const SHORT_OFFTOPIC_REPLIES = [
  'Um, okay? Could you tell me a little more?',
  'Wait, not sure I got all of that — can you explain properly?',
  'Huh? Give me a little more detail please.',
];

const RUDE_PUSHY_REPLIES = [
  'Hey, no need to push me like that. I’m just asking normal questions.',
  'Honestly that attitude kind of turns me off from booking.',
  'If you’re going to rush me or dodge questions, I’m not sure about this.',
];

const LEAVE_LOW_TRUST = [
  'Yeah I’m going to pass on this, doesn’t feel right to me. Take care.',
  'I think I’ll look for another artist. This just feels off.',
  'Sorry, I’m not comfortable moving forward anymore. Bye.',
];

const FULL_PAYMENT_REFUSAL_LEAVE = [
  'Paying the ENTIRE thing upfront before even stepping into the studio? Absolutely not. I’m out.',
  'Yeah no, full payment upfront is a huge scam vibe. Good luck, I’m canceling this.',
  'No legit tattoo artist demands 100% upfront over Facebook chat. I’m passing.',
];

const FULL_PAYMENT_PUSHBACK_STAY = [
  'Whoa, I really can’t send the full amount upfront — I can do a normal booking deposit, but not 100% right now.',
  'That’s way too risky to pay in full before the session. Can we stick to a reasonable deposit instead?',
];

const PROOF_RECEIVED_AUDIO = [
  'Oh nice, hearing your voice definitely makes this feel real! Thanks for sending that.',
  'Okay hearing you talk actually put my mind at ease a lot!',
];

const PROOF_RECEIVED_VIDEO_CALL = [
  'Okay WOW seeing you live on video call completely reassured me! You’re definitely legit.',
  'That video call meant a lot honestly — I feel way more comfortable booking with you now!',
];

const PROOF_RECEIVED_VIDEO_EDIT = [
  'Whoa that video edit is clean!! Seriously solid proof of your work.',
  'Okay that clip is fire, I’m totally convinced now!',
];

const PROOF_RECEIVED_WEBSITE = [
  'Just checked your website link — looks super legit and professional!',
  'Oh nice, having a proper website makes a massive difference. Looks great!',
];

const GIFT_CARD_SCAM_LEAVE = [
  'Gift cards?? Yeah that’s 100% a scam. Blocking this, goodbye.',
  'No tattoo artist asks for gift cards. I’m done here.',
];

const GIFT_CARD_LAST_CHANCE = [
  'Wait… a gift card? That sounds kinda sketchy tbh. Unless you can show me real proof you’re legit, I can’t do that.',
  'Hold on, I’m super wary of paying by gift card. Send me actual proof (voice note, video, or website) first or I’m backing out.',
];

const GIFT_CARD_HESITANT_NEED_PROOF = [
  'Sorry, I refuse to touch gift cards without seeing solid proof first. Show me you’re real before asking for that.',
];

// =========================================================================
// SPAWN & TIMING HELPERS
// =========================================================================

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function spawnTattooBotState(followersCount = 0, nowSim = Date.now()): TattooBotState {
  // Base odds: eager ~10% (boosted up to ~28% with more followers), curious ~30%, rest split across hype/playful/hesitant
  const followerBonus = Math.min(0.18, Math.max(0, followersCount) / 250000);
  const eagerOdds = 0.1 + followerBonus;
  const curiousOdds = 0.3;
  const remaining = Math.max(0.1, 1 - eagerOdds - curiousOdds);
  const r = Math.random();

  let personality: TattooPersonality;
  if (r < eagerOdds) personality = 'eager';
  else if (r < eagerOdds + curiousOdds) personality = 'curious';
  else if (r < eagerOdds + curiousOdds + remaining * 0.34) personality = 'hype';
  else if (r < eagerOdds + curiousOdds + remaining * 0.67) personality = 'playful';
  else personality = 'hesitant';

  // Invisible max USD budget tiers (capped at $5,000 max)
  const br = Math.random();
  let balance: number;
  if (br < 0.45) balance = randInt(500, 1499);
  else if (br < 0.8) balance = randInt(1500, 2999);
  else if (br < 0.97) balance = randInt(3000, 4499);
  else balance = randInt(4500, 5000);

  // Timing profile weighted by personality
  const sr = Math.random();
  let responseStyle: TattooResponseStyle;
  if (personality === 'eager' || personality === 'hype') {
    responseStyle = sr < 0.55 ? 'instant' : sr < 0.85 ? 'casual' : 'unpredictable';
  } else if (personality === 'playful') {
    responseStyle = sr < 0.25 ? 'instant' : sr < 0.72 ? 'casual' : sr < 0.9 ? 'unpredictable' : 'busy';
  } else {
    responseStyle = sr < 0.12 ? 'instant' : sr < 0.45 ? 'casual' : sr < 0.8 ? 'busy' : 'unpredictable';
  }

  return {
    personality,
    trust: 10,
    balance,
    proofShown: false,
    countedProofs: [],
    askedFullPayment: false,
    awaitingFullPrice: false,
    paymentStage: 'trust_building',
    paymentMethod: null,
    agreedAmount: null,
    isFullPayment: false,
    responseStyle,
    burstLeft: randInt(2, 5),
    awayUntil: 0,
    lastSeenAt: nowSim,
    spamStreak: 0,
    giftCardWarnedOnce: false,
    preferredCardBrand: pick(['Apple US', 'Steam US', 'Razer Gold US', 'Amazon US']),
  };
}

export function getTattooOpeningReply(personality: TattooPersonality): string {
  return pick(OPENING_REPLIES[personality]);
}

function computeReplyDelay(
  state: TattooBotState,
  immediateBoost = false
): { delayRealMs: number; delaySimMs: number; isBurstReply: boolean; nextBurstLeft: number } {
  const highInterest =
    immediateBoost ||
    state.trust >= 50 ||
    state.paymentStage === 'price_agreed' ||
    state.paymentStage === 'awaiting_method' ||
    state.paymentStage === 'awaiting_details';

  // Active burst keeps replies quick and natural (2–9s real)
  if (state.burstLeft > 0) {
    const quickSec = highInterest ? randInt(2, 7) : randInt(4, 11);
    return {
      delayRealMs: quickSec * 1000,
      delaySimMs: quickSec * 1000,
      isBurstReply: true,
      nextBurstLeft: Math.max(0, state.burstLeft - 1),
    };
  }

  // Burst finished -> roll cooldown based on style & interest
  let style = state.responseStyle;
  if (style === 'unpredictable') {
    style = pick(['instant', 'casual', 'busy']);
  }

  let delayRealMs: number;
  let delaySimMs: number;

  if (highInterest) {
    // Interest override cuts delays dramatically so hot leads stay locked in
    const sec = randInt(4, 24);
    delayRealMs = sec * 1000;
    delaySimMs = sec * 1000;
  } else if (style === 'instant') {
    const sec = randInt(2, 10);
    delayRealMs = sec * 1000;
    delaySimMs = sec * 1000;
  } else if (style === 'casual') {
    const min = state.trust < 25 || state.personality === 'hesitant' ? randInt(3, 15) : randInt(1, 10);
    // Keep live real wait reasonable (12–45s) while sim time honors full 1–15 min
    delayRealMs = randInt(12, 42) * 1000;
    delaySimMs = min * 60 * 1000;
  } else {
    // busy: 1–8h sim (rarely 1–2d); real wait stays playful (35–95s) so user isn't permanently stuck
    const isVeryBusy = Math.random() < 0.08 && state.trust < 30;
    delaySimMs = isVeryBusy
      ? randInt(24, 48) * 60 * 60 * 1000
      : randInt(1, 8) * 60 * 60 * 1000;
    delayRealMs = randInt(35, 95) * 1000;
  }

  return {
    delayRealMs,
    delaySimMs,
    isBurstReply: false,
    nextBurstLeft: randInt(2, 5),
  };
}

// =========================================================================
// AMOUNT PARSING (IGNORES TIME WORDS)
// =========================================================================

const TIME_UNITS_RE = /^(days?|d|hrs?|hours?|h|mins?|minutes?|m|secs?|seconds?|s|weeks?|wk|months?|mo|years?|yr|pm|am)$/i;
const PRICE_CONTEXT_RE = /\b(deposit|rate|min|minimum|price|cost|booking|fee|quote|bucks|usd|dollars?|pay|send|charge|slot|hold|down)\b/i;

export function parseQuotedAmountUsd(text: string): number | null {
  if (!text) return null;
  const cleaned = text.replace(/(\d),(?=\d{3}\b)/g, '$1');

  // Check ranges like "$150-200" or "150 - 200"
  const rangeRe = /(?:\$\s*)?(\d+(?:\.\d{1,2})?)\s*(k)?\s*[-–—to]+\s*(?:\$\s*)?(\d+(?:\.\d{1,2})?)\s*(k)?(?:\s*([a-zA-Z]+))?/gi;
  let match: RegExpExecArray | null;
  while ((match = rangeRe.exec(cleaned)) !== null) {
    const trailing = match[5] || '';
    if (trailing && TIME_UNITS_RE.test(trailing)) continue;
    const rawA = parseFloat(match[1]) * (match[2] ? 1000 : 1);
    const rawB = parseFloat(match[3]) * (match[4] ? 1000 : 1);
    if (!Number.isFinite(rawA) || !Number.isFinite(rawB)) continue;
    if (rawA >= 20 && rawB >= 20 && rawB >= rawA) {
      return Math.round((rawA + rawB) / 2);
    }
  }

  // Single amounts like "$150", "1.5k", "200 bucks", "150.50", bare "300"
  const singleRe = /(\$)?\s*(\d+(?:\.\d{1,2})?)\s*(k)?(?:\s*([a-zA-Z]+))?/gi;
  const hasPriceContext = PRICE_CONTEXT_RE.test(cleaned);
  let best: number | null = null;

  while ((match = singleRe.exec(cleaned)) !== null) {
    const hasDollar = Boolean(match[1]);
    const hasK = Boolean(match[3]);
    const trailing = match[4] || '';
    if (trailing && TIME_UNITS_RE.test(trailing)) continue;
    const val = parseFloat(match[2]) * (hasK ? 1000 : 1);
    if (!Number.isFinite(val) || val <= 0) continue;

    if (hasDollar || hasK || /bucks|dollars?|usd/i.test(trailing)) {
      best = Math.round(val);
      break;
    }
    if (hasPriceContext && val >= 20) {
      best = Math.round(val);
      break;
    }
    if (val >= 20 && best === null) {
      best = Math.round(val);
    }
  }

  return best;
}

// =========================================================================
// KEYWORD CLASSIFIERS
// =========================================================================

const GIFT_CARD_RE =
  /\b(gift\s*card|giftcard|apple\s*card|steam|razer|itunes|amazon\s*card|voucher|card\s*code|e-?code)\b/i;
const BANK_RE =
  /\b(bank|wire|transfer|polynational|swift|routing|terminal|ach|account\s*number|bank\s*transfer)\b/i;
const FULL_PAYMENT_RE =
  /\b(full\s*payment|pay\s*in\s*full|all\s*upfront|whole\s*thing|entire\s*amount|100%|full\s*price\s*now|everything\s*upfront|pay\s*all\s*now)\b/i;
const REASSURING_RE =
  /\b(safe|verify|verified|receipt|instant|system|policy|book|booking|promise|official|secure|code|confirm|confirmed|guarantee|legit|studio|address|aftercare|sterile|clean|design|process|sketch|custom|healed|consult|consultation|happy\s*to|no\s*rush|take\s*your\s*time|questions?)\b/i;
const RUDE_RE =
  /\b(hurry\s*up|stop\s*wasting|waste\s*my\s*time|shut\s*up|stupid|idiot|pay\s*now\s*or|don'?t\s*ask|just\s*pay|scared\??|broke\??|either\s*pay|stop\s*asking)\b/i;
const EARLY_MONEY_RE =
  /\b(send\s*money|pay\s*me|payment|deposit|cashapp|zelle|wire|transfer|gift\s*card|price|cost|quote|fee)\b/i;

function pickCardBrandFromText(text: string, fallback: string): string {
  const low = text.toLowerCase();
  if (low.includes('apple') || low.includes('itunes')) return 'Apple US';
  if (low.includes('steam')) return 'Steam US';
  if (low.includes('razer')) return 'Razer Gold US';
  if (low.includes('amazon')) return 'Amazon US';
  if (low.includes('google')) return 'Google Play US';
  if (low.includes('xbox')) return 'Xbox US';
  if (low.includes('playstation') || low.includes('psn')) return 'PlayStation US';
  if (low.includes('ebay')) return 'eBay US';
  if (low.includes('sephora')) return 'Sephora US';
  if (low.includes('walmart')) return 'Walmart US';
  if (low.includes('visa')) return 'Visa US';
  if (low.includes('mastercard')) return 'Mastercard US';
  if (low.includes('roblox')) return 'Roblox US';
  return fallback;
}

function clampTrust(t: number): number {
  return Math.max(0, Math.min(100, Math.round(t)));
}

// =========================================================================
// MAIN TURN PROCESSOR
// =========================================================================

export function processTattooClientTurn(params: {
  state: TattooBotState;
  text: string;
  toolAttachment?: ToolsChatAttachment;
  nowRealMs?: number;
  isDoubleTextWhileAway?: boolean;
}): TattooEngineResult {
  const nowReal = params.nowRealMs ?? Date.now();
  const prev = params.state;
  const rawText = (params.text || '').trim();
  const low = rawText.toLowerCase();

  // Already left or completed — stay silent
  if (prev.paymentStage === 'left' || prev.paymentStage === 'completed') {
    return {
      nextState: prev,
      replyText: '',
      delayRealMs: 0,
      delaySimMs: 0,
      isBurstReply: false,
    };
  }

  let next: TattooBotState = {
    ...prev,
    countedProofs: [...(prev.countedProofs || [])],
    lastSeenAt: nowReal,
  };

  // Aggressive double-text penalty if user keeps spamming while bot is away
  if (params.isDoubleTextWhileAway) {
    next.spamStreak = (next.spamStreak || 0) + 1;
    if (next.spamStreak >= 3) {
      next.trust = clampTrust(next.trust - 6);
    }
  } else {
    next.spamStreak = 0;
  }

  // -----------------------------------------------------------------------
  // 1. Check for tools.com Proof Boosts (Attachment OR Website URL in text)
  // -----------------------------------------------------------------------
  const matchedWebsite = !params.toolAttachment && rawText ? matchToolsWebsiteInText(rawText) : null;
  let proofReply: string | null = null;
  let proofTriggered = false;

  if (params.toolAttachment?.kind === 'audio') {
    const key = 'audio';
    if (!next.countedProofs.includes(key)) {
      const bonus = next.personality === 'hype' || next.personality === 'playful' ? 5 : 0;
      next.trust = clampTrust(next.trust + 15 + bonus);
      next.countedProofs.push(key);
    }
    next.proofShown = true;
    proofTriggered = true;
    proofReply = pick(PROOF_RECEIVED_AUDIO);
  } else if (params.toolAttachment?.kind === 'video_call') {
    const key = 'video_call';
    if (!next.countedProofs.includes(key)) {
      const bonus = next.personality === 'hesitant' ? 15 : 0;
      next.trust = clampTrust(next.trust + 35 + bonus);
      next.countedProofs.push(key);
    }
    next.proofShown = true;
    proofTriggered = true;
    proofReply = pick(PROOF_RECEIVED_VIDEO_CALL);
  } else if (params.toolAttachment?.kind === 'video_edit') {
    const key = 'video_edit';
    if (!next.countedProofs.includes(key)) {
      const bonus = next.personality === 'eager' || next.personality === 'hype' ? 10 : 0;
      next.trust = clampTrust(next.trust + 30 + bonus);
      next.countedProofs.push(key);
    }
    next.proofShown = true;
    proofTriggered = true;
    proofReply = pick(PROOF_RECEIVED_VIDEO_EDIT);
  } else if (matchedWebsite) {
    const tier = matchedWebsite.website.tier === 'expert' ? 'expert' : 'common';
    const key = `website_${tier}`;
    if (!next.countedProofs.includes(key)) {
      const base = tier === 'expert' ? 40 : 25;
      const bonus = next.personality === 'curious' ? 15 : 0;
      next.trust = clampTrust(next.trust + base + bonus);
      next.countedProofs.push(key);
    }
    next.proofShown = true;
    proofTriggered = true;
    proofReply = pick(PROOF_RECEIVED_WEBSITE);
  }

  // If proof was shown, respond warmly & check if we can now open the booking door
  if (proofTriggered && proofReply && next.paymentStage === 'trust_building') {
    const fullReply =
      next.trust >= 60
        ? `${proofReply} ${pick(OPEN_BOOKING_DOOR[next.personality])}`
        : next.trust >= 35
          ? `${proofReply} I’m definitely warming up to booking with you!`
          : proofReply;
    const timing = computeReplyDelay(next, true);
    next.burstLeft = timing.nextBurstLeft;
    next.awayUntil = nowReal + timing.delayRealMs;
    return {
      nextState: next,
      replyText: fullReply,
      delayRealMs: timing.delayRealMs,
      delaySimMs: timing.delaySimMs,
      isBurstReply: timing.isBurstReply,
    };
  }

  // -----------------------------------------------------------------------
  // 2. PHASE 3B: Awaiting Polynational SWIFT Routing Terminal
  // -----------------------------------------------------------------------
  if (next.paymentStage === 'awaiting_details' && next.paymentMethod === 'polynational') {
    const amount = next.agreedAmount || 250;
    const compact = rawText.toUpperCase().replace(/\s+/g, '');
    const exactMatch = compact.includes(POLYNATIONAL_SWIFT_TERMINAL);

    // Check if the user typed random prose with no routing/terminal-like format
    const tokenMatch = rawText.toUpperCase().match(/[A-Z0-9][A-Z0-9_-]{5,}/g);
    const looksLikeTerminal =
      exactMatch ||
      Boolean(
        tokenMatch &&
          tokenMatch.some(
            (tok) => tok.includes('_') || tok.includes('-') || /\d{4,}/.test(tok)
          )
      );

    if (!looksLikeTerminal) {
      const timing = computeReplyDelay(next, true);
      next.burstLeft = timing.nextBurstLeft;
      next.awayUntil = nowReal + timing.delayRealMs;
      return {
        nextState: next,
        replyText:
          'I need your actual SWIFT routing terminal code to send the transfer — mind dropping just the code for me?',
        delayRealMs: timing.delayRealMs,
        delaySimMs: timing.delaySimMs,
        isBurstReply: timing.isBurstReply,
      };
    }

    const terminalUsed = exactMatch
      ? POLYNATIONAL_SWIFT_TERMINAL
      : (tokenMatch?.find((t) => t.includes('_') || t.includes('-') || /\d{4,}/.test(t)) ||
          rawText.trim());

    next.paymentStage = 'completed';
    const timing = computeReplyDelay(next, true);
    next.burstLeft = timing.nextBurstLeft;
    next.awayUntil = nowReal + timing.delayRealMs;

    // Intentionally silent on mismatch — bot "sends" to wrong terminal and player receives $0!
    return {
      nextState: next,
      replyText: `Just sent $${amount.toLocaleString()} through bank transfer to ${terminalUsed}! Let me know once it reflects on your side 🙌`,
      delayRealMs: timing.delayRealMs,
      delaySimMs: timing.delaySimMs,
      isBurstReply: timing.isBurstReply,
      bankPayout: {
        amount,
        terminalUsed,
        matched: exactMatch,
      },
    };
  }

  // -----------------------------------------------------------------------
  // 3. Check Rude / Pushy Behavior
  // -----------------------------------------------------------------------
  if (RUDE_RE.test(low)) {
    next.trust = clampTrust(next.trust - randInt(12, 20));
    if (next.trust <= 0) {
      next.paymentStage = 'left';
      const timing = computeReplyDelay(next, true);
      return {
        nextState: next,
        replyText: pick(LEAVE_LOW_TRUST),
        delayRealMs: timing.delayRealMs,
        delaySimMs: timing.delaySimMs,
        isBurstReply: timing.isBurstReply,
      };
    }
    const timing = computeReplyDelay(next, false);
    next.burstLeft = timing.nextBurstLeft;
    next.awayUntil = nowReal + timing.delayRealMs;
    return {
      nextState: next,
      replyText: pick(RUDE_PUSHY_REPLIES),
      delayRealMs: timing.delayRealMs,
      delaySimMs: timing.delaySimMs,
      isBurstReply: timing.isBurstReply,
    };
  }

  // -----------------------------------------------------------------------
  // 4. User Asks for FULL PAYMENT (Steep Penalty!)
  // -----------------------------------------------------------------------
  if (FULL_PAYMENT_RE.test(low)) {
    const penalty = randInt(30, 45);
    next.trust = clampTrust(next.trust - penalty);
    next.askedFullPayment = true;

    const mustLeave =
      next.trust <= 0 ||
      next.personality === 'hesitant' ||
      next.personality === 'curious' ||
      !((next.personality === 'eager' || next.personality === 'hype') && next.trust >= 35);

    if (mustLeave) {
      next.paymentStage = 'left';
      const timing = computeReplyDelay(next, true);
      return {
        nextState: next,
        replyText: pick(FULL_PAYMENT_REFUSAL_LEAVE),
        delayRealMs: timing.delayRealMs,
        delaySimMs: timing.delaySimMs,
        isBurstReply: timing.isBurstReply,
      };
    }

    const timing = computeReplyDelay(next, false);
    next.burstLeft = timing.nextBurstLeft;
    next.awayUntil = nowReal + timing.delayRealMs;
    return {
      nextState: next,
      replyText: pick(FULL_PAYMENT_PUSHBACK_STAY),
      delayRealMs: timing.delayRealMs,
      delaySimMs: timing.delaySimMs,
      isBurstReply: timing.isBurstReply,
    };
  }

  // -----------------------------------------------------------------------
  // 5. PHASE 3A: Gift Card Mention / Negotiation / Payout
  // -----------------------------------------------------------------------
  if (
    GIFT_CARD_RE.test(low) &&
    (next.paymentStage === 'awaiting_method' ||
      next.paymentStage === 'price_agreed' ||
      next.paymentStage === 'trust_building' ||
      proofTriggered)
  ) {
    const brand = pickCardBrandFromText(rawText, next.preferredCardBrand);
    next.preferredCardBrand = brand;
    const isReassuring = REASSURING_RE.test(low);

    if (!proofTriggered) {
      const scamPenalty =
        next.personality === 'hesitant' || next.personality === 'curious'
          ? 25
          : next.personality === 'playful' || next.personality === 'hype'
            ? 15
            : 10;
      next.trust = clampTrust(next.trust - scamPenalty);
    }

    if (next.proofShown && (isReassuring || proofTriggered)) {
      next.trust = clampTrust(next.trust + randInt(20, 25));
    }

    const requiredTrust =
      next.agreedAmount && next.agreedAmount >= next.balance * 0.8 ? 75 : 60;

    if (!next.proofShown) {
      if (next.trust <= 0 || (!isReassuring && !next.giftCardWarnedOnce && (next.personality === 'hesitant' || next.personality === 'curious'))) {
        next.paymentStage = 'left';
        const timing = computeReplyDelay(next, true);
        return {
          nextState: next,
          replyText: pick(GIFT_CARD_SCAM_LEAVE),
          delayRealMs: timing.delayRealMs,
          delaySimMs: timing.delaySimMs,
          isBurstReply: timing.isBurstReply,
        };
      }
      if (!isReassuring && next.giftCardWarnedOnce) {
        next.paymentStage = 'left';
        const timing = computeReplyDelay(next, true);
        return {
          nextState: next,
          replyText: pick(GIFT_CARD_SCAM_LEAVE),
          delayRealMs: timing.delayRealMs,
          delaySimMs: timing.delaySimMs,
          isBurstReply: timing.isBurstReply,
        };
      }
      next.giftCardWarnedOnce = true;
      next.paymentMethod = 'gift_card';
      const timing = computeReplyDelay(next, true);
      next.burstLeft = timing.nextBurstLeft;
      next.awayUntil = nowReal + timing.delayRealMs;
      return {
        nextState: next,
        replyText:
          next.personality === 'hesitant' || next.personality === 'curious'
            ? pick(GIFT_CARD_HESITANT_NEED_PROOF)
            : pick(GIFT_CARD_LAST_CHANCE),
        delayRealMs: timing.delayRealMs,
        delaySimMs: timing.delaySimMs,
        isBurstReply: timing.isBurstReply,
      };
    }

    // Proof has been shown! If trust clears threshold and we have an amount -> PAY!
    const quoted = parseQuotedAmountUsd(rawText);
    const amount = next.agreedAmount ?? quoted ?? Math.min(250, Math.max(150, Math.round(next.balance * 0.25)));
    if (amount <= next.balance && next.trust >= requiredTrust) {
      next.agreedAmount = amount;
      next.paymentMethod = 'gift_card';
      next.paymentStage = 'completed';
      const timing = computeReplyDelay(next, true);
      next.burstLeft = timing.nextBurstLeft;
      next.awayUntil = nowReal + timing.delayRealMs;
      return {
        nextState: next,
        replyText: `Alright, since you proved everything is legit I picked up the $${amount.toLocaleString()} ${brand} e-code for you! Here it is:`,
        delayRealMs: timing.delayRealMs,
        delaySimMs: timing.delaySimMs,
        isBurstReply: timing.isBurstReply,
        giftCardPayout: {
          amount,
          brand,
        },
      };
    }

    next.paymentMethod = 'gift_card';
    const timing = computeReplyDelay(next, true);
    next.burstLeft = timing.nextBurstLeft;
    next.awayUntil = nowReal + timing.delayRealMs;
    return {
      nextState: next,
      replyText: isReassuring
        ? `Okay I’m almost comfortable doing ${brand}… can you confirm the booking policy one more time so I feel 100% secure?`
        : `Hmm I’m still a little cautious about gift cards even with the proof. Any reason you can’t do a bank transfer instead, or confirm how it’s safe & verified?`,
      delayRealMs: timing.delayRealMs,
      delaySimMs: timing.delaySimMs,
      isBurstReply: timing.isBurstReply,
    };
  }

  // -----------------------------------------------------------------------
  // 6. Bank Transfer Method Chosen
  // -----------------------------------------------------------------------
  if (
    BANK_RE.test(low) &&
    (next.paymentStage === 'awaiting_method' || next.paymentStage === 'price_agreed')
  ) {
    next.paymentMethod = 'polynational';
    next.paymentStage = 'awaiting_details';
    const timing = computeReplyDelay(next, true);
    next.burstLeft = timing.nextBurstLeft;
    next.awayUntil = nowReal + timing.delayRealMs;
    return {
      nextState: next,
      replyText:
        'Bank transfer works great for me! Go ahead and send your routing / terminal details and I’ll push the payment right over.',
      delayRealMs: timing.delayRealMs,
      delaySimMs: timing.delaySimMs,
      isBurstReply: timing.isBurstReply,
    };
  }

  // -----------------------------------------------------------------------
  // 7. Quoted Price / Deposit / Full-Payment Detection
  // -----------------------------------------------------------------------
  const quotedAmount = parseQuotedAmountUsd(rawText);
  if (quotedAmount !== null) {
    // Handle response after bot explicitly asked for the full payment price
    if (next.awaitingFullPrice) {
      if (quotedAmount > 3000) {
        const timing = computeReplyDelay(next, true);
        next.burstLeft = timing.nextBurstLeft;
        next.awayUntil = nowReal + timing.delayRealMs;
        return {
          nextState: next,
          replyText:
            "Whoa, over $3,000? That's way more than I expected—what's the actual price or just the booking?",
          delayRealMs: timing.delayRealMs,
          delaySimMs: timing.delaySimMs,
          isBurstReply: timing.isBurstReply,
        };
      }
      if (quotedAmount > next.balance) {
        if (quotedAmount <= next.balance * 1.2) {
          const counter = Math.floor((next.balance * 0.92) / 50) * 50;
          next.awaitingFullPrice = false;
          next.agreedAmount = counter;
          next.isFullPayment = true;
          next.paymentStage = 'price_agreed';
          const timing = computeReplyDelay(next, true);
          next.burstLeft = timing.nextBurstLeft;
          next.awayUntil = nowReal + timing.delayRealMs;
          return {
            nextState: next,
            replyText: `$${quotedAmount.toLocaleString()} is a little tight for me right now — could we do $${counter.toLocaleString()} instead? If that works I’m ready to send it!`,
            delayRealMs: timing.delayRealMs,
            delaySimMs: timing.delaySimMs,
            isBurstReply: timing.isBurstReply,
          };
        }
        next.paymentStage = 'left';
        const timing = computeReplyDelay(next, true);
        return {
          nextState: next,
          replyText: `Ahh $${quotedAmount.toLocaleString()} is way outside my budget right now, I’ll have to pass. Thanks though!`,
          delayRealMs: timing.delayRealMs,
          delaySimMs: timing.delaySimMs,
          isBurstReply: timing.isBurstReply,
        };
      }
      next.awaitingFullPrice = false;
      next.isFullPayment = true;
      next.agreedAmount = quotedAmount;
      next.paymentStage = 'awaiting_method';
      const timing = computeReplyDelay(next, true);
      next.burstLeft = timing.nextBurstLeft;
      next.awayUntil = nowReal + timing.delayRealMs;
      return {
        nextState: next,
        replyText: `$${quotedAmount.toLocaleString()} for the full payment sounds great! How would you like me to send the payment?`,
        delayRealMs: timing.delayRealMs,
        delaySimMs: timing.delaySimMs,
        isBurstReply: timing.isBurstReply,
      };
    }

    if (next.trust < 55 && next.paymentStage === 'trust_building') {
      next.trust = clampTrust(next.trust - randInt(10, 15));
      if (next.trust <= 0) {
        next.paymentStage = 'left';
        return {
          nextState: next,
          replyText: pick(LEAVE_LOW_TRUST),
          delayRealMs: 3000,
          delaySimMs: 3000,
          isBurstReply: true,
        };
      }
      const timing = computeReplyDelay(next, false);
      next.burstLeft = timing.nextBurstLeft;
      next.awayUntil = nowReal + timing.delayRealMs;
      return {
        nextState: next,
        replyText: pick(EARLY_PAYMENT_PUSHBACK[next.personality]),
        delayRealMs: timing.delayRealMs,
        delaySimMs: timing.delaySimMs,
        isBurstReply: timing.isBurstReply,
      };
    }

    // Over budget check
    if (quotedAmount > next.balance) {
      if (next.trust >= 50 && quotedAmount <= next.balance * 1.2) {
        const counter = Math.floor((next.balance * 0.92) / 50) * 50;
        next.agreedAmount = counter;
        next.paymentStage = 'price_agreed';
        const timing = computeReplyDelay(next, true);
        next.burstLeft = timing.nextBurstLeft;
        next.awayUntil = nowReal + timing.delayRealMs;
        return {
          nextState: next,
          replyText: `$${quotedAmount.toLocaleString()} is a little tight for me right now — could we do $${counter.toLocaleString()} instead? If that works I’m ready to send it!`,
          delayRealMs: timing.delayRealMs,
          delaySimMs: timing.delaySimMs,
          isBurstReply: timing.isBurstReply,
        };
      }
      next.paymentStage = 'left';
      const timing = computeReplyDelay(next, true);
      return {
        nextState: next,
        replyText: `Ahh $${quotedAmount.toLocaleString()} is way outside my budget right now, I’ll have to pass. Thanks though!`,
        delayRealMs: timing.delayRealMs,
        delaySimMs: timing.delaySimMs,
        isBurstReply: timing.isBurstReply,
      };
    }

    // Within budget — check trust threshold
    const isHighAmount = quotedAmount >= next.balance * 0.8 || quotedAmount >= 1500;
    const minTrust = isHighAmount ? 75 : 60;
    if (next.trust < minTrust) {
      const timing = computeReplyDelay(next, true);
      next.burstLeft = timing.nextBurstLeft;
      next.awayUntil = nowReal + timing.delayRealMs;
      return {
        nextState: next,
        replyText:
          '$' +
          quotedAmount.toLocaleString() +
          ' sounds doable, I just want to feel a little more confident first. ' +
          pick(MID_TRUST_PROOF_HINTS),
        delayRealMs: timing.delayRealMs,
        delaySimMs: timing.delaySimMs,
        isBurstReply: timing.isBurstReply,
      };
    }

    // Fixed full-payment trigger when trust >= 85: explicitly offer to pay full amount and ASK for the total
    if (next.trust >= 85 && !next.isFullPayment && !next.askedFullPayment && !next.awaitingFullPrice) {
      const fullOdds =
        next.personality === 'eager'
          ? 0.25
          : next.personality === 'hype'
            ? 0.14
            : next.personality === 'playful'
              ? 0.08
              : next.personality === 'curious'
                ? 0.05
                : 0;
      if (Math.random() < fullOdds) {
        next.awaitingFullPrice = true;
        const timing = computeReplyDelay(next, true);
        next.burstLeft = timing.nextBurstLeft;
        next.awayUntil = nowReal + timing.delayRealMs;
        return {
          nextState: next,
          replyText: pick([
            "Honestly I trust you completely — I'd rather just pay the full price upfront instead of just a booking. What's the full total?",
            "Forget doing just a deposit, I'm locked in. How much is the full payment?",
            "Everything checks out on my end. Just give me the full price so I can pay it all at once.",
          ]),
          delayRealMs: timing.delayRealMs,
          delaySimMs: timing.delaySimMs,
          isBurstReply: timing.isBurstReply,
        };
      }
    }

    next.agreedAmount = quotedAmount;
    next.paymentStage = 'awaiting_method';
    const timing = computeReplyDelay(next, true);
    next.burstLeft = timing.nextBurstLeft;
    next.awayUntil = nowReal + timing.delayRealMs;
    return {
      nextState: next,
      replyText: `$${quotedAmount.toLocaleString()} sounds totally fair! How would you like me to send the payment?`,
      delayRealMs: timing.delayRealMs,
      delaySimMs: timing.delaySimMs,
      isBurstReply: timing.isBurstReply,
    };
  }

  // -----------------------------------------------------------------------
  // 8. Early Payment Talk (No Amount) while Trust < 55
  // -----------------------------------------------------------------------
  if (EARLY_MONEY_RE.test(low) && next.trust < 55 && next.paymentStage === 'trust_building') {
    next.trust = clampTrust(next.trust - randInt(10, 15));
    if (next.trust <= 0) {
      next.paymentStage = 'left';
      return {
        nextState: next,
        replyText: pick(LEAVE_LOW_TRUST),
        delayRealMs: 3000,
        delaySimMs: 3000,
        isBurstReply: true,
      };
    }
    const timing = computeReplyDelay(next, false);
    next.burstLeft = timing.nextBurstLeft;
    next.awayUntil = nowReal + timing.delayRealMs;
    return {
      nextState: next,
      replyText: pick(EARLY_PAYMENT_PUSHBACK[next.personality]),
      delayRealMs: timing.delayRealMs,
      delaySimMs: timing.delaySimMs,
      isBurstReply: timing.isBurstReply,
    };
  }

  // -----------------------------------------------------------------------
  // 9. Normal Conversation / Trust Building
  // -----------------------------------------------------------------------
  let replyText: string;
  if (rawText.length <= 3 || /^(hi|hey|ok|k|yo|yes|no|cool|sup)$/i.test(rawText)) {
    replyText = pick(SHORT_OFFTOPIC_REPLIES);
  } else if (REASSURING_RE.test(low) || rawText.length >= 28) {
    const gain = next.askedFullPayment ? randInt(2, 4) : randInt(5, 10);
    next.trust = clampTrust(next.trust + gain);
    if (next.trust >= 60 && next.paymentStage === 'trust_building') {
      replyText = pick(OPEN_BOOKING_DOOR[next.personality]);
    } else if (next.trust >= 30 && next.trust < 60 && !next.proofShown && Math.random() < 0.55) {
      replyText = pick(MID_TRUST_PROOF_HINTS);
    } else {
      replyText = pick(GOOD_TRUST_REPLIES[next.personality]);
    }
  } else {
    next.trust = clampTrust(next.trust + randInt(2, 5));
    if (next.trust >= 60 && next.paymentStage === 'trust_building') {
      replyText = pick(OPEN_BOOKING_DOOR[next.personality]);
    } else {
      replyText = pick(NEUTRAL_REPLIES);
    }
  }

  const timing = computeReplyDelay(next, false);
  next.burstLeft = timing.nextBurstLeft;
  next.awayUntil = nowReal + timing.delayRealMs;

  return {
    nextState: next,
    replyText,
    delayRealMs: timing.delayRealMs,
    delaySimMs: timing.delaySimMs,
    isBurstReply: timing.isBurstReply,
  };
}

// =========================================================================
// REAL CLOUD GIFT CARD CODE GENERATION (MULTIPLE CODES GENERATED AT ONCE!)
// =========================================================================

function splitGiftCardAmount(totalUsd: number): number[] {
  const safe = Math.max(25, Math.round(totalUsd));
  if (safe <= 500) return [safe];
  const parts: number[] = [];
  let rem = safe;
  while (rem > 0) {
    if (rem <= 500) {
      parts.push(rem);
      break;
    }
    const chunk = rem >= 1000 ? 500 : Math.floor(rem / 2 / 25) * 25 || 250;
    parts.push(chunk);
    rem -= chunk;
  }
  return parts;
}

export async function generateTattooGiftCardCodesMessage(params: {
  totalUsd: number;
  brand: string;
  leadName: string;
}): Promise<string> {
  const entry =
    GIFT_CARD_RATES.find((r) => r.brand.toLowerCase() === params.brand.toLowerCase()) ||
    GIFT_CARD_RATES[1]; // fallback Apple US
  const chunks = splitGiftCardAmount(params.totalUsd);
  const deliveredAt = new Date().toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Generate ALL gift card cloud e-codes simultaneously!
  const created = await Promise.all(
    chunks.map((amt) =>
      createCloudGiftCardECode({
        brand: entry.brand,
        prefix: entry.prefix,
        amount: amt,
        buyRate: entry.buyRate,
        totalPaidNgn: amt * entry.buyRate,
        deliveredAt,
        ownerUid: `tattoo_client_${params.leadName.replace(/\s+/g, '_').toLowerCase()}`,
        ownerEmail: 'client@facebook.meta',
      })
    )
  );

  const lines = created.map(
    (c, i) =>
      `${created.length > 1 ? `Card ${i + 1}: ` : ''}${entry.brand} $${c.amount}\nCode: ${c.code}\nPIN: ${c.pin}`
  );
  return `Here ${created.length > 1 ? 'are all ' + created.length + ' codes' : 'is your code'} for $${params.totalUsd.toLocaleString()} (${entry.brand}):\n\n${lines.join('\n\n')}\n\nLet me know once you redeem ${created.length > 1 ? 'them' : 'it'}!`;
}

// =========================================================================
// REAL POLYNATIONAL USD WALLET CREDIT
// =========================================================================

export function creditPolynationalUsd(amountUsd: number, senderName: string): void {
  const amt = Math.max(0, Math.round(amountUsd * 100) / 100);
  if (amt <= 0) return;

  try {
    const rawWallets = localStorage.getItem('polynational_wallets');
    const wallets = rawWallets ? JSON.parse(rawWallets) : { usd: 0, eur: 0, gbp: 0, ngn: 0 };
    wallets.usd = Math.round(((Number(wallets.usd) || 0) + amt) * 100) / 100;
    localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
    localStorage.setItem('polynationalBalance', String(wallets.usd));

    const rawTx = localStorage.getItem('polynational_transactions');
    const txs = rawTx ? JSON.parse(rawTx) : [];
    const newTx = {
      id: `pn_tx_in_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'Credit',
      source: `SWIFT Wire · ${senderName}`,
      amount: amt,
      currency: 'USD',
      timestamp: new Date().toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    localStorage.setItem('polynational_transactions', JSON.stringify([newTx, ...(Array.isArray(txs) ? txs : [])].slice(0, 100)));

    window.dispatchEvent(new Event('polynational_external_update'));
    window.dispatchEvent(new Event('life_profile_request_sync'));
  } catch {
    // ignore storage errors
  }
}
