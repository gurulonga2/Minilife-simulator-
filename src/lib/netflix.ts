import { getHeavyItem, setHeavyItem } from './db';
import { getSimulatedTime } from './time';
import {
  generateTenDigitAccountNumber,
  readConsumedTxIds,
  markTxIdConsumed,
  readPolancoUserName,
} from './polanco';

export const NETFLIX_EXPIRY_KEY = 'netflixExpiry';
export const NETFLIX_WARNING_KEY = 'netflixWarningSentForExpiry';
export const NETFLIX_CHECKOUT_KEY = 'netflixCheckoutSession';
export const NETFLIX_THEME_KEY = 'netflixTheme';
export const NETFLIX_DOWNLOADED_PHOTOS_IDB_KEY = 'netflix_downloaded_photos_blobs';

export const NETFLIX_SUBSCRIPTION_PRICE_NGN = 3000;
export const NETFLIX_SUBSCRIPTION_DURATION_MS = 2592000000; // 30 days
export const NETFLIX_WARNING_THRESHOLD_MS = 259200000; // 3 days

export const NETFLIX_STATE_EVENT = 'netflix_state_updated';
export const IOS_PHOTOS_IDB_UPDATED_EVENT = 'ios_photos_idb_updated';

export type NetflixThemeMode = 'light' | 'dark' | 'red';

export type NetflixCategory =
  | 'Hollywood'
  | 'Nollywood'
  | 'Bollywood'
  | 'K-Drama'
  | 'Anime'
  | 'Sci-Fi'
  | 'Horror'
  | 'Comedy'
  | 'Action';

export const NETFLIX_CATEGORIES: NetflixCategory[] = [
  'Hollywood',
  'Nollywood',
  'Bollywood',
  'K-Drama',
  'Anime',
  'Sci-Fi',
  'Horror',
  'Comedy',
  'Action',
];

export interface NetflixMovie {
  id: string;
  title: string;
  duration: string;
  category: NetflixCategory;
  year: number;
  rating: string;
  synopsis: string;
  palette: [string, string, string];
  posterUrl: string;
  accentTag?: string;
  isExactSearchMatch?: boolean;
  isGeneratedRelated?: boolean;
}

export interface NetflixCheckoutSession {
  sessionId: string;
  accountNumber: string;
  accountName: 'Netflix NG';
  amountNGN: number;
  createdAt: number;
}

export interface NetflixPhotoRecord {
  id: string;
  movieId: string;
  title: string;
  category: string;
  duration: string;
  downloadedAt: number;
  blob?: Blob;
  dataUrl?: string;
}

const POSTER_PALETTES: [string, string, string][] = [
  ['#140406', '#7f0909', '#e50914'],
  ['#090d1a', '#1e3a8a', '#38bdf8'],
  ['#0b1411', '#065f46', '#34d399'],
  ['#17091f', '#581c87', '#e879f9'],
  ['#1c1104', '#92400e', '#fbbf24'],
  ['#121318', '#3f3f46', '#f43f5e'],
  ['#06131c', '#0f766e', '#2dd4bf'],
  ['#1a0914', '#881337', '#fb7185'],
  ['#0c0a1d', '#312e81', '#818cf8'],
  ['#1a1408', '#713f12', '#facc15'],
];

const SPOOF_MOVIE_SEEDS: Array<{ title: string; category: NetflixCategory; duration: string; year: number; rating: string; accentTag: string }> = [
  { title: 'The Fast & The Slightly Irritated', category: 'Action', duration: '1h 54m', year: 2025, rating: 'PG-13', accentTag: 'TOP 10' },
  { title: 'Chief Daddy Goes to Silicon Valley', category: 'Nollywood', duration: '2h 06m', year: 2026, rating: '16+', accentTag: 'LAGOS HIT' },
  { title: 'Stranger Things in Surulere', category: 'Sci-Fi', duration: '1h 48m', year: 2025, rating: '16+', accentTag: 'ORIGINAL' },
  { title: 'Kuch Kuch Hota Hai 2: Meta Edition', category: 'Bollywood', duration: '2h 38m', year: 2024, rating: 'PG', accentTag: 'MUSICAL' },
  { title: 'Crash Landing on Lekki Phase 1', category: 'K-Drama', duration: '1h 32m', year: 2026, rating: 'PG-13', accentTag: 'TRENDING' },
  { title: 'Attack on Traffic', category: 'Anime', duration: '1h 41m', year: 2025, rating: '16+', accentTag: 'NEW' },
  { title: 'John Wick Forgot His Keys', category: 'Action', duration: '1h 58m', year: 2026, rating: '18+', accentTag: '4K HDR' },
  { title: 'The Conjuring of Third Mainland', category: 'Horror', duration: '1h 49m', year: 2025, rating: '18+', accentTag: 'CHILLING' },
  { title: 'Mission: Moderately Difficult', category: 'Hollywood', duration: '2h 14m', year: 2026, rating: 'PG-13', accentTag: 'BLOCKBUSTER' },
  { title: '3 Idiots Buy Bitcoin', category: 'Comedy', duration: '2h 19m', year: 2025, rating: 'PG-13', accentTag: 'FAN FAVE' },
  { title: 'Squid Game: Office Potluck', category: 'K-Drama', duration: '1h 37m', year: 2026, rating: '18+', accentTag: 'TOP 10' },
  { title: 'Demon Slayer: Monday Mornings', category: 'Anime', duration: '1h 52m', year: 2025, rating: '16+', accentTag: 'SIMULCAST' },
  { title: 'Interstellar Uber', category: 'Sci-Fi', duration: '2h 27m', year: 2026, rating: 'PG-13', accentTag: 'SCI-FI' },
  { title: 'Billionaire Landlord of Ikeja', category: 'Nollywood', duration: '1h 55m', year: 2025, rating: '13+', accentTag: 'NOLLYWOOD' },
  { title: 'Dhoom 7: Electric Scooter', category: 'Bollywood', duration: '2h 11m', year: 2026, rating: 'PG-13', accentTag: 'ACTION' },
  { title: 'A Quiet Place With Loud Neighbors', category: 'Horror', duration: '1h 34m', year: 2024, rating: '16+', accentTag: 'THRILLER' },
  { title: 'The Wolf of Balogun Market', category: 'Nollywood', duration: '2h 09m', year: 2026, rating: '18+', accentTag: 'TOP 10' },
  { title: 'Inception of a Nap', category: 'Sci-Fi', duration: '2h 22m', year: 2025, rating: 'PG-13', accentTag: 'MIND BEND' },
  { title: 'Barbie Buys a G-Wagon', category: 'Comedy', duration: '1h 46m', year: 2026, rating: 'PG', accentTag: 'COMEDY' },
  { title: 'Oppenheimer: Microwave Chronicles', category: 'Hollywood', duration: '2h 44m', year: 2025, rating: '16+', accentTag: 'AWARD WINNER' },
  { title: 'Goblin Next Door Wants WiFi', category: 'K-Drama', duration: '1h 28m', year: 2026, rating: 'PG-13', accentTag: 'ROM-COM' },
  { title: 'One Piece of Suya', category: 'Anime', duration: '1h 59m', year: 2026, rating: 'PG-13', accentTag: 'ADVENTURE' },
  { title: 'Kabhi Khushi Kabhie WiFi Gone', category: 'Bollywood', duration: '2h 31m', year: 2025, rating: 'PG', accentTag: 'FAMILY' },
  { title: 'Hereditary Group Chat', category: 'Horror', duration: '1h 51m', year: 2026, rating: '18+', accentTag: 'HORROR' },
  { title: 'Top Gun: Paper Plane Academy', category: 'Hollywood', duration: '2h 03m', year: 2025, rating: 'PG-13', accentTag: 'ACTION' },
  { title: 'Omo Ghetto Meets Wall Street', category: 'Nollywood', duration: '1h 57m', year: 2026, rating: '16+', accentTag: 'ORIGINAL' },
  { title: 'The Hangover in Victoria Island', category: 'Comedy', duration: '1h 43m', year: 2025, rating: '18+', accentTag: 'COMEDY' },
  { title: 'Mad Max: Fuel Queue Road', category: 'Action', duration: '2h 01m', year: 2026, rating: '16+', accentTag: 'TOP 10' },
  { title: 'Blade Runner 2099: Battery Low', category: 'Sci-Fi', duration: '2h 18m', year: 2026, rating: '16+', accentTag: '4K HDR' },
  { title: 'It Follows the Delivery Rider', category: 'Horror', duration: '1h 39m', year: 2025, rating: '18+', accentTag: 'THRILLER' },
  { title: 'Jujutsu Kaisen: Tax Season', category: 'Anime', duration: '1h 47m', year: 2026, rating: '16+', accentTag: 'ANIME' },
  { title: 'Vincenzo Runs a Shawarma Spot', category: 'K-Drama', duration: '1h 44m', year: 2025, rating: '16+', accentTag: 'DRAMA' },
  { title: 'Bahubali: The Lost AirPods', category: 'Bollywood', duration: '2h 25m', year: 2026, rating: 'PG-13', accentTag: 'EPIC' },
  { title: 'Dune: Sand in My Sneakers', category: 'Sci-Fi', duration: '2h 34m', year: 2025, rating: 'PG-13', accentTag: 'SCI-FI' },
  { title: 'The Godfather of Jollof', category: 'Nollywood', duration: '2h 12m', year: 2026, rating: '16+', accentTag: 'CLASSIC' },
  { title: 'Superbad Interns', category: 'Comedy', duration: '1h 36m', year: 2024, rating: '16+', accentTag: 'COMEDY' },
  { title: 'Die Hard at the Bank App', category: 'Action', duration: '1h 53m', year: 2026, rating: '16+', accentTag: 'ACTION' },
  { title: 'Get Out of That Ponzi Scheme', category: 'Horror', duration: '1h 45m', year: 2025, rating: '18+', accentTag: 'SUSPENSE' },
  { title: 'Avatar: The Way of Cold Brew', category: 'Hollywood', duration: '2h 48m', year: 2026, rating: 'PG-13', accentTag: 'VISUALS' },
  { title: 'My Love From Another Estate', category: 'K-Drama', duration: '1h 38m', year: 2025, rating: 'PG-13', accentTag: 'ROMANCE' },
  { title: 'Naruto: Shippuden of Hustle', category: 'Anime', duration: '2h 04m', year: 2026, rating: 'PG-13', accentTag: 'ANIME' },
  { title: 'Pathaan & The Lost Remote', category: 'Bollywood', duration: '2h 16m', year: 2025, rating: 'PG-13', accentTag: 'BOLLYWOOD' },
  { title: 'King of Boys: Fintech Wars', category: 'Nollywood', duration: '2h 21m', year: 2026, rating: '18+', accentTag: 'NOLLYWOOD' },
  { title: 'The Matrix: Dark Mode', category: 'Sci-Fi', duration: '2h 11m', year: 2025, rating: '16+', accentTag: 'SCI-FI' },
  { title: 'Rush Hour on Carter Bridge', category: 'Comedy', duration: '1h 40m', year: 2026, rating: 'PG-13', accentTag: 'COMEDY' },
  { title: 'Extraction: Missing Package', category: 'Action', duration: '1h 56m', year: 2025, rating: '18+', accentTag: 'ACTION' },
  { title: 'Insidious: The Low Signal Zone', category: 'Horror', duration: '1h 42m', year: 2026, rating: '16+', accentTag: 'HORROR' },
  { title: 'Spirited Away by Surge Pricing', category: 'Anime', duration: '1h 58m', year: 2025, rating: 'PG', accentTag: 'ANIME' },
  { title: 'Parasite in the Penthouse', category: 'K-Drama', duration: '2h 08m', year: 2026, rating: '18+', accentTag: 'CRITICS PICK' },
  { title: 'Gladiator: Gym Membership', category: 'Hollywood', duration: '2h 29m', year: 2026, rating: '16+', accentTag: 'HOLLYWOOD' },
];

export function buildMoviePosterUrl(title: string, extraSalt?: string | number): string {
  const normalized = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'movie';
  const rawSeed = extraSalt !== undefined ? `${normalized}-${extraSalt}` : normalized;
  const encodedSeed = encodeURIComponent(rawSeed);
  return `https://picsum.photos/seed/${encodedSeed}/300/450`;
}

export const NETFLIX_HOME_MOVIES: NetflixMovie[] = SPOOF_MOVIE_SEEDS.slice(0, 50).map((seed, idx) => ({
  id: `nf_home_${idx + 1}`,
  title: seed.title,
  category: seed.category,
  duration: seed.duration,
  year: seed.year,
  rating: seed.rating,
  accentTag: seed.accentTag,
  palette: POSTER_PALETTES[idx % POSTER_PALETTES.length],
  posterUrl: buildMoviePosterUrl(seed.title, idx + 1),
  synopsis: `When everything goes sideways in ${seed.category} cinema, "${seed.title}" delivers non-stop drama, sharp twists, and unforgettable late-night streaming energy.`,
}));

function randomDuration(): string {
  const hours = Math.random() > 0.38 ? 1 : 2;
  const mins = hours === 1 ? Math.floor(28 + Math.random() * 31) : Math.floor(2 + Math.random() * 38);
  return `${hours}h ${mins.toString().padStart(2, '0')}m`;
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function searchOrGenerateNetflixMovies(
  rawQuery: string,
  selectedCategory: NetflixCategory
): NetflixMovie[] {
  const cleaned = rawQuery.trim();
  if (!cleaned) {
    return NETFLIX_HOME_MOVIES.filter((m) => m.category === selectedCategory);
  }

  const words = cleaned.split(/\s+/).filter(Boolean);
  const firstWord = words[0] || cleaned;
  const baseRoot = firstWord.replace(/[^a-zA-Z0-9]/g, '') || firstWord;
  const lastWord = words[words.length - 1] || firstWord;

  const capFirst = baseRoot.charAt(0).toUpperCase() + baseRoot.slice(1);
  const capLast = lastWord.charAt(0).toUpperCase() + lastWord.slice(1);

  const mainHash = hashString(cleaned + selectedCategory);
  const mainMovie: NetflixMovie = {
    id: `nf_search_main_${mainHash}`,
    title: cleaned,
    category: selectedCategory,
    duration: randomDuration(),
    year: 2026,
    rating: '16+',
    accentTag: 'EXACT MATCH',
    palette: POSTER_PALETTES[mainHash % POSTER_PALETTES.length],
    posterUrl: buildMoviePosterUrl(cleaned, `${selectedCategory.toLowerCase()}-${mainHash}`),
    synopsis: `Official Netflix feature presentation for "${cleaned}" in ${selectedCategory}. Stream instantly in simulated 4K or save a poster edition straight to Photos.`,
    isExactSearchMatch: true,
  };

  // Programmatically generate 3 to 5 related title variations
  const candidatePool = [
    `${capFirst}ly`,
    `${capFirst} and Fun`,
    `The ${capFirst} Story`,
    `${cleaned}: Reloaded`,
    `${capLast} Chronicles`,
    `Return of ${capFirst}`,
    `${capFirst} Uncut`,
  ];

  // Filter out duplicates of exact query, pick 4 or 5 deterministically/randomly (between 3 and 5)
  const uniqueCandidates: string[] = [];
  for (const candidate of candidatePool) {
    if (candidate.toLowerCase() !== cleaned.toLowerCase() && !uniqueCandidates.includes(candidate)) {
      uniqueCandidates.push(candidate);
    }
  }

  const relatedCount = 3 + (mainHash % 3); // 3, 4, or 5 related titles
  const relatedMovies: NetflixMovie[] = uniqueCandidates.slice(0, relatedCount).map((relTitle, idx) => {
    const relHash = hashString(relTitle + idx + selectedCategory);
    return {
      id: `nf_search_rel_${relHash}_${idx}`,
      title: relTitle,
      category: selectedCategory,
      duration: randomDuration(),
      year: 2024 + ((relHash + idx) % 3),
      rating: idx % 2 === 0 ? 'PG-13' : '16+',
      accentTag: 'RELATED',
      palette: POSTER_PALETTES[(mainHash + idx + 1) % POSTER_PALETTES.length],
      posterUrl: buildMoviePosterUrl(relTitle, `${relHash}-${idx + 1}`),
      synopsis: `Inspired by "${cleaned}", "${relTitle}" brings another wild ${selectedCategory} chapter with fresh twists, bold cinematography, and intense pacing.`,
      isGeneratedRelated: true,
    };
  });

  return [mainMovie, ...relatedMovies];
}

export function readNetflixTheme(): NetflixThemeMode {
  const raw = localStorage.getItem(NETFLIX_THEME_KEY);
  if (raw === 'light' || raw === 'dark' || raw === 'red') return raw;
  return 'dark';
}

export function writeNetflixTheme(theme: NetflixThemeMode): void {
  localStorage.setItem(NETFLIX_THEME_KEY, theme);
  window.dispatchEvent(new Event(NETFLIX_STATE_EVENT));
}

export function readNetflixExpiry(): number | null {
  const raw = localStorage.getItem(NETFLIX_EXPIRY_KEY);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function isNetflixSubscriptionActive(nowMs: number = getSimulatedTime()): boolean {
  const expiry = readNetflixExpiry();
  return expiry !== null && expiry > nowMs;
}

export function readNetflixCheckoutSession(): NetflixCheckoutSession | null {
  try {
    const raw = localStorage.getItem(NETFLIX_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.accountNumber) return null;
    return parsed as NetflixCheckoutSession;
  } catch {
    return null;
  }
}

export function getOrCreateNetflixCheckoutSession(): NetflixCheckoutSession {
  const existing = readNetflixCheckoutSession();
  if (existing && String(existing.accountNumber).length === 10) {
    return existing;
  }

  const session: NetflixCheckoutSession = {
    sessionId: `nf_chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    accountNumber: generateTenDigitAccountNumber(),
    accountName: 'Netflix NG',
    amountNGN: NETFLIX_SUBSCRIPTION_PRICE_NGN,
    createdAt: getSimulatedTime(),
  };
  localStorage.setItem(NETFLIX_CHECKOUT_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(NETFLIX_STATE_EVENT));
  return session;
}

export function clearNetflixCheckoutSession(): void {
  localStorage.removeItem(NETFLIX_CHECKOUT_KEY);
  window.dispatchEvent(new Event(NETFLIX_STATE_EVENT));
}

export function findMatchingNetflixMoniPayTransfer(session: NetflixCheckoutSession): string | null {
  const targetAcct = String(session.accountNumber).trim();
  const targetAmount = Number(session.amountNGN);
  const consumed = new Set(readConsumedTxIds());

  try {
    const raw = localStorage.getItem('monipay_transactions');
    const txs = raw ? JSON.parse(raw) : [];
    if (Array.isArray(txs)) {
      for (const tx of txs) {
        if (!tx || typeof tx !== 'object') continue;
        const txId = String(tx.id || '');
        if (!txId || consumed.has(txId)) continue;
        const isOutbound = tx.type === 'outbound' || tx.txType === 'Send';
        if (!isOutbound) continue;
        if (tx.processingStatus && tx.processingStatus !== 'Successful') continue;
        const acctMatch = String(tx.accountNo || '').trim() === targetAcct;
        const amtMatch = Math.abs(Number(tx.amount) - targetAmount) < 0.5;
        if (acctMatch && amtMatch) {
          return txId;
        }
      }
    }
  } catch {
    // ignore parse errors
  }

  return null;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function dispatchNetflixEmail(params: {
  sender: string;
  senderEmail: string;
  subject: string;
  preview: string;
  body: string;
  htmlBody: string;
  systemTimeMs: number;
}): void {
  const userName = readPolancoUserName();
  const userEmail = `${userName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@gmail.com`;
  const simDate = new Date(params.systemTimeMs);
  const timeStr = simDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const gmailEntry = {
    id: `netflix_mail_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sender: params.sender,
    senderEmail: params.senderEmail,
    toName: userName,
    toEmail: userEmail,
    subject: params.subject,
    preview: params.preview,
    body: params.body,
    htmlBody: params.htmlBody,
    time: timeStr,
    timestamp: simDate.toISOString(),
    read: false,
  };

  try {
    const existingGmailStr = localStorage.getItem('gmailInbox');
    const existingGmail = existingGmailStr ? JSON.parse(existingGmailStr) : [];
    const updatedGmail = Array.isArray(existingGmail) ? [gmailEntry, ...existingGmail] : [gmailEntry];
    localStorage.setItem('gmailInbox', JSON.stringify(updatedGmail));
  } catch {
    localStorage.setItem('gmailInbox', JSON.stringify([gmailEntry]));
  }

  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: params.sender,
        senderEmail: params.senderEmail,
        toName: userName,
        toEmail: userEmail,
        subject: params.subject,
        preview: params.preview,
        body: params.body,
        htmlBody: params.htmlBody,
      },
    })
  );
}

export function completeNetflixSubscriptionPayment(
  session: NetflixCheckoutSession,
  matchedTxId: string
): number {
  markTxIdConsumed(matchedTxId);
  const nowSim = getSimulatedTime();
  const nextExpiry = nowSim + NETFLIX_SUBSCRIPTION_DURATION_MS;

  localStorage.setItem(NETFLIX_EXPIRY_KEY, String(nextExpiry));
  localStorage.removeItem(NETFLIX_WARNING_KEY);
  localStorage.removeItem(NETFLIX_CHECKOUT_KEY);

  const userName = escapeHtml(readPolancoUserName());
  const startDateStr = new Date(nowSim).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const expiryDateStr = new Date(nextExpiry).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const subject = 'Subscription Confirmed: Welcome to Netflix NG!';
  const preview = `Your ₦3,000 Netflix NG subscription is now active for 30 days (through ${expiryDateStr}).`;

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #fecaca;">
      <div style="background:linear-gradient(135deg,#000000 0%,#7f0909 55%,#e50914 100%);padding:20px 18px;color:#ffffff;">
        <div style="font-size:10px;letter-spacing:2.5px;text-transform:uppercase;color:#fca5a5;font-weight:800;">NETFLIX NG • SUBSCRIPTION CONFIRMED</div>
        <h2 style="margin:6px 0 4px;font-size:18px;font-weight:900;">Welcome to Unlimited Streaming</h2>
        <div style="font-size:11.5px;color:#fee2e2;">30-Day Premium Billing Cycle Activated</div>
      </div>

      <div style="padding:16px;font-size:12px;line-height:1.65;">
        <p style="margin:0 0 10px;">Hi <strong>${userName}</strong>,</p>
        <p style="margin:0 0 12px;color:#3f3f46;">
          Thank you for subscribing to <strong>Netflix NG</strong>! Your MoniPay transfer of <strong>₦3,000</strong> to account <strong>#${escapeHtml(session.accountNumber)}</strong> has been verified, and full access to Home streaming, Dynamic Search, and Offline Photos Downloads is now unlocked.
        </p>

        <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:12px;margin:14px 0;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#991b1b;font-weight:800;margin-bottom:6px;">Billing &amp; Membership Summary</div>
          <p style="margin:0;font-size:11.5px;color:#7f1d1d;">
            <strong>Plan:</strong> Netflix NG Unlimited (All Categories)<br/>
            <strong>Amount Paid:</strong> ₦3,000.00 via MoniPay<br/>
            <strong>Billing Cycle:</strong> 30 Days (720 Hours Simulated)<br/>
            <strong>Activated On:</strong> ${escapeHtml(startDateStr)}<br/>
            <strong>Next Renewal Date:</strong> ${escapeHtml(expiryDateStr)}
          </p>
        </div>

        <p style="margin:0 0 10px;color:#52525b;font-size:11.5px;">
          We will send you an automated billing reminder <strong>3 days before your subscription expires</strong> so you never lose access to your watchlist. You can check your exact countdown timer anytime inside <strong>Netflix &rarr; Settings</strong>.
        </p>

        <p style="margin:12px 0 0;font-weight:700;color:#b91c1c;">
          Happy Streaming,<br/>
          Netflix NG Membership Team<br/>
          <span style="font-weight:500;color:#71717a;font-size:10.5px;">billing@netflix.ng</span>
        </p>
      </div>
    </div>
  `;

  const body = [
    `Hi ${readPolancoUserName()},`,
    ``,
    `Welcome to Netflix NG! Your MoniPay payment of ₦3,000 (Account #${session.accountNumber}) is confirmed.`,
    `Plan: Netflix NG 30-Day Billing Cycle`,
    `Activated: ${startDateStr}`,
    `Expires On: ${expiryDateStr}`,
    ``,
    `Enjoy unlimited streaming across Hollywood, Nollywood, Bollywood, K-Drama, Anime, Sci-Fi, Horror, Comedy & Action.`,
  ].join('\n');

  dispatchNetflixEmail({
    sender: 'Netflix NG',
    senderEmail: 'billing@netflix.ng',
    subject,
    preview,
    body,
    htmlBody,
    systemTimeMs: nowSim,
  });

  window.dispatchEvent(new Event(NETFLIX_STATE_EVENT));
  return nextExpiry;
}

export function evaluateNetflixSubscriptionStatus(): {
  expiryMs: number | null;
  remainingMs: number;
  isActive: boolean;
  warningDispatchedNow: boolean;
} {
  const expiryMs = readNetflixExpiry();
  const nowSim = getSimulatedTime();

  if (expiryMs === null) {
    return {
      expiryMs: null,
      remainingMs: 0,
      isActive: false,
      warningDispatchedNow: false,
    };
  }

  const remainingMs = Math.max(0, expiryMs - nowSim);
  const isActive = expiryMs > nowSim;
  let warningDispatchedNow = false;

  if (isActive && remainingMs > 0 && remainingMs < NETFLIX_WARNING_THRESHOLD_MS) {
    const alreadyWarnedFor = localStorage.getItem(NETFLIX_WARNING_KEY);
    if (alreadyWarnedFor !== String(expiryMs)) {
      localStorage.setItem(NETFLIX_WARNING_KEY, String(expiryMs));
      warningDispatchedNow = true;

      const userName = escapeHtml(readPolancoUserName());
      const daysLeft = Math.floor(remainingMs / 86_400_000);
      const hoursLeft = Math.floor((remainingMs % 86_400_000) / 3_600_000);
      const minsLeft = Math.floor((remainingMs % 3_600_000) / 60_000);
      const expiryDateStr = new Date(expiryMs).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const subject = 'Action Required: Subscription Expiring Soon';
      const preview = `Your Netflix NG subscription expires in ${daysLeft}d ${hoursLeft}h ${minsLeft}m. Renew for ₦3,000 to avoid lockouts.`;

      const htmlBody = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;background:#ffffff;border-radius:14px;overflow:hidden;border:2px solid #dc2626;">
          <div style="background:linear-gradient(135deg,#450a0a 0%,#991b1b 55%,#dc2626 100%);padding:18px 16px;color:#ffffff;">
            <div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#fecaca;font-weight:900;">URGENT BILLING NOTICE • NETFLIX NG</div>
            <h2 style="margin:6px 0 2px;font-size:16px;font-weight:900;">Action Required: Subscription Expiring Soon</h2>
            <div style="font-size:11px;color:#fee2e2;">Less than 3 days remaining on your active billing cycle</div>
          </div>

          <div style="padding:16px;font-size:12px;line-height:1.65;">
            <p style="margin:0 0 10px;">Urgent Notice for <strong>${userName}</strong>,</p>
            <p style="margin:0 0 12px;color:#3f3f46;">
              Your <strong>Netflix NG</strong> membership has dropped below the <strong>3-day renewal threshold</strong>. Once the countdown hits zero, your Home and Search streaming libraries will be locked behind the subscription paywall.
            </p>

            <div style="background:#fef2f2;border:1px solid #fca5a5;border-radius:12px;padding:12px;margin:14px 0;">
              <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#991b1b;font-weight:800;margin-bottom:6px;">Expiration Telemetry</div>
              <p style="margin:0;font-size:11.5px;color:#7f1d1d;">
                <strong>Time Remaining:</strong> ${daysLeft}d ${hoursLeft.toString().padStart(2, '0')}h ${minsLeft.toString().padStart(2, '0')}m<br/>
                <strong>Scheduled Cutoff:</strong> ${escapeHtml(expiryDateStr)}<br/>
                <strong>Renewal Rate:</strong> ₦3,000 (30 Days via MoniPay)
              </p>
            </div>

            <p style="margin:0;color:#52525b;font-size:11.5px;">
              Open <strong>Netflix &rarr; Settings</strong> and tap <strong>Renew Subscription</strong> to extend your plan seamlessly.
            </p>
            <p style="margin:12px 0 0;font-weight:700;color:#991b1b;">
              Netflix NG Billing &amp; Retention<br/>
              <span style="font-weight:500;color:#71717a;font-size:10.5px;">billing@netflix.ng</span>
            </p>
          </div>
        </div>
      `;

      const body = [
        `URGENT: Action Required - Subscription Expiring Soon`,
        ``,
        `Hi ${readPolancoUserName()},`,
        `Your Netflix NG subscription has less than 3 days remaining (${daysLeft}d ${hoursLeft}h ${minsLeft}m left, expires ${expiryDateStr}).`,
        `Open Netflix -> Settings -> Renew Subscription (₦3,000) to avoid interruption.`,
      ].join('\n');

      dispatchNetflixEmail({
        sender: 'Netflix Billing',
        senderEmail: 'billing@netflix.ng',
        subject,
        preview,
        body,
        htmlBody,
        systemTimeMs: nowSim,
      });
    }
  }

  return {
    expiryMs,
    remainingMs,
    isActive,
    warningDispatchedNow,
  };
}

export async function readNetflixDownloadedPhotos(): Promise<NetflixPhotoRecord[]> {
  const stored = await getHeavyItem<NetflixPhotoRecord[]>(NETFLIX_DOWNLOADED_PHOTOS_IDB_KEY);
  return Array.isArray(stored) ? stored : [];
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateAndSaveNetflixPosterToPhotos(
  movie: NetflixMovie
): Promise<NetflixPhotoRecord> {
  const width = 600;
  const height = 900;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context');
  }

  const [bgDark, bgMid, accent] = movie.palette;

  // Cinematic gradient backdrop
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, bgDark);
  grad.addColorStop(0.55, bgMid);
  grad.addColorStop(1, '#09090b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Attempt to composite the movie's unique generated poster image cleanly
  if (movie.posterUrl) {
    try {
      const resp = await fetch(movie.posterUrl, { mode: 'cors' });
      if (resp.ok) {
        const imgBlob = await resp.blob();
        const objUrl = URL.createObjectURL(imgBlob);
        try {
          const loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
            const imgEl = new Image();
            imgEl.onload = () => resolve(imgEl);
            imgEl.onerror = () => reject(new Error('Image load failed'));
            imgEl.src = objUrl;
          });
          ctx.save();
          ctx.globalAlpha = 0.72;
          ctx.drawImage(loadedImg, 0, 0, width, height);
          ctx.restore();
          const scrim = ctx.createLinearGradient(0, 0, 0, height);
          scrim.addColorStop(0, 'rgba(0,0,0,0.35)');
          scrim.addColorStop(0.5, 'rgba(0,0,0,0.45)');
          scrim.addColorStop(1, 'rgba(0,0,0,0.92)');
          ctx.fillStyle = scrim;
          ctx.fillRect(0, 0, width, height);
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      }
    } catch {
      // Fall back to rich gradient backdrop if offline or CORS blocked
    }
  }

  // Subtle spotlight glow
  const glow = ctx.createRadialGradient(width * 0.5, height * 0.34, 20, width * 0.5, height * 0.34, 340);
  glow.addColorStop(0, accent + '66');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Decorative film strip lines
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Top "N" series badge
  ctx.fillStyle = '#e50914';
  ctx.fillRect(52, 56, 36, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('N', 58, 92);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 18px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('NETFLIX ORIGINAL EDITION', 102, 87);

  // Center stylized film emblem
  ctx.beginPath();
  ctx.arc(width / 2, height * 0.38, 96, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();

  // Play triangle inside emblem
  ctx.beginPath();
  ctx.moveTo(width / 2 - 22, height * 0.38 - 32);
  ctx.lineTo(width / 2 + 38, height * 0.38);
  ctx.lineTo(width / 2 - 22, height * 0.38 + 32);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Category & Duration pills
  ctx.fillStyle = accent;
  ctx.fillRect(52, height * 0.56, 180, 34);
  ctx.fillStyle = '#09090b';
  ctx.font = '800 16px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(movie.category.toUpperCase(), 66, height * 0.56 + 23);

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(246, height * 0.56, 130, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 16px monospace';
  ctx.fillText(movie.duration, 264, height * 0.56 + 23);

  // Movie Title (wrapped cleanly)
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px -apple-system, BlinkMacSystemFont, sans-serif';
  const titleLines = wrapCanvasText(ctx, movie.title, width - 104).slice(0, 4);
  let textY = height * 0.65;
  for (const line of titleLines) {
    ctx.fillText(line, 52, textY);
    textY += 52;
  }

  // Watermark Banner at bottom
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.fillRect(24, height - 108, width - 48, 84);
  ctx.fillStyle = '#e50914';
  ctx.fillRect(24, height - 108, 10, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 22px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('Netflix Download', 52, height - 66);

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '600 14px monospace';
  ctx.fillText(
    `OFFLINE HD • ${movie.year} • ${movie.rating}`,
    52,
    height - 42
  );

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  canvas.width = 0;
  canvas.height = 0;

  const record: NetflixPhotoRecord = {
    id: `nf_photo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    movieId: movie.id,
    title: movie.title,
    category: movie.category,
    duration: movie.duration,
    downloadedAt: getSimulatedTime(),
    dataUrl,
  };

  const existing = await readNetflixDownloadedPhotos();
  const next = [record, ...existing.filter((item) => item.movieId !== movie.id)];
  await setHeavyItem(NETFLIX_DOWNLOADED_PHOTOS_IDB_KEY, next);
  window.dispatchEvent(new Event(IOS_PHOTOS_IDB_UPDATED_EVENT));
  return record;
}

export function formatCountdown(remainingMs: number): string {
  const safe = Math.max(0, remainingMs);
  const days = Math.floor(safe / 86_400_000);
  const hours = Math.floor((safe % 86_400_000) / 3_600_000);
  const mins = Math.floor((safe % 3_600_000) / 60_000);
  const secs = Math.floor((safe % 60_000) / 1000);
  return `${days}d ${hours.toString().padStart(2, '0')}:${mins
    .toString()
    .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
