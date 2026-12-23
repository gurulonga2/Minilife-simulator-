import { XPost, XPremiumTierId } from './x';

interface ForYouAuthor {
  name: string;
  username: string;
  color: string;
  tier: XPremiumTierId | null;
}

const AVATAR_COLORS = [
  '#1D9BF0',
  '#059669',
  '#E11D48',
  '#7C3AED',
  '#D97706',
  '#0891B2',
  '#2563EB',
  '#DB2777',
  '#16A34A',
  '#4F46E5',
  '#EA580C',
  '#0D9488',
  '#9333EA',
  '#0284C7',
  '#BE185D',
  '#65A30D',
  '#CA8A04',
  '#475569',
];

const FIRST_NAMES = [
  'Aarav', 'Adaeze', 'Alex', 'Amina', 'Andres', 'Aria', 'Bola', 'Brandon', 'Camila', 'Carlos',
  'Chidi', 'Chloe', 'Damilola', 'Daniel', 'David', 'Dev', 'Elena', 'Elijah', 'Emeka', 'Emma',
  'Ethan', 'Fatima', 'Femi', 'Gabriel', 'Grace', 'Hana', 'Hannah', 'Hassan', 'Ibrahim', 'Isabella',
  'Jack', 'Jade', 'James', 'Jasmine', 'Jayden', 'Jordan', 'Kabir', 'Kai', 'Kemi', 'Kenji',
  'Kofi', 'Kwame', 'Layla', 'Leo', 'Liam', 'Lucas', 'Maya', 'Mateo', 'Mei', 'Mia',
  'Mina', 'Mohammed', 'Nadia', 'Nathan', 'Ngozi', 'Noah', 'Nora', 'Obinna', 'Oliver', 'Olivia',
  'Omar', 'Owen', 'Priya', 'Rafael', 'Rohan', 'Rukayat', 'Ryan', 'Samira', 'Samuel', 'Sana',
  'Seyi', 'Sienna', 'Sofia', 'Sora', 'Tariq', 'Tolu', 'Tunde', 'Uche', 'Valentina', 'Victor',
  'Yemi', 'Yuki', 'Zainab', 'Zara', 'Zoe', 'Marcus', 'Claire', 'Dylan', 'Aisha', 'Kieran',
];

const LAST_NAMES = [
  'Adebayo', 'Adeola', 'Adeyemi', 'Alvarez', 'Andersen', 'Balogun', 'Bello', 'Bennett', 'Bhatia', 'Brooks',
  'Campbell', 'Carter', 'Castillo', 'Chambers', 'Chen', 'Chukwu', 'Clarke', 'Coleman', 'Collins', 'Cooper',
  'Cruz', 'Danjuma', 'Das', 'Davis', 'Delgado', 'Dias', 'Edwards', 'Eze', 'Fashola', 'Fernandez',
  'Flores', 'Foster', 'Garcia', 'Gomez', 'Grant', 'Gray', 'Gupta', 'Hall', 'Hancock', 'Harris',
  'Hayes', 'Henderson', 'Hernandez', 'Howard', 'Hughes', 'Ibrahim', 'Ito', 'James', 'Jenkins', 'Jensen',
  'Johnson', 'Jones', 'Kalu', 'Kapoor', 'Kelly', 'Khan', 'Kim', 'King', 'Kumar', 'Lawal',
  'Lee', 'Lewis', 'Lin', 'Lopez', 'Maiti', 'Malik', 'Martin', 'Martinez', 'Mensah', 'Miller',
  'Mitchell', 'Moore', 'Morales', 'Morgan', 'Morris', 'Musa', 'Nakamura', 'Nelson', 'Nguyen', 'Nwosu',
  'Obi', 'Ogunleye', 'Okafor', 'Okonkwo', 'Osei', 'Park', 'Patel', 'Perez', 'Phillips', 'Price',
  'Ramirez', 'Rao', 'Reed', 'Reyes', 'Rivera', 'Roberts', 'Robinson', 'Ross', 'Sato', 'Scott',
  'Shah', 'Sharma', 'Silva', 'Singh', 'Smith', 'Stewart', 'Tanaka', 'Taylor', 'Thomas', 'Torres',
  'Turner', 'Uche', 'Vargas', 'Verma', 'Walker', 'Ward', 'Watson', 'White', 'Williams', 'Wilson',
];

const HANDLE_SUFFIXES = [
  '', '_hq', '_dev', 'io', 'daily', '_ng', 'ai', '_fx', 'builds', 'labs',
  'tv', '_x', 'writes', 'notes', 'club', 'studio', 'capital', 'world', 'live', 'media',
];

const TECH_TWEETS = [
  'Shipped a 40% latency drop tonight just by deleting two unnecessary abstraction layers. Simplicity always wins in production.',
  'Unpopular engineering take: most teams do not need microservices. A clean modular monolith with fast SQL queries will carry you past 1M users.',
  'Watching indie devs build full SaaS products solo over a single weekend in 2026 still blows my mind.',
  'Dark mode is great until someone picks pure #000000 with harsh neon cyan text at 2 AM. Subtle zinc contrast > everything.',
  'Hot take: Great typography and snappy 60fps micro-interactions matter more to user retention than half the items on your roadmap.',
  'Just spent 3 hours debugging a race condition that turned out to be a single missing dependency in a cleanup hook. Classic.',
  'Local-first web apps that load in under 50ms feel like magic compared to bloated spinning loaders.',
  'If your onboarding flow asks for 12 fields before showing any value, you are donating half your signups to your competitors.',
  'Mobile-first UX rule: if I cannot hit the primary action comfortably with one thumb, redesign the screen.',
  'TypeScript strict mode saved me from shipping four subtle null bugs before lunch today.',
  'Every great product starts as a scrappy tool someone built to scratch their own daily itch.',
  'Reminder to founders: talk to five real users this week before writing another line of speculative code.',
  'Battery efficiency on modern flagship silicon is genuinely wild. Two full days of heavy screen time without hunting for an outlet.',
  'Nothing beats the dopamine rush of deleting 1,400 lines of legacy code and watching all tests turn green.',
  'Design systems are not about locking creativity down; they are about never wasting 40 minutes debating button border-radius again.',
  'The gap between an idea in your notes app and a live URL has never been smaller. Ship it messy, polish it live.',
  'Real-time cross-device sync without manual refresh buttons should be the baseline expectation for every app now.',
  'Good documentation is a love letter to your future self six months from now.',
  'AI coding copilots are incredible, but reading stack traces and understanding system architecture still separates seniors from everyone else.',
  'Just tested a prototype on a real phone screen instead of desktop DevTools — caught three overflow bugs in ten seconds.',
];

const CRYPTO_FINANCE_TWEETS = [
  'Market structure right now is pure patience vs leverage. Spot holders sleeping peacefully while 50x longs get wicked every 4 hours.',
  'Rule #1 of personal finance: automate your savings on payday before lifestyle creep even knows the money landed.',
  'Instant NGN bank transfers and digital wallets have completely spoiled us — waiting 3 business days for a legacy wire feels prehistoric.',
  'Everyone looks like a macro genius in a bull run. Risk management only shows up when the chart prints a -18% candle.',
  'On-chain stablecoin volume keeps quietly hitting new highs for cross-border freelancers and remote agencies.',
  'Unpopular finance opinion: tracking every single small expense beats chasing random 10x tips from strangers online.',
  'Watching BTC hold weekly support while funding resets neutral is textbook healthy consolidation.',
  'Compound interest feels painfully slow in year one and completely unfair by year seven. Stay in the game.',
  'Cash flow buys you peace of mind. Equity builds long-term freedom. Build both.',
  'Reminder: never confuse a viral screenshot of unrealized PnL with actual realized profit in the bank.',
  'Fintech builders across Lagos, Nairobi, and London are quietly solving cross-border remittance faster than legacy banks ever will.',
  'Your emergency fund is not "idle money losing to inflation" — it is insurance that stops you from selling great assets at the worst time.',
  'Layer-2 gas fees dropping under a fraction of a cent finally makes micro-payments practical for everyday apps.',
  'The best investment you can make in your twenties is still high-leverage skills and a reliable network of builders.',
  'Volume precedes price. Always watch liquidity, not just social media hype.',
  'Diversification protects wealth; focused conviction builds it. Knowing which phase you are in changes everything.',
  'Zero-fee peer-to-peer transfers are table stakes now. The real battle in digital banking is reliability and instant customer support.',
  'Taking 20% profit on the way up never made anyone go broke.',
  'Macro calendar is packed this week — expect choppy wicks around CPI before the real directional move.',
  'Build multiple streams of income, not multiple streams of stress.',
];

const LIFESTYLE_TWEETS = [
  'Morning walk + iced black coffee + 90 minutes of deep work before checking notifications. Literally a cheat code for mood and output.',
  'Drink water, stretch your neck, unclench your jaw, and drop your shoulders. You were definitely hunched over your phone.',
  'Switched my phone to grayscale after 10 PM last week and my sleep quality jumped immediately.',
  'There is something deeply healing about a clean desk, fresh sheets, and zero unread tasks on a Sunday evening.',
  'Consistency looks boring on Tuesday afternoon and looks like overnight luck twelve months later.',
  'Booked a last-minute weekend trip with zero itinerary — just good food, ocean air, and long walks.',
  'Lifting weights 4x a week does more for my mental clarity than any productivity app I have ever downloaded.',
  'Protect your quiet mornings. Once the inbox opens, everyone else gets to vote on your priorities.',
  'Learning to cook three restaurant-level meals at home will save you a small fortune every single year.',
  'You do not need a 5 AM cold plunge routine to succeed. You just need 8 hours of sleep and 4 focused hours daily.',
  'Rain hitting the window while lo-fi beats play in the background hits different when your work for the day is already done.',
  'Friendly reminder that saying "no" politely without a three-paragraph excuse is a superpower.',
  'Just hit a new personal best on my 5K run. Six months ago I could barely jog ten minutes straight.',
  'Surrounding yourself with people who genuinely celebrate your wins changes your entire trajectory.',
  'Unplugging for 24 hours makes you realize how much artificial urgency we invent online.',
  'Freshly grilled suya and cold pineapple juice after a long Friday is elite tier recovery.',
  'Small daily habits compound quietly until one day you barely recognize your old limits.',
  'Take more photos of ordinary days with people you love — those become the favorites years later.',
  'Travel tip: always pack half the clothes you think you need and twice the patience.',
  'Peace of mind is officially my favorite luxury item.',
];

const ENTERTAINMENT_SPORTS_TWEETS = [
  'That 89th-minute top-bins winner just woke up the entire neighborhood. Football really is the greatest scriptwriter on earth.',
  'Afrobeats producers are operating on a completely different planet right now — the percussion layering on these new tracks is insane.',
  'Rewatching classic sci-fi thrillers from the 2010s and realizing practical effects still age 10x better than rushed CGI.',
  'Late-night playoff basketball going into double overtime is pure cinema. Sleep can wait.',
  'Need a new binge-worthy limited series with zero filler episodes. Drop your top recommendation below.',
  'Why do 90-minute movies feel so much tighter and more memorable than bloated 3-hour epics lately?',
  'Just finished a 40-hour story-driven RPG and now I am staring at the credits feeling emotionally homeless.',
  'Live concerts with a full band and horns will always clear lip-synced stadium tours.',
  'That plot twist in episode 7 genuinely had me pausing the screen for two full minutes to process what just happened.',
  'Unpopular sports take: tactical midfielders who control tempo deserve way more Ballon d’Or respect than stat-padders.',
  'Nothing unites a group chat faster than a controversial referee decision in stoppage time.',
  'Soundtrack design can turn a 7/10 movie scene into an unforgettable 10/10 moment.',
  'Indie games made by 6-person studios are quietly outshining $200M AAA releases all year.',
  'Weekend formula: good playlist, fresh kicks, Premier League afternoon kickoff, and zero meetings.',
  'Still thinking about how iconic early-2000s cinema trailers used to be without spoiling the entire third act.',
  'A tight 10-track album with zero skips beats a 28-track streaming playlist every single time.',
  'Whoever edited that championship hype reel deserves an immediate raise.',
  'Hot take: watching a great comedy in a packed theater is still undefeated.',
  'Champions League nights under floodlights have an atmosphere nothing else in sports can replicate.',
  'Just discovered an underrated jazz-fusion vinyl set and it has been on repeat all afternoon.',
];

const BUSINESS_CREATOR_TWEETS = [
  'Distribution beats perfection. The best product nobody hears about loses to a good product people talk about daily.',
  'Ran a targeted X Ads campaign with a super clear hook and direct DM handoff — best cost-per-lead we have seen all quarter.',
  'Your first 50 posts will feel like shouting into the void. Post #51 through #200 is where the algorithm finally learns your voice.',
  'Clear pricing, fast replies, and zero friction will beat a fancy pitch deck nine times out of ten.',
  'Stop writing generic corporate copy. Write like a smart friend explaining something exciting over lunch.',
  'Customer support is secretly your highest-ROI marketing channel. Solve one person’s issue fast and they tell ten friends.',
  'A single crisp 15-second product demo clip outperforms a 1,200-word feature list every time.',
  'Creators who own a direct relationship with their audience (WhatsApp, email, community) are completely algorithm-proof.',
  'Great brands do not chase everyone — they become unmistakable to the exact audience they serve.',
  'Speed of execution is the ultimate unfair advantage for small teams.',
  'Pro tip for freelancers: always send a 2-minute Loom walkthrough with your proposal. Your close rate will skyrocket.',
  'Case studies with real before-and-after numbers convert better than any clever slogan.',
  'Good branding makes people click. Great product experience makes them stay and refer.',
  'Focus on solving one painful problem extraordinarily well before expanding into five mediocre offerings.',
  'Every successful business looks obvious in hindsight and terrifying on day one.',
  'The best networking strategy is simply doing public work so good that interesting people DM you first.',
  'Always follow up once politely. Half of all deals die purely because nobody sent the second message.',
  'Your headline has one job: earn the next sentence. Keep it punchy.',
  'Margins matter more than vanity revenue screenshots. Know your numbers cold.',
  'Build in public, share honest lessons, and watch trust compound faster than ad spend ever could.',
];

const ALL_TWEET_TEMPLATES = [
  ...TECH_TWEETS,
  ...CRYPTO_FINANCE_TWEETS,
  ...LIFESTYLE_TWEETS,
  ...ENTERTAINMENT_SPORTS_TWEETS,
  ...BUSINESS_CREATOR_TWEETS,
];

const DYNAMIC_CLOSERS = [
  '',
  '',
  '',
  ' Thoughts?',
  ' Agree or disagree?',
  ' Bookmarking this mindset.',
  ' Learned this the hard way.',
  ' Who else feels this?',
  ' Drop your take below.',
  ' 100% truth.',
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateAuthor(usedHandles: Set<string>): ForYouAuthor {
  let name = '';
  let username = '';
  for (let attempt = 0; attempt < 40; attempt++) {
    const first = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    name = `${first} ${last}`;
    const suffix = HANDLE_SUFFIXES[Math.floor(Math.random() * HANDLE_SUFFIXES.length)];
    const base = `${first.toLowerCase()}${Math.random() < 0.5 ? '_' : ''}${last.toLowerCase()}${suffix}`;
    const candidate = usedHandles.has(base)
      ? `${base}${Math.floor(10 + Math.random() * 89)}`
      : base;
    if (!usedHandles.has(candidate)) {
      username = candidate;
      break;
    }
  }
  if (!username) {
    username = `creator_${Math.floor(10000 + Math.random() * 89999)}`;
  }
  usedHandles.add(username);

  const tierRoll = Math.random();
  const tier: XPremiumTierId | null =
    tierRoll < 0.06 ? 'ultra' : tierRoll < 0.16 ? 'super' : tierRoll < 0.42 ? 'premium' : null;

  return {
    name,
    username,
    color: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    tier,
  };
}

function generateRealisticMetrics(): {
  viewsCount: number;
  likesCount: number;
  repostsCount: number;
  repliesCount: number;
  bookmarksCount: number;
} {
  const roll = Math.random();
  let viewsCount: number;
  if (roll < 0.45) {
    // Everyday engaging tweet: 800 – 18K views
    viewsCount = Math.floor(800 + Math.random() * 17200);
  } else if (roll < 0.82) {
    // Trending niche tweet: 18K – 180K views
    viewsCount = Math.floor(18000 + Math.random() * 162000);
  } else if (roll < 0.96) {
    // High-traction viral tweet: 180K – 950K views
    viewsCount = Math.floor(180000 + Math.random() * 770000);
  } else {
    // Mega-viral banger: 950K – 3.4M views
    viewsCount = Math.floor(950000 + Math.random() * 2450000);
  }

  const likeRate = 0.015 + Math.random() * 0.055;
  const likesCount = Math.max(4, Math.round(viewsCount * likeRate));
  const repostsCount = Math.max(1, Math.round(likesCount * (0.08 + Math.random() * 0.22)));
  const repliesCount = Math.max(1, Math.round(likesCount * (0.03 + Math.random() * 0.12)));
  const bookmarksCount = Math.max(1, Math.round(likesCount * (0.06 + Math.random() * 0.18)));

  return { viewsCount, likesCount, repostsCount, repliesCount, bookmarksCount };
}

export function generateForYouBatch(nowMs: number, count = 100): XPost[] {
  const shuffledTexts = shuffleArray(ALL_TWEET_TEMPLATES);
  const usedHandles = new Set<string>();
  const batchId = `${nowMs}_${Math.random().toString(36).slice(2, 6)}`;
  const posts: XPost[] = [];

  for (let i = 0; i < count; i++) {
    const author = generateAuthor(usedHandles);
    const baseText = shuffledTexts[i % shuffledTexts.length];
    const closer = DYNAMIC_CLOSERS[Math.floor(Math.random() * DYNAMIC_CLOSERS.length)];
    const content =
      closer && !baseText.endsWith('?') && Math.random() < 0.35
        ? `${baseText}${closer}`
        : baseText;

    // Spread timestamps organically from 1 minute ago up to 18 hours ago
    const ageMs =
      i < 12
        ? Math.floor((1 + Math.random() * 25) * 60_000)
        : i < 45
        ? Math.floor((25 + Math.random() * 210) * 60_000)
        : Math.floor((3.5 + Math.random() * 15) * 3_600_000);

    const metrics = generateRealisticMetrics();

    posts.push({
      id: `x_fy_${batchId}_${i}`,
      authorId: `fy_author_${author.username}`,
      authorName: author.name,
      authorUsername: author.username,
      authorAvatarId: null,
      authorAvatarUrl: `https://i.pravatar.cc/150?u=${encodeURIComponent(author.username)}`,
      authorAvatarColor: author.color,
      authorPremiumTier: author.tier,
      content,
      createdAt: Math.max(0, nowMs - ageMs),
      likesCount: metrics.likesCount,
      repostsCount: metrics.repostsCount,
      repliesCount: metrics.repliesCount,
      viewsCount: metrics.viewsCount,
      bookmarksCount: metrics.bookmarksCount,
      likedByUser: false,
      repostedByUser: false,
      bookmarkedByUser: false,
      isUserPost: false,
    });
  }

  // Sort organically so freshest & most engaging posts blend naturally at top
  return posts.sort((a, b) => b.createdAt - a.createdAt);
}
