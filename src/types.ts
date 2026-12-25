import type { FileAttachmentMeta } from './lib/filesSession';

export interface AppConfig {
  id: string;
  name: string;
  iconType: 'facetime' | 'calendar' | 'photos' | 'camera' | 'mail' | 'notes' | 'reminders' | 'clock' | 'appletv' | 'podcasts' | 'appstore' | 'maps' | 'health' | 'skills' | 'wallet' | 'settings' | 'phone' | 'safari' | 'messages' | 'music' | 'monipay' | 'polynational' | 'shopit' | 'storage' | 'vpn' | 'ferizon' | 'shopwithscrip' | 'cardcosmic' | 'calculator' | 'lifestyle' | 'btcgo' | 'gobet' | 'whatsapp' | 'polanco' | 'garage' | 'netflix' | 'x' | 'facebook' | 'files' | 'profile' | 'foodora' | 'refrigerator' | 'kash' | 'havenstone';
  color: string;
  isDock?: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  text: string;
  completed: boolean;
  category: 'today' | 'scheduled' | 'all' | 'flagged';
  date?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  time: string;
  location?: string;
  day: number; // Day of month
}

export interface MailMessageThreadItem {
  id: string;
  senderName: string;
  senderEmail: string;
  senderPhoto?: string;
  toName: string;
  toEmail: string;
  body: string;
  time: string;
  attachments?: FileAttachmentMeta[];
}

export interface PolancoAgreementPdfData {
  purchaseId: string;
  buyerName: string;
  carName: string;
  carType: string;
  condition: string;
  originLabel: string;
  accountNumber: string;
  currency: 'USD' | 'NGN';
  isForeign: boolean;
  basePrice: number;
  shippingFee: number;
  clearingFee: number;
  borderFee: number;
  portFee: number;
  customDutyFee: number;
  totalAmount: number;
  deliveryWindow: string;
  etaDate: string;
  purchaseDate: string;
}

export interface MailAttachment {
  filename: string;
  title?: string;
  contentHtml?: string;
  fileSize?: string;
  agreementData?: PolancoAgreementPdfData;
}

export interface MailMessage {
  id: string;
  sender: string;
  senderEmail?: string;
  senderPhoto?: string;
  toName?: string;
  toEmail?: string;
  subject: string;
  preview: string;
  body: string;
  htmlBody?: string;
  attachment?: MailAttachment;
  attachments?: FileAttachmentMeta[];
  time: string;
  read: boolean;
  isSent?: boolean;
  thread?: MailMessageThreadItem[];
}

export interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'contact';
  timestamp: string;
}

export interface ChatThread {
  id: string;
  contactName: string;
  avatarColor: string;
  lastMessage: string;
  time: string;
  unread: boolean;
  messages: ChatMessage[];
}

export interface Alarm {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
  days: string[];
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  duration: number; // in seconds
  album: string;
  coverGradient: string;
}

export interface AppStoreItem {
  id: string;
  name: string;
  category: string;
  rating: number;
  iconColor: string;
  isInstalled: boolean;
  downloads: string;
  description: string;
}

export interface JobListing {
  id: string;
  title: string;
  paymentRate: string;
  type: 'low' | 'mid' | 'high' | 'special';
  description: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'NGN';
  numericAmount: number;
  isPresident?: boolean;
  isOccupied?: boolean;
  occupiedBy?: string;
  termExpiresAt?: number;
  requiredSkillId?: string;
  specialApplicationFeeUSD?: number;
}

export interface SkillProgress {
  id: string;
  name: string;
  monthlyFeeUSD: number;
  paymentsMade: number; // 0, 1, 2, 3
  nextPaymentAvailableAt: number | null; // timestamp in ms
  careerTitle: string;
  careerJobId: string;
  careerFeeUSD: number;
  careerSalaryUSD: number;
}

export const INITIAL_SKILLS: SkillProgress[] = [
  {
    id: 'skill_rapping',
    name: 'Rapping / Singing',
    monthlyFeeUSD: 5000,
    paymentsMade: 0,
    nextPaymentAvailableAt: null,
    careerTitle: 'Rapper / Singer',
    careerJobId: 'job_special_1',
    careerFeeUSD: 100000,
    careerSalaryUSD: 120000
  },
  {
    id: 'skill_acting',
    name: 'Acting',
    monthlyFeeUSD: 10000,
    paymentsMade: 0,
    nextPaymentAvailableAt: null,
    careerTitle: 'Actor / Actress',
    careerJobId: 'job_special_2',
    careerFeeUSD: 80000,
    careerSalaryUSD: 100000
  },
  {
    id: 'skill_fashion',
    name: 'Fashion & Designing',
    monthlyFeeUSD: 4000,
    paymentsMade: 0,
    nextPaymentAvailableAt: null,
    careerTitle: 'Fashion Designer',
    careerJobId: 'job_special_3',
    careerFeeUSD: 50000,
    careerSalaryUSD: 65000
  },
  {
    id: 'skill_sporting',
    name: 'Sporting',
    monthlyFeeUSD: 8000,
    paymentsMade: 0,
    nextPaymentAvailableAt: null,
    careerTitle: 'Sportsman',
    careerJobId: 'job_special_4',
    careerFeeUSD: 70000,
    careerSalaryUSD: 90000
  },
  {
    id: 'skill_gaming',
    name: 'Gaming (Esports)',
    monthlyFeeUSD: 3000,
    paymentsMade: 0,
    nextPaymentAvailableAt: null,
    careerTitle: 'Pro Esports Athlete',
    careerJobId: 'job_special_5',
    careerFeeUSD: 40000,
    careerSalaryUSD: 50000
  },
  {
    id: 'skill_influencer',
    name: 'Content Creation (Influencer)',
    monthlyFeeUSD: 2000,
    paymentsMade: 0,
    nextPaymentAvailableAt: null,
    careerTitle: 'Social Media Influencer',
    careerJobId: 'job_special_6',
    careerFeeUSD: 20000,
    careerSalaryUSD: 30000
  }
];

export interface JobApplication {
  id: string;
  jobId: string;
  userId: string;
  appliedAtTimestamp: number;
  verifiesAtTimestamp: number;
  status: 'verifying' | 'awarded' | 'rejected';
  jobTitle: string;
  monthlySalary: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'NGN';
  paymentBank: 'monipay' | 'polynational';
  lastClaimedAt?: number;
  nextClaimAvailableAt?: number;
  payoutStatus?: 'processing' | 'cleared';
  payoutInitiatedAt?: number;
  payoutClearsAt?: number;
}

export interface ApartmentListing {
  id: string;
  title: string;
  propertyType?: 'apartment' | 'realestate';
  price: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'NGN';
  numericPrice: number;
  location: string;
  bedrooms?: number;
  bathrooms?: number;
  billingCycle?: 'Monthly' | 'Yearly';
  description: string;
  images: string[];
  createdAt?: string;
  injectionType?: 'standard' | 'premium';
  hasTenant?: boolean;
  tenantIncomeRate?: string;
  ownerId?: string;
  sellerBankName?: string;
  sellerAccountNumber?: string;
  sellerAccountName?: string;
  isPurchased?: boolean;
  isRented?: boolean;
  boughtBy?: string;
  nextPaymentDate?: string;
}

export type { SystemNotification } from './lib/notifications';

