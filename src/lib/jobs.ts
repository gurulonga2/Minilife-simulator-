import { getSimulatedTime } from './time';
import { getLiveVpnSnapshot, type LiveVpnSnapshot } from './blueSurvey';
import { pushSystemNotification } from './notifications';

export const JOBS_STORAGE_KEY = 'jobs_app_state_v1';
export const JOBS_STATE_EVENT = 'jobs_app_state_updated';

export const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
export const REAPPLY_COOLDOWN_MS = 2 * 60 * 60 * 1000; // 2 hours simulated cooldown after firing
export const MAX_WORK_STRIKES = 3;

export type JobTier = 'entry' | 'remote' | 'skilled';

export interface JobMiniTaskPrompt {
  id: string;
  label: string;
  context: string;
  options: string[];
  correctIndex: number;
}

export interface JobScreeningQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface JobDefinition {
  id: string;
  title: string;
  company: string;
  tier: JobTier;
  payMinNGN: number;
  payMaxNGN: number;
  shiftDurationSec: number; // simulated & wall seconds (real-time playable)
  requiredShifts: number;
  requiresZeroStrikes: boolean;
  requiresVpn: boolean;
  requiresPremiumRegion: boolean; // US / UK / CA / AU
  requiresInterview: boolean;
  summary: string;
  taskLabel: string;
  taskPool: JobMiniTaskPrompt[];
  interviewPool?: JobScreeningQuestion[];
}

export interface ActiveJobState {
  jobId: string;
  jobTitle: string;
  company: string;
  tier: JobTier;
  hiredAt: number;
  streak: number;
}

export interface ActiveShiftState {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  tier: JobTier;
  startedAt: number;
  endsAt: number;
  durationSec: number;
  basePayNGN: number;
  vpnSignature: string; // e.g. "off:LOCAL" or "premium:US"
  vpnLabel: string;
  tasks: JobMiniTaskPrompt[];
  taskAnswers: Record<string, number>;
  taskSubmitted: boolean;
  taskScore: number; // number correct
  taskTotal: number;
  checkInNotified: boolean;
}

export interface JobPayoutRecord {
  id: string;
  shiftId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  tier: JobTier;
  completedAt: number;
  payoutAt: number;
  clearedAt?: number;
  basePayNGN: number;
  bonusPayNGN: number;
  totalPayNGN: number;
  accuracyPct: number;
  status: 'pending' | 'cleared';
  destinationAccount: string;
  monipayRefId?: string;
}

export interface JobsStore {
  monipayAccountNumber: string; // Exact MoniPay account number verified in Settings
  monipayAccountVerifiedAt: number | null;
  activeJob: ActiveJobState | null;
  activeShift: ActiveShiftState | null;
  totalCompletedShifts: number;
  workStrikes: number;
  reapplyCooldownUntil: number | null;
  passedInterviews: string[]; // jobIds whose screening interview was passed
  payouts: JobPayoutRecord[];
  lastEventMessage: string | null;
  lastEventTone: 'ok' | 'warn' | 'err' | null;
  lastEventAt: number | null;
}

export const PREMIUM_REGIONS_LABEL = 'US / UK / CA / AU';

export const JOB_CATALOG: JobDefinition[] = [
  // ================= ENTRY-LEVEL & LOCAL GIGS (No VPN, 0 shifts) =================
  {
    id: 'data_entry_clerk',
    title: 'Data Entry Clerk',
    company: 'Apex Records NG',
    tier: 'entry',
    payMinNGN: 2500,
    payMaxNGN: 4000,
    shiftDurationSec: 45,
    requiredShifts: 0,
    requiresZeroStrikes: false,
    requiresVpn: false,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Copy and verify short customer names, IDs, and invoice amounts; flag typos.',
    taskLabel: 'Data Verification Check',
    taskPool: [
      {
        id: 'de1',
        label: 'Verify Customer ID',
        context: 'Source: INV-40892 | Tunde Bakare | ₦14,500',
        options: ['Exact match: INV-40892', 'INV-40982', 'INV-40829', 'INV-48092'],
        correctIndex: 0,
      },
      {
        id: 'de2',
        label: 'Spot the Typo',
        context: 'Original: Chinedu Okafor — Entries below:',
        options: ['Chinedu Okafor', 'Chinedu Okafor ', 'Chinedu Okafro (typo)', 'Chinedu Okafor.'],
        correctIndex: 2,
      },
      {
        id: 'de3',
        label: 'Confirm Ledger Amount',
        context: 'Receipt reads: ₦28,750.00 (Ref: #991A)',
        options: ['₦28,570.00', '₦28,750.00', '₦27,850.00', '₦28,075.00'],
        correctIndex: 1,
      },
      {
        id: 'de4',
        label: 'Flag Wrong Account Digit',
        context: 'Master Sheet: 8104923811',
        options: ['8104923811', '8104923811 (Verified)', '8104928311 (Mismatch)', 'Match confirmed'],
        correctIndex: 2,
      },
    ],
  },
  {
    id: 'local_dispatch_runner',
    title: 'Local Dispatch / Delivery Runner',
    company: 'SwiftDrop Lagos',
    tier: 'entry',
    payMinNGN: 3500,
    payMaxNGN: 5500,
    shiftDurationSec: 45,
    requiredShifts: 0,
    requiresZeroStrikes: false,
    requiresVpn: false,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Accept a delivery route and tap through pickup and drop-off checkpoints before time runs out.',
    taskLabel: 'Route Checkpoint Dispatch',
    taskPool: [
      {
        id: 'ld1',
        label: 'Checkpoint 1: Pickup',
        context: 'Parcel #SD-214 ready at Ikeja Hub. Next step?',
        options: ['Skip pickup & mark delivered', 'Confirm parcel scan at Ikeja Hub', 'Cancel rider shift', 'Leave parcel at gate'],
        correctIndex: 1,
      },
      {
        id: 'ld2',
        label: 'Checkpoint 2: Traffic Detour',
        context: 'Third Mainland Bridge has heavy gridlock (+25m). Best call?',
        options: ['Park and wait 1 hour', 'Take Eko Bridge alternate route', 'Turn off phone', 'Return package'],
        correctIndex: 1,
      },
      {
        id: 'ld3',
        label: 'Checkpoint 3: Drop-Off Proof',
        context: 'Customer at Lekki Phase 1 answered. Complete handoff:',
        options: ['Drop outside without notice', 'Collect recipient OTP & confirm drop-off', 'Throw over fence', 'Delay until tomorrow'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'store_inventory_clerk',
    title: 'Store Inventory Clerk',
    company: 'MegaMart Retail',
    tier: 'entry',
    payMinNGN: 3000,
    payMaxNGN: 4500,
    shiftDurationSec: 45,
    requiredShifts: 0,
    requiresZeroStrikes: false,
    requiresVpn: false,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Count listed shelf items and spot stock mismatches against the system sheet.',
    taskLabel: 'Shelf Stock Audit',
    taskPool: [
      {
        id: 'si1',
        label: 'Aisle 2 Rice Bags',
        context: 'System says: 24 bags. Shelf shows: 6 + 6 + 6 + 4 bags.',
        options: ['Matches exactly (24)', 'Short by 2 bags (22 counted)', 'Over by 2 bags (26)', 'Out of stock'],
        correctIndex: 1,
      },
      {
        id: 'si2',
        label: 'Aisle 4 Bottled Water',
        context: 'System: 15 packs. Floor: 3 rows × 5 packs.',
        options: ['Short by 3', 'Over by 5', 'Matches exactly (15)', 'Missing barcode'],
        correctIndex: 2,
      },
      {
        id: 'si3',
        label: 'Flag Expired Batch',
        context: 'Milk Carton Lot #B19 expires 2026-12-20 (Today: Dec 28).',
        options: ['Leave on front shelf', 'Flag & pull expired batch', 'Discount by ₦10', 'Mix with fresh stock'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'event_helper_usher',
    title: 'Event Helper / Usher',
    company: 'PrimeHall Events',
    tier: 'entry',
    payMinNGN: 4000,
    payMaxNGN: 6000,
    shiftDurationSec: 50,
    requiredShifts: 0,
    requiresZeroStrikes: false,
    requiresVpn: false,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Cover guest seating and respond to quick floor attendance check-ins during your shift.',
    taskLabel: 'Attendance & Floor Check-In',
    taskPool: [
      {
        id: 'eh1',
        label: 'Check-In #1: VIP Gate',
        context: 'Supervisor pinged: Confirm guest wristband color for Table 1–4.',
        options: ['Gold VIP Wristband', 'Ignore radio ping', 'No wristband needed', 'Leave gate unguarded'],
        correctIndex: 0,
      },
      {
        id: 'eh2',
        label: 'Guest Direction',
        context: 'A guest asks where Registration Desk B is located.',
        options: ['Shrug and walk away', 'Politely escort/direct them to East Lobby', 'Send them outside', 'Tell them event ended'],
        correctIndex: 1,
      },
      {
        id: 'eh3',
        label: 'Check-In #2: Headcount',
        context: 'Stage manager asks: Are you still on station at Section C?',
        options: ['Confirm present & seating steady', 'Go home early', 'Turn off badge', 'Mute notifications'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'warehouse_packer',
    title: 'Warehouse Packer',
    company: 'KwikFulfill Depot',
    tier: 'entry',
    payMinNGN: 3000,
    payMaxNGN: 5000,
    shiftDurationSec: 45,
    requiredShifts: 0,
    requiresZeroStrikes: false,
    requiresVpn: false,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Match incoming order codes to the correct shipping box and fragile label quickly.',
    taskLabel: 'Order-to-Box Matching',
    taskPool: [
      {
        id: 'wp1',
        label: 'Fragile Glassware Order',
        context: 'Order #KF-881: 2 Ceramic Mugs',
        options: ['Thin poly mailer', 'Bubble wrap + Fragile Box M', 'Open paper bag', 'No padding needed'],
        correctIndex: 1,
      },
      {
        id: 'wp2',
        label: 'Match Shipping Label',
        context: 'Order #KF-902 → Destination: Abuja Central',
        options: ['Label: ABJ-902 (Abuja)', 'Label: PHC-902 (Port Harcourt)', 'Label: LOS-209 (Lagos)', 'Label: KAN-902 (Kano)'],
        correctIndex: 0,
      },
      {
        id: 'wp3',
        label: 'Weight Check',
        context: 'Max box limit: 5kg. Items weigh: 2.2kg + 1.9kg + 0.6kg.',
        options: ['Over limit — reject', '4.7kg — safe to seal & ship', 'Split into 4 boxes', 'Needs pallet crane'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'rideshare_errand_driver',
    title: 'Ride-Share / Errand Driver',
    company: 'CityGo Mobility',
    tier: 'entry',
    payMinNGN: 4500,
    payMaxNGN: 7000,
    shiftDurationSec: 50,
    requiredShifts: 0,
    requiresZeroStrikes: false,
    requiresVpn: false,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Complete timed trips and pick the smartest route when sudden traffic alerts pop up.',
    taskLabel: 'Live Trip Navigation',
    taskPool: [
      {
        id: 'rs1',
        label: 'Pickup Verification',
        context: 'Rider waiting at VI Roundabout. PIN code in app: 4821.',
        options: ['Drive off without checking', 'Confirm rider PIN 4821 before starting trip', 'Demand cash off-app', 'Cancel at curb'],
        correctIndex: 1,
      },
      {
        id: 'rs2',
        label: 'Traffic Alert: Express Closure',
        context: 'Lane blocked ahead (+18 min delay). Route options:',
        options: ['Stay parked in lane', 'Reroute via Ring Road bypass (+4 min)', 'Drive against traffic', 'End trip early'],
        correctIndex: 1,
      },
      {
        id: 'rs3',
        label: 'Drop-Off Protocol',
        context: 'Arrived safely at Airport Terminal 2.',
        options: ['Let rider out safely & tap Complete Trip', 'Keep meter running', 'Drop on highway shoulder', 'Ignore destination'],
        correctIndex: 0,
      },
    ],
  },

  // ================= REMOTE & DIGITAL JOBS (3+ shifts, VPN ON) =================
  {
    id: 'remote_support_agent',
    title: 'Remote Customer Support Agent',
    company: 'HelpDesk Global',
    tier: 'remote',
    payMinNGN: 8000,
    payMaxNGN: 12000,
    shiftDurationSec: 60,
    requiredShifts: 3,
    requiresZeroStrikes: false,
    requiresVpn: true,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Reply to live NPC support tickets using polite, policy-correct resolutions.',
    taskLabel: 'Ticket Queue Response',
    taskPool: [
      {
        id: 'cs1',
        label: 'Ticket #441: Delayed Order',
        context: 'Customer: "My parcel is 2 days late! Where is it?"',
        options: [
          'Not my problem, wait.',
          'Apologize sincerely, share tracking ETA & escalate delay.',
          'Send a fake delivery link.',
          'Close ticket without replying.',
        ],
        correctIndex: 1,
      },
      {
        id: 'cs2',
        label: 'Ticket #448: Password Reset',
        context: 'Customer asks for their password to be emailed in plain text.',
        options: [
          'Read password out loud in chat.',
          'Politely explain security policy & send official reset link.',
          'Ask for their bank PIN first.',
          'Disable their account permanently.',
        ],
        correctIndex: 1,
      },
      {
        id: 'cs3',
        label: 'Ticket #452: Refund Policy',
        context: 'Unused item returned within 7 days (policy allows 14 days).',
        options: [
          'Approve full refund per 14-day return policy.',
          'Refuse refund angrily.',
          'Tell them to resell it online.',
          'Ignore the message.',
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'content_moderator',
    title: 'Content Moderator',
    company: 'TrustFeed Ops',
    tier: 'remote',
    payMinNGN: 10000,
    payMaxNGN: 15000,
    shiftDurationSec: 60,
    requiredShifts: 3,
    requiresZeroStrikes: false,
    requiresVpn: true,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Review sample posts and comments and decide whether to Approve or Flag violations.',
    taskLabel: 'Safety Queue Review',
    taskPool: [
      {
        id: 'cm1',
        label: 'Post Review #1',
        context: '"DM me for free doubled crypto — send $200 to unlock $2,000!"',
        options: ['Approve post', 'Flag: Financial scam / phishing'],
        correctIndex: 1,
      },
      {
        id: 'cm2',
        label: 'Post Review #2',
        context: '"Made homemade Jollof rice today with fried plantain!"',
        options: ['Approve post', 'Flag: Policy violation'],
        correctIndex: 0,
      },
      {
        id: 'cm3',
        label: 'Post Review #3',
        context: '"Posting my neighbor\'s home address & phone number so people harass him."',
        options: ['Approve post', 'Flag: Doxxing / harassment'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'virtual_assistant',
    title: 'Virtual Assistant',
    company: 'CloudAssist Studio',
    tier: 'remote',
    payMinNGN: 9000,
    payMaxNGN: 14000,
    shiftDurationSec: 60,
    requiredShifts: 3,
    requiresZeroStrikes: false,
    requiresVpn: true,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Sort calendar invites, prioritize inbox subjects, and organize reminders cleanly.',
    taskLabel: 'Executive Inbox Triage',
    taskPool: [
      {
        id: 'va1',
        label: 'Priority Inbox Sort',
        context: 'Which email requires IMMEDIATE executive action?',
        options: ['Weekly store coupon newsletter', 'Signed contract expires today at 5PM', 'Social media like notification', 'Promo webinar invite next month'],
        correctIndex: 1,
      },
      {
        id: 'va2',
        label: 'Calendar Conflict',
        context: 'Board call (2PM–3PM) overlaps with dentist checkup (2:30PM).',
        options: ['Leave both colliding', 'Propose rescheduling dentist & keep board call', 'Cancel board call silently', 'Delete calendar'],
        correctIndex: 1,
      },
      {
        id: 'va3',
        label: 'Reminder Setup',
        context: 'Client asked for a follow-up invoice in 3 business days.',
        options: ['Set reminder for 3 business days at 9AM', 'Forget it until next year', 'Send random email now', 'Block client'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'social_media_manager',
    title: 'Social Media Manager',
    company: 'PulseBrand Agency',
    tier: 'remote',
    payMinNGN: 12000,
    payMaxNGN: 18000,
    shiftDurationSec: 60,
    requiredShifts: 3,
    requiresZeroStrikes: false,
    requiresVpn: true,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Pick the highest-converting caption and hashtag combo for mock client campaigns.',
    taskLabel: 'Campaign Caption Selector',
    taskPool: [
      {
        id: 'sm1',
        label: 'Coffee Shop Launch Post',
        context: 'Brand tone: Warm, inviting, local craft coffee.',
        options: [
          'buy coffee now pls ok',
          'Freshly roasted every morning. Come grab your cup! #CraftCoffee #MorningBrew',
          'CLICK FREE LINK NOW!!! #Scam #Cash',
          'We might open maybe sometime.',
        ],
        correctIndex: 1,
      },
      {
        id: 'sm2',
        label: 'Tech Accessory Giveaway',
        context: 'Goal: Clear rules & high engagement.',
        options: [
          'Like, follow & tag a friend to enter our wireless earbuds giveaway! #TechGiveaway',
          'Post your bank BVN below to win.',
          'Giveaway maybe fake idk',
          'No hashtags, just dot "."',
        ],
        correctIndex: 0,
      },
      {
        id: 'sm3',
        label: 'Best Hashtag Set (Fitness)',
        context: 'Reaching home-workout beginners.',
        options: ['#FitnessTips #HomeWorkout #HealthyLiving', '#TaxAudit #CarRepair #Pizza', '#FollowForFollow #Spam4Spam', '#NoHashtags'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'transcriptionist',
    title: 'Transcriptionist',
    company: 'ClearVoice Media',
    tier: 'remote',
    payMinNGN: 8000,
    payMaxNGN: 13000,
    shiftDurationSec: 60,
    requiredShifts: 3,
    requiresZeroStrikes: false,
    requiresVpn: true,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Transcribe and match short spoken lines cleanly with exact punctuation and accuracy.',
    taskLabel: 'Transcript Accuracy Check',
    taskPool: [
      {
        id: 'tr1',
        label: 'Line #1 Verification',
        context: 'Audio cue: "Quarterly revenue grew by fourteen percent."',
        options: [
          'Quarterly revenue grew by forty percent.',
          'Quarterly revenue grew by 14 percent.',
          'Quarterly venue grew by 14%.',
          'Quarterly revenue blew by 14 percent.',
        ],
        correctIndex: 1,
      },
      {
        id: 'tr2',
        label: 'Punctuation Fix',
        context: 'Audio cue: "Wait, did they confirm Tuesday or Thursday?"',
        options: [
          'Wait did they confirm Tuesday or Thursday.',
          'Wait, did they confirm Tuesday or Thursday?',
          'Weight, did they confirm Tuesday, or Thursday!',
          'Wait; did they confirm tuesday or thursday',
        ],
        correctIndex: 1,
      },
      {
        id: 'tr3',
        label: 'Speaker Label',
        context: 'Host asks a question, then guest answers.',
        options: [
          'Merge both into one sentence',
          'Label [Host]: question, then [Guest]: answer',
          'Delete the question',
          'Use random emojis instead of names',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'ad_copy_reviewer',
    title: 'Ad Copy Reviewer',
    company: 'AdGuard Digital',
    tier: 'remote',
    payMinNGN: 10000,
    payMaxNGN: 16000,
    shiftDurationSec: 60,
    requiredShifts: 3,
    requiresZeroStrikes: false,
    requiresVpn: true,
    requiresPremiumRegion: false,
    requiresInterview: false,
    summary: 'Spot banned keywords, exaggerated claims, or formatting errors in draft ad copy.',
    taskLabel: 'Ad Policy Inspection',
    taskPool: [
      {
        id: 'ac1',
        label: 'Draft Ad #1',
        context: '"Guaranteed 1000% profit overnight with zero risk!!"',
        options: ['Approve — compliant copy', 'Reject — banned unrealistic profit guarantee'],
        correctIndex: 1,
      },
      {
        id: 'ac2',
        label: 'Draft Ad #2',
        context: '"Save 20% on running shoes this weekend. Terms apply."',
        options: ['Approve — clear & policy-safe', 'Reject — misleading claim'],
        correctIndex: 0,
      },
      {
        id: 'ac3',
        label: 'Formatting Check',
        context: '"GET FREE@@@ $$$ CLICK HERE NOW!!!"',
        options: ['Approve draft', 'Reject — excessive caps & spam symbols'],
        correctIndex: 1,
      },
    ],
  },

  // ================= HIGH-PAYING & SKILLED ROLES (8+ shifts, 0 strikes, Premium VPN US/UK/CA/AU, Interview) =================
  {
    id: 'app_qa_tester',
    title: 'App QA Tester',
    company: 'NorthStar Labs (US)',
    tier: 'skilled',
    payMinNGN: 25000,
    payMaxNGN: 35000,
    shiftDurationSec: 70,
    requiredShifts: 8,
    requiresZeroStrikes: true,
    requiresVpn: true,
    requiresPremiumRegion: true,
    requiresInterview: true,
    summary: 'Inspect short app logs and screen states to catch broken buttons and state bugs.',
    taskLabel: 'QA Bug Triage',
    taskPool: [
      {
        id: 'qa1',
        label: 'Log Inspection #1',
        context: 'Checkout screen: Total is $50, Pay button fires chargeAmount = 0.',
        options: ['Expected behavior', 'Critical Bug: Zero charge payload on Pay click', 'Minor typo', 'Ignore log'],
        correctIndex: 1,
      },
      {
        id: 'qa2',
        label: 'Log Inspection #2',
        context: 'Unhandled TypeError: Cannot read properties of undefined (reading "token") on logout.',
        options: ['Null-safety crash bug in auth logout handler', 'Valid analytics event', 'CSS font issue', 'Normal HTTP 200'],
        correctIndex: 0,
      },
      {
        id: 'qa3',
        label: 'State Regression',
        context: 'Dark mode toggle flips UI to light mode on refresh without saving to storage.',
        options: ['State persistence bug — preference not saved', 'Hardware GPU defect', 'Intended feature', 'DNS timeout'],
        correctIndex: 0,
      },
    ],
    interviewPool: [
      {
        id: 'qai1',
        question: 'When filing a high-priority bug report, what MUST be included?',
        options: ['Just "it broke"', 'Repro steps, expected vs. actual result, and logs/screenshot', 'Your favorite app theme'],
        correctIndex: 1,
      },
      {
        id: 'qai2',
        question: 'What is regression testing?',
        options: ['Deleting old tests', 'Verifying new changes did not break existing features', 'Testing only on Mondays'],
        correctIndex: 1,
      },
      {
        id: 'qai3',
        question: 'A button submits a payment twice on rapid double-tap. Severity?',
        options: ['Low cosmetic issue', 'Critical / Blocker (financial integrity bug)', 'Skip it'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'fraud_risk_analyst',
    title: 'Fraud & Risk Analyst',
    company: 'Veritas FinTech (UK)',
    tier: 'skilled',
    payMinNGN: 35000,
    payMaxNGN: 50000,
    shiftDurationSec: 70,
    requiredShifts: 8,
    requiresZeroStrikes: true,
    requiresVpn: true,
    requiresPremiumRegion: true,
    requiresInterview: true,
    summary: 'Audit real vs. forged payment slips, bc1q... addresses, and bank routing IDs.',
    taskLabel: 'Fraud Audit Queue',
    taskPool: [
      {
        id: 'fr1',
        label: 'BTC Address Audit',
        context: 'Expected wallet: bc1q9x7k...4m2p | Submitted: bc1q9x7k...4m2p (exact match)',
        options: ['Approve — verified exact address', 'Flag — spoofed address'],
        correctIndex: 0,
      },
      {
        id: 'fr2',
        label: 'Payment Slip Audit',
        context: 'Slip claims "SENT ₦450,000" with mismatched font, no Ref ID & blurry timestamp.',
        options: ['Approve & release goods', 'Flag — likely forged receipt'],
        correctIndex: 1,
      },
      {
        id: 'fr3',
        label: 'Routing Check',
        context: 'Bank swift expects PNAT_US_NYXX_01. Wire routed to PNAT_XX_FAKE_99.',
        options: ['Approve wire', 'Flag — unauthorized routing mismatch'],
        correctIndex: 1,
      },
    ],
    interviewPool: [
      {
        id: 'fri1',
        question: 'What is the safest way to verify a customer transfer before releasing funds?',
        options: ['Trust a cropped screenshot', 'Confirm settled entry & exact Ref ID in the official ledger', 'Ask them to promise'],
        correctIndex: 1,
      },
      {
        id: 'fri2',
        question: 'Why are lookalike crypto addresses dangerous?',
        options: ['Only middle characters change while prefix/suffix look identical', 'They are shorter fonts', 'They run slower'],
        correctIndex: 0,
      },
      {
        id: 'fri3',
        question: 'When a user suddenly requests an urgent payout to a brand-new routing code, you:',
        options: ['Process immediately without review', 'Hold & escalate for secondary verification', 'Delete audit logs'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'client_account_manager',
    title: 'Client Account Manager',
    company: 'HarborBridge Corp (CA)',
    tier: 'skilled',
    payMinNGN: 40000,
    payMaxNGN: 60000,
    shiftDurationSec: 75,
    requiredShifts: 8,
    requiresZeroStrikes: true,
    requiresVpn: true,
    requiresPremiumRegion: true,
    requiresInterview: true,
    summary: 'Handle escalated VIP client complaints with calm, retention-focused resolutions.',
    taskLabel: 'VIP Escalation Desk',
    taskPool: [
      {
        id: 'ca1',
        label: 'Escalation #1: SLA Miss',
        context: 'Enterprise client threatens to cancel after 3-hour outage.',
        options: ['Argue it was their fault', 'Acknowledge impact, offer root-cause report + SLA service credit', 'Ignore email for a week', 'Terminate account'],
        correctIndex: 1,
      },
      {
        id: 'ca2',
        label: 'Escalation #2: Billing Dispute',
        context: 'Client billed twice on invoice #8821.',
        options: ['Promise to check next quarter', 'Verify duplicate charge, initiate prompt reversal & confirm receipt', 'Close ticket', 'Tell them to absorb cost'],
        correctIndex: 1,
      },
      {
        id: 'ca3',
        label: 'Renewal Prep',
        context: 'Client renewal due in 14 days; adoption dropped 20%.',
        options: ['Schedule proactive value review & onboarding refresher', 'Send generic cold invoice only', 'Wait until after expiry', 'Hide usage metrics'],
        correctIndex: 0,
      },
    ],
    interviewPool: [
      {
        id: 'cai1',
        question: 'Best first step when handling an upset enterprise client?',
        options: ['Interrupt them', 'Listen, empathize, and restate the core issue clearly', 'Offer unapproved discounts instantly'],
        correctIndex: 1,
      },
      {
        id: 'cai2',
        question: 'Which metric best signals account churn risk?',
        options: ['Declining active usage & unresolved escalations', 'Office wall color', 'Email font size'],
        correctIndex: 0,
      },
      {
        id: 'cai3',
        question: 'After resolving a major outage dispute, you should:',
        options: ['Send a documented summary & follow-up timeline', 'Ghost the client', 'Blame engineering publicly'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'junior_web_developer',
    title: 'Junior Web Developer',
    company: 'ByteCraft AU',
    tier: 'skilled',
    payMinNGN: 50000,
    payMaxNGN: 75000,
    shiftDurationSec: 75,
    requiredShifts: 8,
    requiresZeroStrikes: true,
    requiresVpn: true,
    requiresPremiumRegion: true,
    requiresInterview: true,
    summary: 'Spot missing config fields, broken URLs, and syntax bugs in short code snippets.',
    taskLabel: 'Code & Config Review',
    taskPool: [
      {
        id: 'wd1',
        label: 'Snippet #1: Broken API URL',
        context: 'fetch("htp://api.bytecraft.au/v1/users")',
        options: ['Protocol typo: "htp://" should be "https://"', 'Missing semicolon only', 'Valid secure URL', 'Change fetch to print'],
        correctIndex: 0,
      },
      {
        id: 'wd2',
        label: 'Snippet #2: JSON Config Error',
        context: '{ "port": 3000, "env": "production", }',
        options: ['Valid strict JSON', 'Trailing comma after "production" breaks JSON.parse', 'Port must be a string', 'Missing HTML tag'],
        correctIndex: 1,
      },
      {
        id: 'wd3',
        label: 'Snippet #3: Env Security',
        context: 'const stripeKey = "sk_live_98213abc..."; // committed in frontend',
        options: ['Safe to commit in browser JS', 'Secret key exposed client-side — move to server env', 'Rename variable to key2', 'Change quotes to single'],
        correctIndex: 1,
      },
    ],
    interviewPool: [
      {
        id: 'wdi1',
        question: 'Which HTTP status code indicates an unauthenticated request?',
        options: ['200 OK', '401 Unauthorized', '404 Not Found'],
        correctIndex: 1,
      },
      {
        id: 'wdi2',
        question: 'Where should private API secrets live in a web app?',
        options: ['In server-side environment variables', 'Hardcoded inside React components', 'In public README.md'],
        correctIndex: 0,
      },
      {
        id: 'wdi3',
        question: 'Why avoid mutating React state arrays directly (e.g. .push())?',
        options: ['React may skip re-rendering because the array reference stays identical', 'Arrays cannot hold objects', 'JavaScript forbids push()'],
        correctIndex: 0,
      },
    ],
  },
  {
    id: 'uiux_bug_reviewer',
    title: 'UI/UX Bug Reviewer',
    company: 'PixelFlow Studio (US)',
    tier: 'skilled',
    payMinNGN: 30000,
    payMaxNGN: 45000,
    shiftDurationSec: 70,
    requiredShifts: 8,
    requiresZeroStrikes: true,
    requiresVpn: true,
    requiresPremiumRegion: true,
    requiresInterview: true,
    summary: 'Identify contrast, overflow, and user-flow problems across rapid screen audits.',
    taskLabel: 'UX Flow Audit',
    taskPool: [
      {
        id: 'ux1',
        label: 'Contrast Check',
        context: 'Light gray text (#d4d4d8) placed on a pure white (#ffffff) button.',
        options: ['Fails readability contrast — darken text or background', 'Ideal accessibility contrast', 'Increase blur', 'Remove button label'],
        correctIndex: 0,
      },
      {
        id: 'ux2',
        label: 'Mobile Overflow',
        context: 'Primary "Confirm Payment" button is clipped off the right side of a 360px screen.',
        options: ['Horizontal overflow layout bug — fix responsive width/wrap', 'Intentional surprise feature', 'Users should buy bigger phones', 'Looks centered'],
        correctIndex: 0,
      },
      {
        id: 'ux3',
        label: 'Dead-End Flow',
        context: 'Modal opens with no Close (X) button or Cancel option.',
        options: ['Trap UX flaw — add accessible close/dismiss control', 'Great focus mode', 'Only fixable via reboot', 'Disable scroll'],
        correctIndex: 0,
      },
    ],
    interviewPool: [
      {
        id: 'uxi1',
        question: 'What is the purpose of visual hierarchy on a screen?',
        options: ['To guide the user’s eye to the primary action first', 'To use as many fonts as possible', 'To hide error messages'],
        correctIndex: 0,
      },
      {
        id: 'uxi2',
        question: 'What makes a touch button comfortable on mobile?',
        options: ['Tiny 10px target', 'Clear label and generous tap target (~40–44px)', 'Hidden behind tooltips'],
        correctIndex: 1,
      },
      {
        id: 'uxi3',
        question: 'If a form submission fails validation, the UX should:',
        options: ['Silently do nothing', 'Show a clear inline error explaining what to fix', 'Wipe the whole form'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'payment_verification_specialist',
    title: 'Payment Verification Specialist',
    company: 'ClearSettle UK',
    tier: 'skilled',
    payMinNGN: 35000,
    payMaxNGN: 55000,
    shiftDurationSec: 70,
    requiredShifts: 8,
    requiresZeroStrikes: true,
    requiresVpn: true,
    requiresPremiumRegion: true,
    requiresInterview: true,
    summary: 'Cross-match sender names, exact amounts, and reference IDs against transaction logs.',
    taskLabel: 'Settlement Reconciliation',
    taskPool: [
      {
        id: 'pv1',
        label: 'Reconcile TX #901',
        context: 'Claim: $1,250 | Sender: Elena Cruz | Ref: CS-8812 — Ledger: $1,250 | Elena Cruz | CS-8812',
        options: ['Exact match — approve settlement', 'Mismatch — hold'],
        correctIndex: 0,
      },
      {
        id: 'pv2',
        label: 'Reconcile TX #908',
        context: 'Claim: ₦120,000 | Ref: CS-7741 — Ledger: ₦12,000 | Ref: CS-7741',
        options: ['Exact match — approve', 'Flag amount mismatch (short by ₦108,000)'],
        correctIndex: 1,
      },
      {
        id: 'pv3',
        label: 'Duplicate Reference Check',
        context: 'Ref CS-5500 was already cleared 2 days ago and submitted again today.',
        options: ['Double-credit customer', 'Reject — duplicate already-settled reference'],
        correctIndex: 1,
      },
    ],
    interviewPool: [
      {
        id: 'pvi1',
        question: 'Why must consumed transaction references be tracked?',
        options: ['To prevent replay / double-credit exploits', 'To shrink screen brightness', 'For color theming'],
        correctIndex: 0,
      },
      {
        id: 'pvi2',
        question: 'Sender name matches, Ref ID matches, but amount is short. Correct action?',
        options: ['Approve full requested amount anyway', 'Hold settlement and flag discrepancy', 'Delete ledger entry'],
        correctIndex: 1,
      },
      {
        id: 'pvi3',
        question: 'Pending payouts should clear ONLY when:',
        options: ['Immediately before review', 'All checks pass and the settlement hold window expires', 'User clicks refresh 5 times'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'senior_security_auditor',
    title: 'Senior Security Auditor',
    company: 'SentinelSec Global (US)',
    tier: 'skilled',
    payMinNGN: 70000,
    payMaxNGN: 100000,
    shiftDurationSec: 75,
    requiredShifts: 8,
    requiresZeroStrikes: true,
    requiresVpn: true,
    requiresPremiumRegion: true,
    requiresInterview: true,
    summary: 'Audit suspicious login logs, IP/VPN mismatches, and high-risk phishing URLs under time pressure.',
    taskLabel: 'Threat Audit Challenge',
    taskPool: [
      {
        id: 'sa1',
        label: 'Phishing URL Detection',
        context: 'Email links to: https://monipay-secure-login.xyz/reset',
        options: ['Legitimate official bank URL', 'Phishing lookalike domain — block & alert'],
        correctIndex: 1,
      },
      {
        id: 'sa2',
        label: 'Impossible Travel Log',
        context: 'User logged in from London (14:00) and Tokyo (14:04) with different device IDs.',
        options: ['Normal commute', 'Compromised credential / session hijack alert'],
        correctIndex: 1,
      },
      {
        id: 'sa3',
        label: 'VPN Policy Check',
        context: 'Admin portal session originated over unencrypted shared proxy with failed MFA × 6.',
        options: ['Revoke session, lock account & force MFA reset', 'Whitelist proxy IP', 'Ignore alert'],
        correctIndex: 0,
      },
    ],
    interviewPool: [
      {
        id: 'sai1',
        question: 'What is the principle of least privilege?',
        options: ['Give every user full admin access', 'Grant only the minimum permissions needed for a role', 'Disable authentication locally'],
        correctIndex: 1,
      },
      {
        id: 'sai2',
        question: 'Which sign strongly indicates a credential stuffing attack?',
        options: ['High volume of failed logins from rotating IPs against many accounts', 'One user changing avatar', 'Low disk space'],
        correctIndex: 0,
      },
      {
        id: 'sai3',
        question: 'First containment step when a live session token leaks?',
        options: ['Ignore until Monday', 'Immediately revoke/invalidate the token & rotate secrets', 'Email the token to support'],
        correctIndex: 1,
      },
    ],
  },
];

export function getJobById(id: string): JobDefinition | undefined {
  return JOB_CATALOG.find((j) => j.id === id);
}

export function getActiveMonipayAccountNumber(): string {
  try {
    return (localStorage.getItem('monipay_account_number') || '').trim();
  } catch {
    return '';
  }
}

export function getJobsVpnSignature(vpn: LiveVpnSnapshot = getLiveVpnSnapshot()): string {
  if (!vpn.connected) return 'off:LOCAL';
  return `${vpn.tier}:${vpn.regionCode}`;
}

export function createDefaultJobsStore(): JobsStore {
  return {
    monipayAccountNumber: '',
    monipayAccountVerifiedAt: null,
    activeJob: null,
    activeShift: null,
    totalCompletedShifts: 0,
    workStrikes: 0,
    reapplyCooldownUntil: null,
    passedInterviews: [],
    payouts: [],
    lastEventMessage: null,
    lastEventTone: null,
    lastEventAt: null,
  };
}

export function readJobsStore(): JobsStore {
  try {
    const raw = localStorage.getItem(JOBS_STORAGE_KEY);
    if (!raw) return createDefaultJobsStore();
    const parsed = JSON.parse(raw) as Partial<JobsStore>;
    return {
      monipayAccountNumber:
        typeof parsed.monipayAccountNumber === 'string' ? parsed.monipayAccountNumber : '',
      monipayAccountVerifiedAt:
        typeof parsed.monipayAccountVerifiedAt === 'number' ? parsed.monipayAccountVerifiedAt : null,
      activeJob: parsed.activeJob && parsed.activeJob.jobId ? parsed.activeJob : null,
      activeShift: parsed.activeShift && parsed.activeShift.id ? parsed.activeShift : null,
      totalCompletedShifts: Number.isFinite(parsed.totalCompletedShifts)
        ? Number(parsed.totalCompletedShifts)
        : 0,
      workStrikes: Number.isFinite(parsed.workStrikes) ? Number(parsed.workStrikes) : 0,
      reapplyCooldownUntil:
        typeof parsed.reapplyCooldownUntil === 'number' ? parsed.reapplyCooldownUntil : null,
      passedInterviews: Array.isArray(parsed.passedInterviews) ? parsed.passedInterviews : [],
      payouts: Array.isArray(parsed.payouts) ? parsed.payouts : [],
      lastEventMessage: typeof parsed.lastEventMessage === 'string' ? parsed.lastEventMessage : null,
      lastEventTone: parsed.lastEventTone || null,
      lastEventAt: typeof parsed.lastEventAt === 'number' ? parsed.lastEventAt : null,
    };
  } catch {
    return createDefaultJobsStore();
  }
}

export function writeJobsStore(store: JobsStore): void {
  try {
    localStorage.setItem(JOBS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(JOBS_STATE_EVENT, { detail: store }));
}

function setBannerEvent(store: JobsStore, message: string, tone: 'ok' | 'warn' | 'err', nowSim: number) {
  store.lastEventMessage = message;
  store.lastEventTone = tone;
  store.lastEventAt = nowSim;
}

function emitJobNotification(title: string, body: string, nowSim: number) {
  const ts = new Date(nowSim).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  pushSystemNotification({
    title,
    messagePreview: body,
    timestamp: ts,
  });
  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: { title, body, alreadyPersisted: true },
    })
  );
}

/**
 * Credits a cleared job payout directly into the user's MoniPay wallet and ledger.
 */
function creditMonipayJobPayout(payout: JobPayoutRecord, nowSim: number): string {
  const refId = `JOB-${payout.shiftId.slice(-6).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
  const timeStr = new Date(nowSim).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  try {
    const curBal = parseFloat(localStorage.getItem('monipay_balance') || '0') || 0;
    const nextBal = Math.round((curBal + payout.totalPayNGN) * 100) / 100;
    localStorage.setItem('monipay_balance', String(nextBal));

    let txs: any[] = [];
    const rawTxs = localStorage.getItem('monipay_transactions');
    if (rawTxs) {
      const parsed = JSON.parse(rawTxs);
      if (Array.isArray(parsed)) txs = parsed;
    }

    // Deduplicate by refId or shiftId
    if (!txs.some((t) => t && t.id === `tx_job_${payout.shiftId}`)) {
      const receiverName = localStorage.getItem('ios_firstName')
        ? `${localStorage.getItem('ios_firstName')} ${localStorage.getItem('ios_lastName') || ''}`.trim()
        : 'Account Holder';

      const inboundTx = {
        id: `tx_job_${payout.shiftId}`,
        type: 'inbound',
        title: `Salary: ${payout.jobTitle}`,
        subtitle: `${payout.company} • Payroll`,
        amount: payout.totalPayNGN,
        timestampMs: nowSim,
        timeStr,
        timestampStr: timeStr,
        txType: 'Receive',
        refId,
        fee: 0,
        senderName: payout.company,
        receiverName,
        bankName: 'Jobs Payroll',
        accountNo: payout.destinationAccount,
        processingStatus: 'Successful',
      };
      localStorage.setItem('monipay_transactions', JSON.stringify([inboundTx, ...txs]));
    }

    window.dispatchEvent(new Event('monipay_external_update'));
    window.dispatchEvent(new Event('life_profile_request_sync'));
  } catch {
    // ignore
  }

  return refId;
}

export function verifyAndSaveMonipayAccount(input: string): { ok: boolean; error?: string; store: JobsStore } {
  const store = readJobsStore();
  const trimmed = input.trim();
  const actual = getActiveMonipayAccountNumber();

  if (!trimmed) {
    return { ok: false, error: 'Enter your MoniPay account number.', store };
  }
  if (!actual) {
    return {
      ok: false,
      error: 'No MoniPay account found. Open MoniPay first to view your account number.',
      store,
    };
  }
  if (trimmed !== actual) {
    return {
      ok: false,
      error: 'Account number does not match your exact MoniPay account number. Open MoniPay and copy it exactly.',
      store,
    };
  }

  const nowSim = getSimulatedTime();
  store.monipayAccountNumber = trimmed;
  store.monipayAccountVerifiedAt = nowSim;
  setBannerEvent(store, `MoniPay account ${trimmed} verified for 24-hour payouts.`, 'ok', nowSim);
  writeJobsStore(store);
  return { ok: true, store };
}

export function isMonipayLinked(store: JobsStore = readJobsStore()): boolean {
  const actual = getActiveMonipayAccountNumber();
  return Boolean(store.monipayAccountNumber && actual && store.monipayAccountNumber === actual);
}

export interface JobEligibility {
  eligible: boolean;
  reasons: string[];
  lockedByActiveJob: boolean;
  needsInterview: boolean;
}

export function checkJobEligibility(
  job: JobDefinition,
  store: JobsStore = readJobsStore(),
  vpn: LiveVpnSnapshot = getLiveVpnSnapshot(),
  nowSim = getSimulatedTime()
): JobEligibility {
  const reasons: string[] = [];
  let lockedByActiveJob = false;

  if (!isMonipayLinked(store)) {
    reasons.push('Link exact MoniPay account in Settings');
  }

  if (store.reapplyCooldownUntil && nowSim < store.reapplyCooldownUntil) {
    const minsLeft = Math.max(1, Math.ceil((store.reapplyCooldownUntil - nowSim) / 60000));
    reasons.push(`Fired cooldown: ${minsLeft}m left`);
  }

  if (store.activeJob && store.activeJob.jobId !== job.id) {
    lockedByActiveJob = true;
    reasons.push(
      `You already have an active job (${store.activeJob.jobTitle}). Quit your current job before applying for another.`
    );
  }

  if (store.totalCompletedShifts < job.requiredShifts) {
    reasons.push(`Requires ${job.requiredShifts} completed shifts (${store.totalCompletedShifts}/${job.requiredShifts})`);
  }

  if (job.requiresZeroStrikes && store.workStrikes > 0) {
    reasons.push(`Requires 0 active work strikes (${store.workStrikes}/${MAX_WORK_STRIKES})`);
  }

  if (job.requiresVpn && !vpn.connected) {
    reasons.push('Requires VPN turned ON');
  }

  if (job.requiresPremiumRegion && !vpn.isSupportedPremiumRegion) {
    reasons.push(`Requires Premium VPN (${PREMIUM_REGIONS_LABEL})`);
  }

  const needsInterview = job.requiresInterview && !store.passedInterviews.includes(job.id);

  return {
    eligible: reasons.length === 0,
    reasons,
    lockedByActiveJob,
    needsInterview,
  };
}

export function submitJobInterview(
  jobId: string,
  answers: Record<string, number>
): { ok: boolean; passed: boolean; score: number; total: number; error?: string; store: JobsStore } {
  const store = readJobsStore();
  const job = getJobById(jobId);
  if (!job || !job.interviewPool) {
    return { ok: false, passed: false, score: 0, total: 0, error: 'Interview not found.', store };
  }

  const total = job.interviewPool.length;
  let score = 0;
  for (const q of job.interviewPool) {
    if (answers[q.id] === q.correctIndex) score += 1;
  }

  const passed = score >= Math.max(2, total - 1);
  const nowSim = getSimulatedTime();
  if (passed) {
    if (!store.passedInterviews.includes(jobId)) {
      store.passedInterviews = [...store.passedInterviews, jobId];
    }
    setBannerEvent(store, `Interview passed (${score}/${total}) for ${job.title}!`, 'ok', nowSim);
  } else {
    setBannerEvent(
      store,
      `Interview failed (${score}/${total}) for ${job.title}. Review and try again.`,
      'warn',
      nowSim
    );
  }
  writeJobsStore(store);
  return { ok: true, passed, score, total, store };
}

export function applyForJob(jobId: string): { ok: boolean; error?: string; store: JobsStore } {
  const store = readJobsStore();
  const nowSim = getSimulatedTime();
  const job = getJobById(jobId);
  if (!job) return { ok: false, error: 'Job not found.', store };

  if (store.activeJob) {
    return {
      ok: false,
      error: `You already have an active job (${store.activeJob.jobTitle}). Quit your current job before applying for another.`,
      store,
    };
  }

  const vpn = getLiveVpnSnapshot();
  const elig = checkJobEligibility(job, store, vpn, nowSim);
  if (!elig.eligible) {
    return { ok: false, error: elig.reasons[0] || 'Requirements not met.', store };
  }
  if (elig.needsInterview) {
    return { ok: false, error: 'Pass the screening interview before applying.', store };
  }

  // Clear strikes after cooldown expires when starting fresh
  if (store.workStrikes >= MAX_WORK_STRIKES && (!store.reapplyCooldownUntil || nowSim >= store.reapplyCooldownUntil)) {
    store.workStrikes = 0;
    store.reapplyCooldownUntil = null;
  }

  store.activeJob = {
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    tier: job.tier,
    hiredAt: nowSim,
    streak: 0,
  };
  setBannerEvent(store, `Hired as ${job.title} at ${job.company}! Clock in from My Job.`, 'ok', nowSim);
  writeJobsStore(store);
  emitJobNotification('Jobs', `Hired! You are now a ${job.title} at ${job.company}.`, nowSim);
  return { ok: true, store };
}

export function quitCurrentJob(): { ok: boolean; error?: string; store: JobsStore } {
  const store = readJobsStore();
  if (!store.activeJob) return { ok: false, error: 'No active job to quit.', store };

  const nowSim = getSimulatedTime();
  const prevTitle = store.activeJob.jobTitle;
  const hadShift = Boolean(store.activeShift);

  // Immediately clear activeJob, cancel any running shift (₦0), reset streak.
  // All previously completed Pending payouts stay untouched and finish their 24h timers!
  store.activeJob = null;
  store.activeShift = null;
  setBannerEvent(
    store,
    hadShift
      ? `Quit ${prevTitle}. Active shift canceled (₦0). Prior pending payouts still clear normally.`
      : `Quit ${prevTitle}. You can now apply for another job.`,
    'warn',
    nowSim
  );
  writeJobsStore(store);
  emitJobNotification('Jobs', `You quit ${prevTitle}. You can now apply for a new job.`, nowSim);
  return { ok: true, store };
}

function randomInt(min: number, max: number): number {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function pickRandomTasks(pool: JobMiniTaskPrompt[], count: number): JobMiniTaskPrompt[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

function applyStrikeAndMaybeFire(store: JobsStore, reason: string, nowSim: number): void {
  store.workStrikes += 1;
  store.activeShift = null;
  if (store.activeJob) {
    store.activeJob.streak = 0;
  }

  if (store.workStrikes >= MAX_WORK_STRIKES) {
    const title = store.activeJob?.jobTitle || 'your job';
    store.activeJob = null;
    store.reapplyCooldownUntil = nowSim + REAPPLY_COOLDOWN_MS;
    const msg = `Fired from ${title} (3/3 strikes): ${reason}. Reapply cooldown: 2 hours.`;
    setBannerEvent(store, msg, 'err', nowSim);
    emitJobNotification('Jobs · Fired', msg, nowSim);
  } else {
    const msg = `Shift canceled (₦0 pay). Strike ${store.workStrikes}/${MAX_WORK_STRIKES}: ${reason}`;
    setBannerEvent(store, msg, 'err', nowSim);
    emitJobNotification('Jobs · Work Strike', msg, nowSim);
  }
}

export function clockInShift(jobId: string): { ok: boolean; error?: string; store: JobsStore } {
  const store = readJobsStore();
  const nowSim = getSimulatedTime();
  const job = getJobById(jobId);

  if (!isMonipayLinked(store)) {
    return {
      ok: false,
      error: 'Go to Jobs Settings and enter your exact MoniPay account number first.',
      store,
    };
  }
  if (!job || !store.activeJob || store.activeJob.jobId !== job.id) {
    return { ok: false, error: 'You can only clock in for your active job.', store };
  }
  if (store.activeShift) {
    return { ok: false, error: 'A shift is already in progress.', store };
  }
  if (store.workStrikes >= MAX_WORK_STRIKES) {
    return { ok: false, error: 'Account reached 3 work strikes.', store };
  }

  const vpn = getLiveVpnSnapshot();
  if (job.requiresVpn && !vpn.connected) {
    return { ok: false, error: 'Turn ON your VPN before clocking in for this remote job.', store };
  }
  if (job.requiresPremiumRegion && !vpn.isSupportedPremiumRegion) {
    return {
      ok: false,
      error: `Connect a Premium VPN (${PREMIUM_REGIONS_LABEL}) before clocking in.`,
      store,
    };
  }

  const roundedMin = Math.round(job.payMinNGN / 100) * 100;
  const roundedMax = Math.round(job.payMaxNGN / 100) * 100;
  const basePayNGN = Math.round(randomInt(roundedMin, roundedMax) / 100) * 100;

  const taskCount = Math.min(3, job.taskPool.length);
  const shift: ActiveShiftState = {
    id: `sh_${nowSim}_${Math.floor(Math.random() * 10000)}`,
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    tier: job.tier,
    startedAt: nowSim,
    endsAt: nowSim + job.shiftDurationSec * 1000,
    durationSec: job.shiftDurationSec,
    basePayNGN,
    vpnSignature: getJobsVpnSignature(vpn),
    vpnLabel: vpn.connected ? `${vpn.subTierName} (${vpn.regionCode})` : 'Local IP (No VPN)',
    tasks: pickRandomTasks(job.taskPool, taskCount),
    taskAnswers: {},
    taskSubmitted: false,
    taskScore: 0,
    taskTotal: taskCount,
    checkInNotified: false,
  };

  store.activeShift = shift;
  setBannerEvent(
    store,
    `Clocked in as ${job.title}! Complete your task check-in before the shift timer ends.`,
    'ok',
    nowSim
  );
  writeJobsStore(store);
  return { ok: true, store };
}

export function setShiftTaskAnswer(taskId: string, optionIndex: number): JobsStore {
  const store = readJobsStore();
  if (!store.activeShift || store.activeShift.taskSubmitted) return store;
  store.activeShift = {
    ...store.activeShift,
    taskAnswers: {
      ...store.activeShift.taskAnswers,
      [taskId]: optionIndex,
    },
  };
  writeJobsStore(store);
  return store;
}

export function submitShiftMiniTask(): {
  ok: boolean;
  error?: string;
  outcome?: 'bonus' | 'base' | 'fail';
  payout?: JobPayoutRecord | null;
  store: JobsStore;
} {
  const store = readJobsStore();
  const nowSim = getSimulatedTime();
  const shift = store.activeShift;
  if (!shift) return { ok: false, error: 'No active shift.', store };

  // Check VPN integrity before accepting submission
  const vpnNow = getLiveVpnSnapshot();
  if (getJobsVpnSignature(vpnNow) !== shift.vpnSignature) {
    applyStrikeAndMaybeFire(store, 'VPN changed mid-shift', nowSim);
    writeJobsStore(store);
    return { ok: true, outcome: 'fail', payout: null, store };
  }

  const unanswered = shift.tasks.some((t) => shift.taskAnswers[t.id] === undefined);
  if (unanswered) {
    return { ok: false, error: 'Answer all check-in items before submitting.', store };
  }

  let correct = 0;
  for (const t of shift.tasks) {
    if (shift.taskAnswers[t.id] === t.correctIndex) correct += 1;
  }

  const total = shift.tasks.length;
  const accuracyPct = Math.round((correct / Math.max(1, total)) * 100);

  if (correct === 0) {
    applyStrikeAndMaybeFire(store, `Failed mini-task (${correct}/${total})`, nowSim);
    writeJobsStore(store);
    return { ok: true, outcome: 'fail', payout: null, store };
  }

  // All correct => full pay + 15–25% performance bonus + streak += 1
  // Partial miss => base pay only (no bonus)
  let bonusPayNGN = 0;
  let outcome: 'bonus' | 'base' = 'base';
  if (correct === total) {
    const bonusPct = 0.15 + Math.random() * 0.1; // 15% - 25%
    bonusPayNGN = Math.round((shift.basePayNGN * bonusPct) / 100) * 100;
    outcome = 'bonus';
    if (store.activeJob) {
      store.activeJob.streak += 1;
    }
  }

  const totalPayNGN = shift.basePayNGN + bonusPayNGN;
  const payout: JobPayoutRecord = {
    id: `pay_${nowSim}_${Math.floor(Math.random() * 10000)}`,
    shiftId: shift.id,
    jobId: shift.jobId,
    jobTitle: shift.jobTitle,
    company: shift.company,
    tier: shift.tier,
    completedAt: nowSim,
    payoutAt: nowSim + TWENTY_FOUR_HOURS_MS,
    basePayNGN: shift.basePayNGN,
    bonusPayNGN,
    totalPayNGN,
    accuracyPct,
    status: 'pending',
    destinationAccount: store.monipayAccountNumber || getActiveMonipayAccountNumber(),
  };

  store.payouts = [payout, ...store.payouts];
  store.totalCompletedShifts += 1;
  store.activeShift = null;

  const msg =
    outcome === 'bonus'
      ? `Shift complete (${correct}/${total})! ₦${totalPayNGN.toLocaleString()} (incl. ₦${bonusPayNGN.toLocaleString()} bonus) queued — clears in 24h to MoniPay.`
      : `Shift complete (${correct}/${total}). Base pay ₦${totalPayNGN.toLocaleString()} queued — clears in 24h to MoniPay.`;
  setBannerEvent(store, msg, 'ok', nowSim);
  writeJobsStore(store);
  emitJobNotification('Jobs · Payout Pending', msg, nowSim);

  return { ok: true, outcome, payout, store };
}

/**
 * Background tick invoked by OS scheduler AND JobsApp.
 * Handles:
 *  - Mid-shift VPN change detection (cancels shift + ₦0 + strike)
 *  - Shift check-in reminder notification
 *  - Shift timer expiration without mini-task (fails shift + strike)
 *  - Clearing expired reapply cooldown
 *  - Auto-clearing 24-hour Pending payouts directly into MoniPay
 */
export function processJobsLifecycleTick(nowSim = getSimulatedTime()): JobsStore {
  const store = readJobsStore();
  let changed = false;

  // 1. Clear expired firing cooldown & reset strikes so player can reapply cleanly
  if (store.reapplyCooldownUntil && nowSim >= store.reapplyCooldownUntil) {
    store.reapplyCooldownUntil = null;
    if (store.workStrikes >= MAX_WORK_STRIKES) {
      store.workStrikes = 0;
    }
    setBannerEvent(store, 'Reapply cooldown ended. You can apply for jobs again.', 'ok', nowSim);
    changed = true;
  }

  // 2. Active shift checks (runs even when player is in Messenger, WhatsApp, Safari, Meta9.0trader)
  if (store.activeShift) {
    const vpnNow = getLiveVpnSnapshot();
    const curSig = getJobsVpnSignature(vpnNow);

    // Mid-shift VPN switch/disconnect detection
    if (curSig !== store.activeShift.vpnSignature) {
      applyStrikeAndMaybeFire(store, 'VPN changed mid-shift', nowSim);
      changed = true;
    } else if (!store.activeShift.checkInNotified && nowSim >= store.activeShift.startedAt + 5000) {
      store.activeShift.checkInNotified = true;
      emitJobNotification(
        'Jobs · Check-In Ready',
        `Complete your ${store.activeShift.jobTitle} mini-task before the shift timer ends.`,
        nowSim
      );
      changed = true;
    } else if (nowSim >= store.activeShift.endsAt && !store.activeShift.taskSubmitted) {
      applyStrikeAndMaybeFire(store, 'Missed mini-task before shift ended', nowSim);
      changed = true;
    }
  }

  // 3. Auto-clear Pending payouts whose 24-hour timer has elapsed
  const actualMonipay = getActiveMonipayAccountNumber();
  const nextPayouts = store.payouts.map((p) => {
    if (p.status === 'pending' && nowSim >= p.payoutAt) {
      const targetAcct = p.destinationAccount || store.monipayAccountNumber || actualMonipay;
      const refId = creditMonipayJobPayout({ ...p, destinationAccount: targetAcct }, nowSim);
      changed = true;
      emitJobNotification(
        'Jobs · Payout Cleared',
        `₦${p.totalPayNGN.toLocaleString()} from ${p.jobTitle} deposited into MoniPay (${targetAcct}).`,
        nowSim
      );
      setBannerEvent(
        store,
        `Cleared ₦${p.totalPayNGN.toLocaleString()} to MoniPay (${targetAcct}).`,
        'ok',
        nowSim
      );
      return {
        ...p,
        status: 'cleared' as const,
        clearedAt: nowSim,
        destinationAccount: targetAcct,
        monipayRefId: refId,
      };
    }
    return p;
  });

  if (changed) {
    store.payouts = nextPayouts;
    writeJobsStore(store);
  }

  return store;
}

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString()}`;
}

export function formatCountdownMs(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
