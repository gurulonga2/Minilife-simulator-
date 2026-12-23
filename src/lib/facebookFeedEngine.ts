import { FollowedFacebookCreator } from './facebook';

export interface FacebookPostVisualCard {
  kind: 'status-gradient' | 'editorial-photo' | 'split-collage' | 'reel-preview';
  gradient: string;
  accentColor: string;
  headline?: string;
  subline?: string;
  badgeText?: string;
  photoUrls?: string[];
  extraCount?: number;
  durationLabel?: string;
  viewsCount?: number;
}

export interface GeneratedFacebookComment {
  id: string;
  author: string;
  avatarSeed: string;
  text: string;
  timeLabel: string;
  likes: number;
}

export interface FacebookFeedPost {
  id: string;
  creatorId: string;
  authorName: string;
  avatarUrl: string;
  avatarBg: string;
  verified: boolean;
  hasStoryRing: boolean;
  category: string;
  region: string;
  isFollowedCreatorPost: boolean;
  subtitleLabel: string; // e.g., "Recommended post" or city/page category
  timeLabel: string; // e.g., "2h", "12h", "1d", "3d"
  caption: string;
  hasMoreText?: boolean;
  fullCaption?: string;
  visual?: FacebookPostVisualCard;
  reactionsCount: number;
  reactionTypes: Array<'like' | 'love' | 'haha' | 'wow'>;
  commentsCount: number;
  sharesCount: number;
  viewsCount?: number;
  sampleComments: GeneratedFacebookComment[];
}

export interface FacebookStoryItem {
  id: string;
  creatorId: string;
  name: string;
  avatarUrl: string;
  avatarBg: string;
  bgGradient: string;
  tagline: string;
  verified: boolean;
}

export interface FacebookSuggestedFriend {
  creatorId: string;
  name: string;
  avatarUrl: string;
  avatarBg: string;
  mutualCount: number;
  location: string;
  verified: boolean;
  category: string;
}

export const TOTAL_FACEBOOK_FEED_POSTS = 1200;

// Fast deterministic PRNG (Mulberry32) so each session seed produces a fresh, non-repeating 1,200-post sequence
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getFacebookAvatarUrl(seed: string): string {
  return `https://i.pravatar.cc/150?u=${encodeURIComponent(seed)}`;
}

const AVATAR_BG_PALETTE = [
  'linear-gradient(135deg, #1877F2, #0C4A9E)',
  'linear-gradient(135deg, #059669, #064E3B)',
  'linear-gradient(135deg, #D97706, #92400E)',
  'linear-gradient(135deg, #E11D48, #881337)',
  'linear-gradient(135deg, #4F46E5, #1E1B4B)',
  'linear-gradient(135deg, #0284C7, #0C4A6E)',
  'linear-gradient(135deg, #7C3AED, #3B0764)',
  'linear-gradient(135deg, #0F766E, #134E4A)',
];

const STATUS_GRADIENTS = [
  'linear-gradient(135deg, #1877F2 0%, #0A3D91 100%)',
  'linear-gradient(135deg, #E11D48 0%, #9F1239 55%, #4C0519 100%)',
  'linear-gradient(135deg, #059669 0%, #047857 50%, #022C22 100%)',
  'linear-gradient(135deg, #D97706 0%, #EA580C 55%, #7C2D12 100%)',
  'linear-gradient(135deg, #1E293B 0%, #0F172A 60%, #020617 100%)',
  'linear-gradient(135deg, #2563EB 0%, #4F46E5 55%, #312E81 100%)',
  'linear-gradient(135deg, #0D9488 0%, #0369A1 100%)',
  'linear-gradient(135deg, #BE123C 0%, #EA580C 100%)',
];

const EDITORIAL_VISUAL_PALETTES = [
  { gradient: 'linear-gradient(160deg, #0F172A 0%, #1E3A5F 48%, #0B1221 100%)', accent: '#38BDF8' },
  { gradient: 'linear-gradient(160deg, #1A120B 0%, #451A03 52%, #0C0A09 100%)', accent: '#F59E0B' },
  { gradient: 'linear-gradient(160deg, #052E16 0%, #065F46 48%, #022C22 100%)', accent: '#34D399' },
  { gradient: 'linear-gradient(160deg, #1F1228 0%, #4C1D95 52%, #0F0720 100%)', accent: '#C084FC' },
  { gradient: 'linear-gradient(160deg, #270B12 0%, #881337 50%, #12060A 100%)', accent: '#FB7185' },
  { gradient: 'linear-gradient(160deg, #0B192C 0%, #1D4ED8 55%, #091326 100%)', accent: '#60A5FA' },
  { gradient: 'linear-gradient(160deg, #1C1917 0%, #44403C 52%, #0C0A09 100%)', accent: '#FBBF24' },
  { gradient: 'linear-gradient(160deg, #042F2E 0%, #0F766E 50%, #021C1B 100%)', accent: '#2DD4BF' },
];

// ============================================================================
// NIGERIA REGION POOLS (Standard English + Authentic Nigerian Pidgin)
// Combinatorial matrix easily generates 20,000+ unique non-repeating combinations
// ============================================================================

interface RegionalPersonaPool {
  firstNames: string[];
  lastNames: string[];
  pages: Array<{ name: string; category: string; verified: boolean }>;
  cities: string[];
  topics: string[];
  openers: string[];
  middles: string[];
  closers: string[];
  pidginOpeners?: string[];
  pidginMiddles?: string[];
  pidginClosers?: string[];
  commentAuthors: string[];
  comments: string[];
  visualHeadlines: string[];
}

const NIGERIA_POOL: RegionalPersonaPool = {
  firstNames: [
    'Chinedu', 'Tunde', 'Adaeze', 'Oluwaseun', 'Ngozi', 'Emeka', 'Funke', 'Ibrahim',
    'Chukwudi', 'Kemi', 'Bola', 'Seyi', 'Ifeanyi', 'Aisha', 'Uche', 'Dayo',
    'Amaka', 'Kelechi', 'Damilola', 'Chisom', 'Yusuf', 'Femi', 'Blessing', 'Gideon',
    'Precious', 'Sadiq', 'Tobi', 'Nneka', 'Efe', 'Obinna', 'Bamidele', 'Temi',
    'Chidera', 'Kolawole', 'Zainab', 'Victor', 'Somto', 'Mayowa', 'Confidence', 'Ebuka',
  ],
  lastNames: [
    'Okafor', 'Adeyemi', 'Nwosu', 'Balogun', 'Eze', 'Akinola', 'Okonkwo', 'Suleiman',
    'Chukwu', 'Adebayo', 'Onyeka', 'Olawale', 'Nwachukwu', 'Danladi', 'Oladipo', 'Igwe',
    'Afolabi', 'Nnamdi', 'Bello', 'Ogunleye', 'Ibekwe', 'Fashola', 'Umeh', 'Ojo',
    'Amadi', 'Okoro', 'Alabi', 'Madu', 'Osei', 'Etim', 'Bassey', 'Akpan',
    'Azubuike', 'Iheanacho', 'Onyema', 'Adewale', 'Onuoha', 'Abubakar', 'Oluwole', 'Kalu',
  ],
  pages: [
    { name: 'Seun Pizzle', category: 'Lifestyle & Luxury', verified: true },
    { name: 'Radiogad', category: 'Afrobeats & Culture', verified: true },
    { name: 'YL in Lagos', category: 'Auto Reviews · Lagos', verified: true },
    { name: 'Mr Ochidi Videos', category: 'Comedy & Skits', verified: true },
    { name: 'Coach Victor', category: 'Mindset & Hustle', verified: false },
    { name: 'Lagos Tech Digest', category: 'Tech & Startups', verified: true },
    { name: 'Naija Football Hub', category: 'Football & EPL', verified: true },
    { name: 'PH City Connect', category: 'Port Harcourt', verified: false },
    { name: 'Abuja Luxury Wheels', category: 'Cars & Motors', verified: true },
    { name: 'Pulse Naija Culture', category: 'News & Entertainment', verified: true },
    { name: 'Lekki Foodie Guide', category: 'Food & Buka Spots', verified: false },
    { name: 'Mceeslimjoe TV', category: 'Entertainment', verified: false },
    { name: 'Passive Income Naija', category: 'Finance & Business', verified: true },
    { name: 'Super Eagles Insider', category: 'Sports', verified: true },
    { name: 'Naija Dev Circle', category: 'Software Engineering', verified: true },
    { name: 'GistRepublic NG', category: 'Trending Gist', verified: false },
    { name: 'Waffi Comedy Central', category: 'Warri Comedy', verified: false },
    { name: 'Afrobeats Global HQ', category: 'Music & Culture', verified: true },
    { name: 'OluwaMoney Insights', category: 'Personal Finance', verified: false },
    { name: 'Victoria Island Living', category: 'Real Estate & Lifestyle', verified: true },
    { name: 'Eko Market Watch', category: 'Business Daily', verified: true },
    { name: 'Kano & North Chronicles', category: 'Culture & Heritage', verified: false },
    { name: 'Enugu Startup Foundry', category: 'Founders Network', verified: false },
    { name: 'Sunday Motivation NG', category: 'Faith & Encouragement', verified: true },
  ],
  cities: [
    'Lagos', 'Port Harcourt', 'Abuja', 'Lekki Phase 1', 'Ikeja', 'Enugu', 'Ibadan',
    'Victoria Island', 'Uyo', 'Warri', 'Asaba', 'Benin City', 'Surulere', 'Yaba',
    'Wuse 2', 'GRA Port Harcourt', 'Owerri', 'Calabar', 'Abeokuta', 'Kano',
  ],
  topics: [
    'Wizkid dropping another classic',
    'Third Mainland Bridge traffic at 7am',
    'Arsenal vs Chelsea weekend banter',
    'smoky party Jollof with dodo and peppered turkey',
    'building a remote tech career from Nigeria',
    'getting a clean Lexus RX350 without stories',
    'Super Eagles midfield selection ahead of the next qualifier',
    'how NEPA takes light the exact second your match enters 88th minute',
    'starting a profitable side business with steady discipline',
    'Burna Boy selling out another stadium overseas',
    'Seyi Vibez cruising in a fresh neon green supercar in Lekki',
    'why quiet progress beats noisy announcements every single year',
    'the best suya spot in town after 9pm on a Friday',
    'saving in hard currency while scaling local cashflow',
    'Nollywood cinematography leveling up big time this season',
    'Victor Osimhen scoring another unstoppable header',
    'finding reliable artisans who actually show up on the day they promised',
    'why good friendships in your 20s and 30s are worth more than clout',
    'tech founders shipping real products from Yaba and Abuja',
    'owning your peace of mind and muting unnecessary drama',
    'buying land early before the new expressway opens',
    'weekend owambe outfits stealing the entire timeline',
    'how AI tools are helping young Nigerian designers double their speed',
    'Sunday rice and stew hitting different after a long week of grind',
  ],
  openers: [
    'Your own congratulations is coming soon ijn 🙏',
    'Just stepped out in {city} today and had to pause and appreciate how far we have come.',
    'Unpopular opinion that nobody wants to hear right now:',
    'Real talk from experience —',
    'Look closely at what is happening in {city} right now:',
    'Did an honest review today on {topic}, and the reactions were wild.',
    'Every serious builder in {city} needs to read this twice:',
    'Can we talk honestly about {topic} for two minutes?',
    'A quiet reminder for anyone working late tonight:',
    'Just watched the full breakdown on {topic} and honestly I am impressed.',
    'My favorite part of living in {city} has to be the sheer energy.',
    'Three years ago nobody believed this plan would work, yet here we are.',
    'Stop scrolling for 5 seconds and think about this:',
    'Someone in {city} just proved that consistency beats luck every time.',
    'Weekend check-in from {city} —',
    'Breaking down what everyone missed about {topic}:',
  ],
  middles: [
    'When it comes to {topic}, the people putting in silent hours always end up smiling last.',
    'People underestimate how much discipline it takes to stay focused when distractions are everywhere.',
    'We spent the whole afternoon comparing notes with friends in {city} and everyone agreed on one thing: quality always wins.',
    'Nobody talks about the patience behind the scenes — the late nights, the rejected drafts, and the quiet resilience.',
    'If you are working on your craft, your business, or your family goals this quarter, do not let social media pressure rush your process.',
    'Half the timeline is arguing in the comments, meanwhile smart folks are quietly taking notes and executing.',
    'From {city} to the world, the level of creativity coming out right now is genuinely unmatched.',
    'Whether it is {topic} or your personal finances, small smart habits compound way faster than hype.',
    'You do not need ten thousand followers before you start treating your work like a global brand.',
    'Ask anyone who has stayed consistent for 18 months straight — the doors that open will surprise even you.',
    'Good food, solid company, zero fake vibes, and steady progress toward the bigger vision.',
    'Even when the week feels heavy, one small win today can completely shift your momentum.',
  ],
  closers: [
    'Drop a 🙌 if you are claiming big wins this month!',
    'Who else noticed this in {city} lately? Let us talk in the comments.',
    'Share this with one friend who needs to hear it today.',
    'Be honest — do you agree or are you on the other side of this debate?',
    'May your quiet hustle turn into loud testimony before the year runs out.',
    'Tag somebody who owes you lunch this weekend 😄',
    'Rate this from 1 to 10 without holding back!',
    'Keep pushing, your season is closer than you think.',
    'What is your take? Drop your honest thoughts below.',
    'Save this post and come back to it in six months.',
  ],
  pidginOpeners: [
    'Abeg make una hear word o! 😂',
    'No cap, if you dey {city} today you go understand wetin I dey talk.',
    'Omo, see as {topic} just scatter everywhere since morning!',
    'Person wey sabi no dey make noise —',
    'Wait first, make we ask ourselves honest question:',
    'Chai! {city} people no dey carry last at all 🔥',
    'My brother, my sister, listen well:',
    'Honestly, anybody wey still dey sleep on {topic} dey miss plenty.',
    'Today na soft life and clean energy only in {city}.',
    'Abeg who else notice say {topic} don turn full movie?',
    'Make God bless everybody wey dey hustle legitimately out here 🙏',
    'E shock everybody when the real gist finally land!',
  ],
  pidginMiddles: [
    'You go think say everybody dey play until you see wetin dem dey build quietly for {city}.',
    'When matter reach {topic}, just grab cold drink sit down watch comment section 😂.',
    'No let anybody pressure you with borrowed lifestyle — run your own race steady, your time go surely set.',
    'As we dey enter new week, na steady alert, good health, and peace of mind we dey pray for.',
    'Imagine leaving house early for {city} only to meet traffic wey long pass Monday lecture.',
    'Some people go talk say e no easy, true, but consistency dey always pay pass shortcut.',
    'Every time {topic} trend, na pure cruise and hot takes from morning till night.',
    'If you get two real friends wey dey push you forward, hold dem tight because real ones scarce.',
    'Money sweet when you earn am clean and still get rest of mind to enjoy am.',
    'Once you learn to mind your business and focus on your skill, half of your stress go disappear.',
  ],
  pidginClosers: [
    'Talk true for comment section, no form! 👇',
    'If this one enter your spirit, drop Amen or share am sharp sharp!',
    'Wetin be your own experience for {city}? Make we hear am.',
    'Tag that your paddy wey go relate to this 100% 😂',
    'No gree for stress this week — we move!',
    'Who dey with me on this one? Show hand! ✋',
    'God go run am for all of us wey no give up.',
    'Na who endure go chop the better jollof last last.',
  ],
  commentAuthors: [
    'Tunde Balogun', 'Chidinma Okafor', 'Emeka Nwosu', 'Kemi Adeyemi', 'Uche Eze',
    'Ibrahim Bello', 'Blessing Okoro', 'Seyi Olawale', 'Amaka Igwe', 'Dayo Fashola',
    'Precious Bassey', 'Obinna Nnamdi', 'Aisha Suleiman', 'Femi Afolabi', 'Ngozi Umeh',
  ],
  comments: [
    'Amen!! Claiming this with full faith 🙏🔥',
    'Omo you just spoke pure facts here, no lie at all.',
    'Lagos people are already typing essays in the replies 😂',
    '100% agree! Quiet consistency beats noise every single time.',
    'I needed to read this today, thank you for sharing!',
    'Sharp! Everything you said about this is spot on.',
    'Wait till weekend football starts, the banter will double 😂⚽',
    'So true! Port Harcourt and Lagos energy never disappoints.',
    'Big congratulations in advance to everyone grinding hard 🙌',
    'Saving this immediately. Best post on my feed all day.',
  ],
  visualHeadlines: [
    'LAGOS TO THE WORLD',
    'QUIET GRIND · LOUD RESULTS',
    'MATCHDAY BANTER LIVE',
    'AFROBEATS SEASON',
    'TECH & HUSTLE DIARY',
    'WEEKEND IN NAIJA',
    'AUTO REVIEW · LEKKI',
    'SUNDAY BLESSINGS',
  ],
};

// Dynamic regional pool builder for VPN-selected countries (USA, UK, Canada, Europe, Asia, etc.)
function buildInternationalPool(country: string): RegionalPersonaPool {
  const lower = country.toLowerCase();
  const isUK = lower.includes('united kingdom') || lower.includes('uk') || lower.includes('london') || lower.includes('england');
  const isUS = lower.includes('united states') || lower.includes('usa') || lower.includes('america');
  const isCA = lower.includes('canada');
  const isDE = lower.includes('germany');
  const isJP = lower.includes('japan');
  const isZA = lower.includes('south africa');

  const cities = isUK
    ? ['London', 'Manchester', 'Birmingham', 'Leeds', 'Bristol', 'Edinburgh', 'Liverpool', 'Brighton']
    : isUS
      ? ['New York', 'Los Angeles', 'Austin', 'Miami', 'Chicago', 'Atlanta', 'Seattle', 'Denver', 'Alaska']
      : isCA
        ? ['Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Ottawa', 'Edmonton']
        : isDE
          ? ['Berlin', 'Munich', 'Hamburg', 'Frankfurt', 'Cologne', 'Stuttgart']
          : isJP
            ? ['Tokyo', 'Osaka', 'Kyoto', 'Yokohama', 'Fukuoka', 'Sapporo']
            : isZA
              ? ['Johannesburg', 'Cape Town', 'Durban', 'Pretoria', 'Sandton']
              : [country, `${country} Metro`, `Downtown ${country}`, `${country} Coast`];

  const firstNames = isUK
    ? ['Oliver', 'Amelia', 'Liam', 'Chloe', 'Callum', 'Hannah', 'Marcus', 'Freya', 'Declan', 'Sophie', 'Tariq', 'Grace']
    : isUS
      ? ['Jordan', 'Taylor', 'Devon', 'Madison', 'Carter', 'Brooklyn', 'Malik', 'Chloe', 'Ethan', 'Maya', 'Brandon', 'Avery']
      : isDE
        ? ['Lukas', 'Hannah', 'Jonas', 'Mia', 'Felix', 'Lea', 'Maximilian', 'Clara', 'Leon', 'Sofia']
        : isJP
          ? ['Kenji', 'Yuki', 'Haruto', 'Aoi', 'Ren', 'Hina', 'Sora', 'Mio', 'Kaito', 'Yuna']
          : isZA
            ? ['Thabo', 'Lerato', 'Sipho', 'Naledi', 'Kagiso', 'Zanele', 'Bongani', 'Tshepo', 'Ayanda', 'Mpho']
            : ['Alex', 'Maya', 'Daniel', 'Elena', 'Lucas', 'Nadia', 'Noah', 'Sofia', 'Sam', 'Claire'];

  const lastNames = isUK
    ? ['Clarke', 'Bennett', 'Patel', 'Hughes', 'Ward', 'Fletcher', 'Barker', 'Reid', 'Walsh', 'Okafor']
    : isUS
      ? ['Brooks', 'Hayes', 'Rivera', 'Coleman', 'Foster', 'Bryant', 'Kim', 'Morgan', 'Reed', 'Sullivan']
      : isDE
        ? ['Weber', 'Schneider', 'Fischer', 'Meyer', 'Wagner', 'Becker', 'Hoffmann', 'Schulz']
        : isJP
          ? ['Sato', 'Suzuki', 'Takahashi', 'Tanaka', 'Watanabe', 'Ito', 'Nakamura', 'Kobayashi']
          : isZA
            ? ['Mokoena', 'Dlamini', 'Nkosi', 'Khumalo', 'Ndlovu', 'Sithole', 'Mahlangu', 'Molefe']
            : ['Mercer', 'Vance', 'Costa', 'Silva', 'Moreau', 'Novak', 'Lindholm', 'Keller'];

  return {
    firstNames,
    lastNames,
    pages: [
      { name: `Traveling ${country}`, category: 'Travel & Photography', verified: true },
      { name: `${cities[0]} Daily Insider`, category: 'City & Culture', verified: true },
      { name: 'Global Tech Pulse', category: 'Technology & AI', verified: true },
      { name: `${country} Food & Coffee`, category: 'Food & Lifestyle', verified: false },
      { name: 'Weekend Sports Desk', category: 'Sports Highlights', verified: true },
      { name: 'Modern Architecture Daily', category: 'Design & Homes', verified: true },
      { name: 'Creator Economy Digest', category: 'Business & Creators', verified: false },
      { name: `${cities[1] || country} Motor Club`, category: 'Automotive', verified: true },
      { name: 'Daily Perspective', category: 'Mindset & Life', verified: false },
      { name: 'World Cinema Notes', category: 'Film & Culture', verified: true },
      { name: 'Street Style Archive', category: 'Fashion', verified: false },
      { name: 'Founder Playbook', category: 'Startups', verified: true },
    ],
    cities,
    topics: [
      `autumn golden hour views across ${cities[0]}`,
      'how small daily habits completely rewrite a five-year trajectory',
      `finding the best hidden espresso bar in ${cities[0]}`,
      'why next-gen electric sports cars are turning heads everywhere',
      'building an independent studio without burning out',
      'weekend matchday atmosphere hitting peak levels this season',
      `road-tripping through scenic highways outside ${cities[1] || country}`,
      'minimalist desk setups that actually boost focus',
      'the comeback of classic film photography among young creators',
      'why taking an unplugged Sunday morning resets your entire week',
      'late-night street food discoveries worth driving across town for',
      'how remote teams are reinventing work-life rhythm in 2026',
    ],
    openers: [
      `Good morning from ${cities[0]} ✨`,
      'Stopped mid-walk today just to capture this view.',
      'Honest reflection after a busy week:',
      `Anyone else in ${cities[0]} noticing this shift lately?`,
      'Here is something nobody tells you when you start building:',
      'Weekend highlight reel —',
      'Just finished testing this out and the results exceeded expectations:',
      'Unpopular take that actually makes total sense:',
      'A reminder worth bookmarking before Monday arrives:',
      `Exploring ${country} one neighborhood at a time.`,
    ],
    middles: [
      'When it comes to {topic}, slowing down enough to notice the details makes all the difference.',
      'We talked about this over coffee in {city} and realized most people overcomplicate what works best.',
      'You do not need perfect conditions to start — momentum always follows action.',
      'There is something unbeatable about crisp morning air, good music, and a clear plan for the week.',
      'Every time {topic} comes up in conversation, the best insights come from people actually doing the work.',
      'Protecting your focus in a noisy world is easily the highest-leverage skill right now.',
      'From {city} to everywhere else, curiosity keeps life interesting.',
      'Small upgrades to your routine compound faster than dramatic overnight overhauls.',
    ],
    closers: [
      'Would you visit this spot? Drop a comment below!',
      'What is on your weekend agenda right now?',
      'Share this with someone who would appreciate the vibe.',
      'Agree or disagree? Curious to hear everyone’s perspective.',
      'Save this for your next trip plan.',
      'Drop your favorite city recommendation in the replies!',
    ],
    commentAuthors: firstNames.map((f, i) => `${f} ${lastNames[i % lastNames.length]}`),
    comments: [
      'Absolutely stunning view! Adding this to my bucket list.',
      'Needed this reminder right before Monday morning.',
      '100% spot on. Simplicity wins every time.',
      'Just visited last month and the atmosphere was unreal!',
      'Great breakdown — sharing this with my team.',
      'Nothing beats a quiet Sunday reset 🙌',
    ],
    visualHeadlines: [
      `${country.toUpperCase()} HIGHLIGHTS`,
      `${cities[0].toUpperCase()} EDITION`,
      'WEEKEND DISPATCH',
      'CREATOR SPOTLIGHT',
      'TRAVEL JOURNAL',
      'TECH & DESIGN',
    ],
  };
}

function interpolate(template: string, vars: { city: string; topic: string }): string {
  return template.replace(/\{city\}/g, vars.city).replace(/\{topic\}/g, vars.topic);
}

const TIME_BUCKETS = [
  'Just now', '4m', '12m', '27m', '48m',
  '1h', '2h', '3h', '5h', '8h', '11h', '15h', '19h', '22h', '23h',
  '1d', '2d', '3d', '4d', '6d',
];

export class FacebookFeedSession {
  public readonly sessionSeed: number;
  public readonly region: string;
  public readonly totalPosts: number = TOTAL_FACEBOOK_FEED_POSTS;
  private readonly pool: RegionalPersonaPool;
  private readonly followedCreators: FollowedFacebookCreator[];
  private readonly followedSlotMap: Map<number, FollowedFacebookCreator>;
  private readonly usedCaptionHashes: Set<number> = new Set();
  private readonly generatedCache: Map<number, FacebookFeedPost> = new Map();

  constructor(region: string, followedCreators: FollowedFacebookCreator[], seedOverride?: number) {
    this.region = region || 'Nigeria';
    this.sessionSeed =
      seedOverride ??
      (((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);
    this.pool =
      this.region.toLowerCase() === 'nigeria'
        ? NIGERIA_POOL
        : buildInternationalPool(this.region);
    this.followedCreators = [...followedCreators];
    this.followedSlotMap = new Map();

    // Naturally weave followed creators into the fresh feed (early slots + recurring organic slots)
    if (this.followedCreators.length > 0) {
      const slotRng = mulberry32(this.sessionSeed ^ 0x51a9c3d1);
      const shuffledFollowed = [...this.followedCreators].sort(() => slotRng() - 0.5);
      let cursor = 1 + Math.floor(slotRng() * 2); // starts around index 1 or 2
      let round = 0;
      while (cursor < this.totalPosts && round < 4) {
        for (let i = 0; i < shuffledFollowed.length && cursor < this.totalPosts; i++) {
          this.followedSlotMap.set(cursor, shuffledFollowed[i]);
          cursor += 4 + Math.floor(slotRng() * 6);
        }
        round++;
      }
    }
  }

  public generateStories(count = 8): FacebookStoryItem[] {
    const rng = mulberry32(this.sessionSeed ^ 0x9e3779b9);
    const items: FacebookStoryItem[] = [];
    const seen = new Set<string>();

    for (let i = 0; i < count; i++) {
      const useFollowed = i < this.followedCreators.length && rng() < 0.65;
      let creatorId: string;
      let name: string;
      let avatarUrl: string;
      let verified: boolean;

      if (useFollowed) {
        const fc = this.followedCreators[i];
        creatorId = fc.creatorId;
        name = fc.name;
        avatarUrl = fc.avatarUrl;
        verified = fc.verified;
      } else {
        const page = this.pool.pages[Math.floor(rng() * this.pool.pages.length)];
        const fn = this.pool.firstNames[Math.floor(rng() * this.pool.firstNames.length)];
        const ln = this.pool.lastNames[Math.floor(rng() * this.pool.lastNames.length)];
        const pickPage = rng() < 0.45;
        name = pickPage ? page.name : `${fn} ${ln}`;
        creatorId = `fb_creator_${hashString(`${this.region}_${name}`).toString(36)}`;
        avatarUrl = getFacebookAvatarUrl(creatorId);
        verified = pickPage ? page.verified : rng() < 0.12;
      }

      if (seen.has(creatorId)) continue;
      seen.add(creatorId);

      const city = this.pool.cities[Math.floor(rng() * this.pool.cities.length)];
      const taglines = [
        `Live in ${city}`,
        'New drop today',
        'Behind the scenes',
        'Weekend vibes',
        'Just posted',
        'Highlight reel',
      ];

      items.push({
        id: `story_${this.sessionSeed}_${i}`,
        creatorId,
        name,
        avatarUrl,
        avatarBg: AVATAR_BG_PALETTE[Math.floor(rng() * AVATAR_BG_PALETTE.length)],
        bgGradient: EDITORIAL_VISUAL_PALETTES[Math.floor(rng() * EDITORIAL_VISUAL_PALETTES.length)].gradient,
        tagline: taglines[Math.floor(rng() * taglines.length)],
        verified,
      });
    }

    return items;
  }

  public generateSuggestedFriends(count = 10): FacebookSuggestedFriend[] {
    const rng = mulberry32(this.sessionSeed ^ 0x243f6a88);
    const out: FacebookSuggestedFriend[] = [];
    const used = new Set<string>();

    for (let i = 0; i < count * 2 && out.length < count; i++) {
      const fn = this.pool.firstNames[Math.floor(rng() * this.pool.firstNames.length)];
      const ln = this.pool.lastNames[Math.floor(rng() * this.pool.lastNames.length)];
      const name = `${fn} ${ln}`;
      if (used.has(name)) continue;
      used.add(name);
      const creatorId = `fb_creator_${hashString(`${this.region}_${name}`).toString(36)}`;
      out.push({
        creatorId,
        name,
        avatarUrl: getFacebookAvatarUrl(creatorId),
        avatarBg: AVATAR_BG_PALETTE[Math.floor(rng() * AVATAR_BG_PALETTE.length)],
        mutualCount: 1 + Math.floor(rng() * 48),
        location: this.pool.cities[Math.floor(rng() * this.pool.cities.length)],
        verified: rng() < 0.14,
        category: 'Creator',
      });
    }
    return out;
  }

  public getBatch(startIndex: number, batchSize: number): FacebookFeedPost[] {
    const end = Math.min(this.totalPosts, startIndex + batchSize);
    const batch: FacebookFeedPost[] = [];
    for (let i = startIndex; i < end; i++) {
      batch.push(this.getPostAt(i));
    }
    return batch;
  }

  private getPostAt(index: number): FacebookFeedPost {
    const cached = this.generatedCache.get(index);
    if (cached) return cached;

    const rng = mulberry32((this.sessionSeed + Math.imul(index + 1, 2654435761)) >>> 0);
    const followedCreator = this.followedSlotMap.get(index);

    let creatorId: string;
    let authorName: string;
    let avatarUrl: string;
    let verified: boolean;
    let category: string;
    let isFollowedCreatorPost = false;

    if (followedCreator) {
      creatorId = followedCreator.creatorId;
      authorName = followedCreator.name;
      avatarUrl = followedCreator.avatarUrl;
      verified = followedCreator.verified;
      category = followedCreator.category;
      isFollowedCreatorPost = true;
    } else {
      const isPage = rng() < 0.42;
      if (isPage) {
        const page = this.pool.pages[Math.floor(rng() * this.pool.pages.length)];
        // Add subtle regional/edition variants occasionally on deeper indices so 1,200 posts stay diverse
        const suffixes = ['', '', '', ' Daily', ' TV', ' Official', ' Live', ' HQ', ' Updates'];
        const suffix = index > 40 && rng() < 0.35 ? suffixes[Math.floor(rng() * suffixes.length)] : '';
        authorName = `${page.name}${suffix}`.trim();
        creatorId = `fb_creator_${hashString(`${this.region}_${authorName}`).toString(36)}`;
        avatarUrl = getFacebookAvatarUrl(creatorId);
        verified = page.verified || rng() < 0.22;
        category = page.category;
      } else {
        const fn = this.pool.firstNames[Math.floor(rng() * this.pool.firstNames.length)];
        const ln = this.pool.lastNames[Math.floor(rng() * this.pool.lastNames.length)];
        const middleTag = index > 120 && rng() < 0.2 ? ` ${this.pool.firstNames[Math.floor(rng() * this.pool.firstNames.length)][0]}.` : '';
        authorName = `${fn}${middleTag} ${ln}`;
        creatorId = `fb_creator_${hashString(`${this.region}_${authorName}`).toString(36)}`;
        avatarUrl = getFacebookAvatarUrl(creatorId);
        verified = rng() < 0.14;
        category = 'Public Figure';
      }
    }

    // Build guaranteed-unique caption (mixing Nigerian Pidgin ~45% of the time when region is Nigeria)
    const isNigeria = this.region.toLowerCase() === 'nigeria';
    let fullCaption = '';
    let city = this.pool.cities[Math.floor(rng() * this.pool.cities.length)];
    let topic = this.pool.topics[Math.floor(rng() * this.pool.topics.length)];

    for (let attempt = 0; attempt < 6; attempt++) {
      city = this.pool.cities[Math.floor(rng() * this.pool.cities.length)];
      topic = this.pool.topics[Math.floor(rng() * this.pool.topics.length)];
      const usePidgin = isNigeria && Boolean(this.pool.pidginOpeners) && rng() < 0.46;

      const openerArr = usePidgin ? this.pool.pidginOpeners! : this.pool.openers;
      const middleArr = usePidgin ? this.pool.pidginMiddles! : this.pool.middles;
      const closerArr = usePidgin ? this.pool.pidginClosers! : this.pool.closers;

      const opener = interpolate(openerArr[Math.floor(rng() * openerArr.length)], { city, topic });
      const middle = interpolate(middleArr[Math.floor(rng() * middleArr.length)], { city, topic });
      const closer = interpolate(closerArr[Math.floor(rng() * closerArr.length)], { city, topic });

      const styleRoll = rng();
      if (styleRoll < 0.24) {
        fullCaption = `${opener} ${closer}`;
      } else if (styleRoll < 0.72) {
        fullCaption = `${opener}\n\n${middle}`;
      } else {
        fullCaption = `${opener}\n\n${middle} ${closer}`;
      }

      const h = hashString(`${authorName}::${fullCaption}`);
      if (!this.usedCaptionHashes.has(h)) {
        this.usedCaptionHashes.add(h);
        break;
      }
      // Guarantee uniqueness even in rare hash collision
      fullCaption = `${fullCaption} (#${index + 1})`;
    }

    const shouldTruncate = fullCaption.length > 155;
    const caption = shouldTruncate ? `${fullCaption.slice(0, 142).trim()}…` : fullCaption;

    // Choose realistic Facebook visual card format
    const visualRoll = rng();
    let visual: FacebookPostVisualCard | undefined;
    let viewsCount: number | undefined;

    if (visualRoll < 0.22 && fullCaption.length <= 135) {
      // Classic Facebook bold colored-background status card
      visual = {
        kind: 'status-gradient',
        gradient: STATUS_GRADIENTS[Math.floor(rng() * STATUS_GRADIENTS.length)],
        accentColor: '#ffffff',
        headline: fullCaption,
      };
    } else if (visualRoll < 0.54) {
      // Single rich visual editorial/photo card
      const pal = EDITORIAL_VISUAL_PALETTES[Math.floor(rng() * EDITORIAL_VISUAL_PALETTES.length)];
      const headline = this.pool.visualHeadlines[Math.floor(rng() * this.pool.visualHeadlines.length)];
      visual = {
        kind: 'editorial-photo',
        gradient: pal.gradient,
        accentColor: pal.accent,
        headline,
        subline: `${city} · ${topic.charAt(0).toUpperCase() + topic.slice(1)}`,
        badgeText: category,
      };
    } else if (visualRoll < 0.74) {
      // 2-panel or multi-panel collage card (like Facebook multi-photo posts in user screenshots)
      const pal = EDITORIAL_VISUAL_PALETTES[Math.floor(rng() * EDITORIAL_VISUAL_PALETTES.length)];
      const extraCount = rng() < 0.45 ? 2 + Math.floor(rng() * 7) : 0;
      visual = {
        kind: 'split-collage',
        gradient: pal.gradient,
        accentColor: pal.accent,
        headline: this.pool.visualHeadlines[Math.floor(rng() * this.pool.visualHeadlines.length)],
        subline: `${city} Moments`,
        badgeText: category,
        extraCount,
      };
    } else if (visualRoll < 0.88) {
      // Reel / Video preview card with view count
      const pal = EDITORIAL_VISUAL_PALETTES[Math.floor(rng() * EDITORIAL_VISUAL_PALETTES.length)];
      const mins = Math.floor(rng() * 2);
      const secs = 12 + Math.floor(rng() * 47);
      viewsCount = Math.floor(4200 + Math.pow(rng(), 2) * 980000);
      visual = {
        kind: 'reel-preview',
        gradient: pal.gradient,
        accentColor: pal.accent,
        headline: this.pool.visualHeadlines[Math.floor(rng() * this.pool.visualHeadlines.length)],
        subline: `${authorName} · ${city}`,
        durationLabel: `${mins}:${secs.toString().padStart(2, '0')}`,
        viewsCount,
      };
    }

    // Realistic randomized engagement numbers (skewed naturally: some viral 32K, some cozy 66)
    const viralTier = rng();
    let reactionsCount: number;
    if (viralTier > 0.92) {
      reactionsCount = 12000 + Math.floor(rng() * 88000);
    } else if (viralTier > 0.72) {
      reactionsCount = 1500 + Math.floor(rng() * 11000);
    } else if (viralTier > 0.35) {
      reactionsCount = 180 + Math.floor(rng() * 1400);
    } else {
      reactionsCount = 14 + Math.floor(rng() * 165);
    }

    const commentsCount = Math.max(2, Math.floor(reactionsCount * (0.04 + rng() * 0.18)));
    const sharesCount = Math.max(0, Math.floor(reactionsCount * (0.005 + rng() * 0.05)));

    const reactionCombos: Array<Array<'like' | 'love' | 'haha' | 'wow'>> = [
      ['like'],
      ['like', 'love'],
      ['like', 'haha'],
      ['love', 'like'],
      ['like', 'love', 'haha'],
      ['like', 'wow'],
    ];

    const sampleComments: GeneratedFacebookComment[] = Array.from({ length: 3 }, (_, cIdx) => {
      const cAuthor = this.pool.commentAuthors[Math.floor(rng() * this.pool.commentAuthors.length)];
      const cText = this.pool.comments[Math.floor(rng() * this.pool.comments.length)];
      return {
        id: `cmt_${this.sessionSeed}_${index}_${cIdx}`,
        author: cAuthor,
        avatarSeed: `fb_cmt_${cAuthor}_${cIdx}`,
        text: cText,
        timeLabel: TIME_BUCKETS[Math.min(10, 1 + Math.floor(rng() * 9))],
        likes: Math.floor(1 + rng() * 48),
      };
    });

    // Newer posts appear fresher near the top of the feed
    const maxBucketIdx = index < 15 ? 12 : TIME_BUCKETS.length - 1;
    const timeLabel = TIME_BUCKETS[Math.floor(rng() * (maxBucketIdx + 1))];

    const post: FacebookFeedPost = {
      id: `fb_post_${this.sessionSeed}_${index}`,
      creatorId,
      authorName,
      avatarUrl,
      avatarBg: AVATAR_BG_PALETTE[hashString(creatorId) % AVATAR_BG_PALETTE.length],
      verified,
      hasStoryRing: rng() < 0.38,
      category,
      region: this.region,
      isFollowedCreatorPost,
      subtitleLabel: isFollowedCreatorPost ? city : 'Recommended post',
      timeLabel,
      caption,
      hasMoreText: shouldTruncate,
      fullCaption,
      visual,
      reactionsCount,
      reactionTypes: reactionCombos[Math.floor(rng() * reactionCombos.length)],
      commentsCount,
      sharesCount,
      viewsCount,
      sampleComments,
    };

    this.generatedCache.set(index, post);
    return post;
  }

  /**
   * Generates batched People You May Know up to 2,400 unique profiles:
   * 80% weighted toward the user's current region (Nigeria or active VPN country),
   * 20% weighted toward international/other countries.
   */
  public getSuggestedFriendsBatch(startIndex: number, batchSize: number): FacebookSuggestedFriend[] {
    const totalLimit = 2400;
    const end = Math.min(totalLimit, startIndex + batchSize);
    const out: FacebookSuggestedFriend[] = [];

    const intlCountries = [
      { country: 'Philippines', cities: ['Manila', 'Cebu', 'Davao'], first: ['Maria Kyla', 'Jhon', 'Camille', 'Rafael', 'Bea', 'Paolo'], last: ['Wagman', 'Santos', 'Reyes', 'Cruz', 'Mendoza', 'Bautista'] },
      { country: 'United States', cities: ['Atlanta', 'Houston', 'New York', 'Miami'], first: ['Devon', 'Madison', 'Carter', 'Brooklyn', 'Malik', 'Avery'], last: ['Brooks', 'Hayes', 'Rivera', 'Coleman', 'Foster', 'Bryant'] },
      { country: 'United Kingdom', cities: ['London', 'Manchester', 'Birmingham'], first: ['Oliver', 'Amelia', 'Callum', 'Chloe', 'Tariq', 'Freya'], last: ['Clarke', 'Bennett', 'Hughes', 'Ward', 'Fletcher', 'Reid'] },
      { country: 'Egypt', cities: ['Cairo', 'Alexandria', 'Giza'], first: ['Omar', 'Youssef', 'Nour', 'Mariam', 'Hassan', 'Salma'], last: ['El-Sayed', 'Mansour', 'Farouk', 'Ibrahim', 'Tarek', 'Nabil'] },
      { country: 'Brazil', cities: ['São Paulo', 'Rio de Janeiro', 'Salvador'], first: ['Gabriel', 'Larissa', 'Lucas', 'Camila', 'Matheus', 'Beatriz'], last: ['Silva', 'Oliveira', 'Santos', 'Souza', 'Costa', 'Pereira'] },
      { country: 'Ghana', cities: ['Accra', 'Kumasi', 'Tema'], first: ['Kwame', 'Ama', 'Kofi', 'Abena', 'Yaw', 'Efua'], last: ['Mensah', 'Boateng', 'Osei', 'Appiah', 'Owusu', 'Adjei'] },
      { country: 'Kenya', cities: ['Nairobi', 'Mombasa', 'Kisumu'], first: ['Brian', 'Wanjiku', 'Kevin', 'Faith', 'Dennis', 'Mercy'], last: ['Kamau', 'Ochieng', 'Mwangi', 'Njoroge', 'Otieno', 'Mutua'] },
      { country: 'South Africa', cities: ['Johannesburg', 'Cape Town', 'Durban'], first: ['Thabo', 'Lerato', 'Sipho', 'Naledi', 'Kagiso', 'Ayanda'], last: ['Mokoena', 'Dlamini', 'Nkosi', 'Khumalo', 'Ndlovu', 'Molefe'] },
    ];

    const middleInitials = ['A.', 'B.', 'C.', 'D.', 'E.', 'F.', 'J.', 'K.', 'M.', 'O.', 'S.', 'T.'];

    for (let i = startIndex; i < end; i++) {
      const rng = mulberry32((this.sessionSeed ^ 0x6c8e9cf5) + Math.imul(i + 1, 2246822519));
      const isLocal = rng() < 0.8; // Strict 80% local / 20% international split

      let name: string;
      let location: string;
      let regionTag: string;

      if (isLocal) {
        const fn = this.pool.firstNames[Math.floor(rng() * this.pool.firstNames.length)];
        const ln = this.pool.lastNames[Math.floor(rng() * this.pool.lastNames.length)];
        const addMiddle = i > 80 && rng() < 0.45;
        const mid = addMiddle ? ` ${middleInitials[Math.floor(rng() * middleInitials.length)]}` : '';
        name = `${fn}${mid} ${ln}`;
        const city = this.pool.cities[Math.floor(rng() * this.pool.cities.length)];
        location = `${city}, ${this.region}`;
        regionTag = this.region;
      } else {
        const foreign = intlCountries[Math.floor(rng() * intlCountries.length)];
        const fn = foreign.first[Math.floor(rng() * foreign.first.length)];
        const ln = foreign.last[Math.floor(rng() * foreign.last.length)];
        name = `${fn} ${ln}`;
        const city = foreign.cities[Math.floor(rng() * foreign.cities.length)];
        location = `${city}, ${foreign.country}`;
        regionTag = foreign.country;
      }

      const creatorId = `fb_person_${hashString(`${regionTag}_${name}_${Math.floor(i / 35)}`).toString(36)}`;
      out.push({
        creatorId,
        name,
        avatarUrl: getFacebookAvatarUrl(creatorId),
        avatarBg: AVATAR_BG_PALETTE[hashString(creatorId) % AVATAR_BG_PALETTE.length],
        mutualCount: isLocal ? Math.floor(rng() * 64) : Math.floor(rng() * 5),
        location,
        verified: rng() < 0.08,
        category: isLocal ? 'Digital creator' : 'Public figure',
      });
    }

    return out;
  }

  /**
   * Builds full realistic Facebook Profile data (cover gradient, bio, followers/following,
   * details, and sample posts) whenever the user taps any creator or suggested friend.
   */
  public getCreatorProfileDetails(creator: {
    creatorId: string;
    name: string;
    avatarUrl: string;
    avatarBg: string;
    verified: boolean;
    category: string;
    location?: string;
  }): FacebookCreatorProfileData {
    const seed = hashString(creator.creatorId);
    const rng = mulberry32(seed);
    const isCreatorPage = rng() < 0.55 || creator.verified;
    const followersCount = isCreatorPage
      ? 1200 + Math.floor(Math.pow(rng(), 1.5) * 285000)
      : 340 + Math.floor(rng() * 4400);
    const followingCount = 80 + Math.floor(rng() * 920);
    const friendsCount = 240 + Math.floor(rng() * 4600);

    const city = creator.location || this.pool.cities[Math.floor(rng() * this.pool.cities.length)];
    const bios = [
      `Creator & storyteller based in ${city}. Positive vibes only ✨`,
      `Sharing daily moments, real conversations, and hustle lessons from ${city}.`,
      `Digital creator · Business inquiries via Messenger 📩`,
      `Living gratefully, working quietly, letting results speak 🙌`,
      `Grace, growth, and good energy. Welcome to my page!`,
      `${creator.category} • Follow for fresh updates every day 🔥`,
    ];

    const coverPal = EDITORIAL_VISUAL_PALETTES[Math.floor(rng() * EDITORIAL_VISUAL_PALETTES.length)];
    const profilePosts: FacebookFeedPost[] = [];
    for (let i = 0; i < 6; i++) {
      const base = this.getPostAt((seed % 400) + i * 7);
      profilePosts.push({
        ...base,
        id: `profile_${creator.creatorId}_${i}`,
        creatorId: creator.creatorId,
        authorName: creator.name,
        avatarUrl: creator.avatarUrl,
        avatarBg: creator.avatarBg,
        verified: creator.verified,
        category: creator.category,
        subtitleLabel: city,
      });
    }

    return {
      creatorId: creator.creatorId,
      name: creator.name,
      avatarUrl: creator.avatarUrl,
      avatarBg: creator.avatarBg,
      coverGradient: coverPal.gradient,
      verified: creator.verified,
      isCreatorMode: isCreatorPage,
      category: creator.category || 'Digital creator',
      bio: bios[Math.floor(rng() * bios.length)],
      location: city,
      followersCount,
      followingCount,
      friendsCount,
      mutualFriendsCount: 1 + Math.floor(rng() * 32),
      posts: profilePosts,
    };
  }
}

export interface FacebookCreatorProfileData {
  creatorId: string;
  name: string;
  avatarUrl: string;
  avatarBg: string;
  coverGradient: string;
  verified: boolean;
  isCreatorMode: boolean;
  category: string;
  bio: string;
  location: string;
  followersCount: number;
  followingCount: number;
  friendsCount: number;
  mutualFriendsCount: number;
  posts: FacebookFeedPost[];
}

