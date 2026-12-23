import React, { useState, useEffect, useRef } from 'react';
import { 
  Briefcase, Home, Plus, Building, DollarSign, CheckCircle2, Clock, 
  ChevronLeft, ChevronRight, Upload, X, Search, Filter, CreditCard, 
  ArrowRight, Lock, ShieldCheck, Image as ImageIcon, MapPin, Bed, Bath, 
  Sparkles, Trash2, AlertCircle, ExternalLink, RefreshCw, Layers, Tag, TrendingUp,
  Copy, Check, Play
} from 'lucide-react';
import { JobListing, JobApplication, ApartmentListing, SkillProgress, INITIAL_SKILLS } from '../types';
import { getHeavyItem, setHeavyItem, migrateFromLocalStorageToIndexedDB, parseTimestamp } from '../lib/db';

interface LifestyleAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

// Special Career Configuration Helper
export interface SpecialCareerConfig {
  actionButtonText: string;
  fields: [string, string, string, string];
}

export const getSpecialCareerConfig = (job: JobListing): SpecialCareerConfig => {
  const titleLower = job.title.toLowerCase();
  if (titleLower.includes('rapper') || titleLower.includes('singer')) {
    return {
      actionButtonText: 'Release Music',
      fields: ['Song Name', 'Artiste Name', 'Genre', 'Duration']
    };
  }
  if (titleLower.includes('actor') || titleLower.includes('actress')) {
    return {
      actionButtonText: 'Shoot Scenes',
      fields: ['Movie Title', 'Character Name', 'Co-Star', 'Genre']
    };
  }
  if (titleLower.includes('fashion') || titleLower.includes('designer')) {
    return {
      actionButtonText: 'Design Collection',
      fields: ['Collection Name', 'Clothing Type', 'Material', 'Color']
    };
  }
  if (titleLower.includes('sportsman') || (titleLower.includes('athlete') && !titleLower.includes('esports'))) {
    return {
      actionButtonText: 'Play Matches',
      fields: ['Match Type', 'Opponent Team', 'Position', 'Play Strategy']
    };
  }
  if (titleLower.includes('esports')) {
    return {
      actionButtonText: 'Stream Tournament',
      fields: ['Game Name', 'Tournament Stage', 'Character Selected', 'Strategy']
    };
  }
  if (titleLower.includes('influencer') || titleLower.includes('social media')) {
    return {
      actionButtonText: 'Post Viral Content',
      fields: ['Post Title', 'Target Platform', 'Brand Sponsor', 'Hashtag']
    };
  }
  return {
    actionButtonText: 'Start Career Shift',
    fields: ['Task Title', 'Category', 'Target', 'Notes']
  };
};

// Initial 15 tiered seed jobs across Low, Mid, and High tiers
const INITIAL_JOBS: JobListing[] = [
  // Low Tier ($100 – $1,000 / month)
  {
    id: 'job_low_1',
    title: 'Barista / Coffee Attendant',
    paymentRate: '$300/month',
    type: 'low',
    currency: 'USD',
    numericAmount: 300,
    description: 'Craft espresso beverages, handle morning coffee orders, and maintain a welcoming cafe atmosphere.'
  },
  {
    id: 'job_low_2',
    title: 'Library Assistant',
    paymentRate: '$500/month',
    type: 'low',
    currency: 'USD',
    numericAmount: 500,
    description: 'Organize public archives, manage digital media checkouts, and assist patrons with research.'
  },
  {
    id: 'job_low_3',
    title: 'Retail Sales Associate',
    paymentRate: '$700/month',
    type: 'low',
    currency: 'USD',
    numericAmount: 700,
    description: 'Manage store inventory, process customer transactions, and curate product displays.'
  },
  {
    id: 'job_low_4',
    title: 'Rideshare Driver',
    paymentRate: '$850/month',
    type: 'low',
    currency: 'USD',
    numericAmount: 850,
    description: 'Provide safe passenger transport across metro areas with flexible daily schedules.'
  },
  {
    id: 'job_low_5',
    title: 'Delivery Logistics Handler',
    paymentRate: '$1,000/month',
    type: 'low',
    currency: 'USD',
    numericAmount: 1000,
    description: 'Coordinate urban parcel dispatch, package sorting, and last-mile delivery routes.'
  },

  // Mid Tier ($2,000 – $10,000 / month)
  {
    id: 'job_mid_1',
    title: 'Junior Software Developer',
    paymentRate: '$3,500/month',
    type: 'mid',
    currency: 'USD',
    numericAmount: 3500,
    description: 'Write clean web application code, debug API endpoints, and assist in full-stack feature releases.'
  },
  {
    id: 'job_mid_2',
    title: 'Graphic Designer & Brand Consultant',
    paymentRate: '$5,000/month',
    type: 'mid',
    currency: 'USD',
    numericAmount: 5000,
    description: 'Craft high-converting visual branding, marketing collateral, and UI layout assets.'
  },
  {
    id: 'job_mid_3',
    title: 'Senior Accountant',
    paymentRate: '$7,000/month',
    type: 'mid',
    currency: 'USD',
    numericAmount: 7000,
    description: 'Manage corporate balance sheets, audit multi-currency transactions, and optimize tax filings.'
  },
  {
    id: 'job_mid_4',
    title: 'Project Operations Manager',
    paymentRate: '$8,500/month',
    type: 'mid',
    currency: 'USD',
    numericAmount: 8500,
    description: 'Oversee cross-functional team workflows, project milestones, and resource allocation.'
  },
  {
    id: 'job_mid_5',
    title: 'Lead Systems Engineer',
    paymentRate: '$10,000/month',
    type: 'mid',
    currency: 'USD',
    numericAmount: 10000,
    description: 'Architect resilient cloud infrastructure, automated CI/CD pipelines, and zero-downtime microservices.'
  },

  // High Tier ($20,000 – $100,000 / month)
  {
    id: 'job_high_1',
    title: 'Corporate Investment Director',
    paymentRate: '$35,000/month',
    type: 'high',
    currency: 'USD',
    numericAmount: 35000,
    description: 'Evaluate venture acquisition deals, direct private equity portfolios, and lead capital deployment.'
  },
  {
    id: 'job_high_2',
    title: 'Tech Executive (CTO)',
    paymentRate: '$50,000/month',
    type: 'high',
    currency: 'USD',
    numericAmount: 50000,
    description: 'Spearhead enterprise AI transformation, engineering strategy, and global technology infrastructure.'
  },
  {
    id: 'job_high_3',
    title: 'Hedge Fund General Partner',
    paymentRate: '$75,000/month',
    type: 'high',
    currency: 'USD',
    numericAmount: 75000,
    description: 'Manage algorithmic trading algorithms, multi-billion asset portfolios, and macro arbitrage strategy.'
  },
  {
    id: 'job_high_4',
    title: 'Global Tech CEO',
    paymentRate: '$90,000/month',
    type: 'high',
    currency: 'USD',
    numericAmount: 90000,
    description: 'Lead multinational technology enterprise, board governance, and worldwide market expansion.'
  },
  {
    id: 'job_high_5',
    title: 'President of the State/Public',
    paymentRate: '$100,000/month',
    type: 'high',
    currency: 'USD',
    numericAmount: 100000,
    description: 'Supreme state leader presiding over nation governance, global public policy, and state administration.',
    isPresident: true
  },

  // Special Careers Tier ($20,000 – $100,000 Application Fees, $30,000 – $120,000 Salary)
  {
    id: 'job_special_1',
    title: 'Rapper / Singer',
    paymentRate: '$120,000/month',
    type: 'special',
    currency: 'USD',
    numericAmount: 120000,
    requiredSkillId: 'skill_rapping',
    specialApplicationFeeUSD: 100000,
    description: 'Perform sold-out stadium tours, drop chart-topping albums, and build a global music dynasty.'
  },
  {
    id: 'job_special_2',
    title: 'Actor / Actress',
    paymentRate: '$100,000/month',
    type: 'special',
    currency: 'USD',
    numericAmount: 100000,
    requiredSkillId: 'skill_acting',
    specialApplicationFeeUSD: 80000,
    description: 'Star in blockbuster Hollywood feature films, lead prime-time drama series, and headline international award shows.'
  },
  {
    id: 'job_special_3',
    title: 'Fashion Designer',
    paymentRate: '$65,000/month',
    type: 'special',
    currency: 'USD',
    numericAmount: 65000,
    requiredSkillId: 'skill_fashion',
    specialApplicationFeeUSD: 50000,
    description: 'Headline Paris and Milan Fashion Weeks, curate luxury haute couture lines, and dress world A-listers.'
  },
  {
    id: 'job_special_4',
    title: 'Sportsman',
    paymentRate: '$90,000/month',
    type: 'special',
    currency: 'USD',
    numericAmount: 90000,
    requiredSkillId: 'skill_sporting',
    specialApplicationFeeUSD: 70000,
    description: 'Compete at world championship athletics, sign multi-million athletic endorsements, and set historic records.'
  },
  {
    id: 'job_special_5',
    title: 'Pro Esports Athlete',
    paymentRate: '$50,000/month',
    type: 'special',
    currency: 'USD',
    numericAmount: 50000,
    requiredSkillId: 'skill_gaming',
    specialApplicationFeeUSD: 40000,
    description: 'Compete in global arena tournament grand finals, command Twitch viewerships, and dominate international leaderboards.'
  },
  {
    id: 'job_special_6',
    title: 'Social Media Influencer',
    paymentRate: '$30,000/month',
    type: 'special',
    currency: 'USD',
    numericAmount: 30000,
    requiredSkillId: 'skill_influencer',
    specialApplicationFeeUSD: 20000,
    description: 'Command multi-platform viral campaigns, partner with premier global brands, and monetize daily lifestyle content.'
  }
];

// Initial default seed SVG images for properties
const SAMPLE_IMG_1 = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500' viewBox='0 0 800 500'><rect width='800' height='500' fill='%231e1b4b'/><path d='M0 350 L200 200 L400 350 L600 150 L800 350 L800 500 L0 500 Z' fill='%23312e81'/><circle cx='650' cy='120' r='40' fill='%23fbbf24'/><text x='400' y='460' font-family='sans-serif' font-size='24' font-weight='bold' fill='%23ffffff' text-anchor='middle'>Skyview Penthouse - Master Suite</text></svg>";
const SAMPLE_IMG_2 = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500' viewBox='0 0 800 500'><rect width='800' height='500' fill='%23064e3b'/><circle cx='400' cy='200' r='100' fill='%2310b981' opacity='0.4'/><text x='400' y='250' font-family='sans-serif' font-size='24' font-weight='bold' fill='%23ffffff' text-anchor='middle'>Skyview Penthouse - Private Infinity Pool</text></svg>";
const SAMPLE_IMG_3 = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500' viewBox='0 0 800 500'><rect width='800' height='500' fill='%23311b92'/><text x='400' y='250' font-family='sans-serif' font-size='24' font-weight='bold' fill='%23ffffff' text-anchor='middle'>Skyview Penthouse - Modern Chef Kitchen</text></svg>";

const SAMPLE_WATER_1 = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500' viewBox='0 0 800 500'><rect width='800' height='500' fill='%230f172a'/><path d='M0 250 Q200 200 400 250 T800 250 L800 500 L0 500 Z' fill='%230284c7'/><text x='400' y='180' font-family='sans-serif' font-size='24' font-weight='bold' fill='%2338bdf8' text-anchor='middle'>Waterfront Eco Haven - Panoramic Deck</text></svg>";
const SAMPLE_WATER_2 = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='500' viewBox='0 0 800 500'><rect width='800' height='500' fill='%230369a1'/><text x='400' y='250' font-family='sans-serif' font-size='24' font-weight='bold' fill='%23ffffff' text-anchor='middle'>Waterfront Eco Haven - Living Lounge</text></svg>";

const INITIAL_PROPERTIES: ApartmentListing[] = [
  {
    id: 'apt_seed_1',
    title: 'The Skyview Luxury Penthouse',
    propertyType: 'apartment',
    price: '$5,500/mo Rent',
    currency: 'USD',
    numericPrice: 5500,
    billingCycle: 'Monthly',
    location: '104 Skyway Ave, Financial District',
    bedrooms: 3,
    bathrooms: 3.5,
    description: 'Breathtaking 360-degree city skyline views, private infinity rooftop pool, floor-to-ceiling smart glass, 24/7 concierge, and valet parking.',
    images: [SAMPLE_IMG_1, SAMPLE_IMG_2, SAMPLE_IMG_3],
    injectionType: 'premium',
    hasTenant: true,
    tenantIncomeRate: '+$3,500/mo auto-rent',
    ownerId: 'system',
    createdAt: '2026-07-20'
  },
  {
    id: 'apt_seed_2',
    title: 'Lekki Phase 1 Luxury Residence',
    propertyType: 'apartment',
    price: '₦1,800,000/mo Rent',
    currency: 'NGN',
    numericPrice: 1800000,
    billingCycle: 'Monthly',
    location: 'Admiralty Way, Lekki Phase 1, Lagos',
    bedrooms: 3,
    bathrooms: 3,
    description: 'Ultra-modern serviced apartment with 24/7 power, swimming pool, gym, smart lock system, and underground parking.',
    images: [SAMPLE_IMG_2, SAMPLE_IMG_3],
    injectionType: 'standard',
    hasTenant: false,
    ownerId: 'system',
    createdAt: '2026-07-24'
  },
  {
    id: 'apt_seed_3',
    title: 'Waterfront Eco Haven Estate',
    propertyType: 'realestate',
    price: '₦250,000,000 Buy',
    currency: 'NGN',
    numericPrice: 250000000,
    description: 'Serene waterfront luxury estate featuring floor-to-ceiling windows, private yacht dock access, solar smart power, and fiber optic connectivity.',
    location: 'Victoria Island Waterfront, Lagos',
    bedrooms: 5,
    bathrooms: 6,
    images: [SAMPLE_WATER_1, SAMPLE_WATER_2],
    injectionType: 'standard',
    hasTenant: false,
    ownerId: 'system',
    createdAt: '2026-07-22'
  }
];

export const LifestyleApp: React.FC<LifestyleAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog
}) => {
  // Navigation tabs: 'jobs' | 'realestate'
  const [activeTab, setActiveTab] = useState<'jobs' | 'realestate'>('jobs');

  // ==========================================
  // JOBS STATE & PERSISTENCE
  // ==========================================
  const [jobs, setJobs] = useState<JobListing[]>(() => {
    let baseJobs = INITIAL_JOBS;
    const saved = localStorage.getItem('lifestyle_jobs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          baseJobs = parsed;
        }
      } catch (e) { console.error(e); }
    }
    const existingIds = new Set(baseJobs.map(j => j.id));
    const missingSpecialJobs = INITIAL_JOBS.filter(j => j.type === 'special' && !existingIds.has(j.id));
    return [...baseJobs, ...missingSpecialJobs];
  });

  // Job Applications State & Persistence (IndexedDB)
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);
  const [appPaymentBank, setAppPaymentBank] = useState<'monipay' | 'polynational'>('polynational');
  const [appFeeErrorModal, setAppFeeErrorModal] = useState<string | null>(null);
  const [isSubmittingApp, setIsSubmittingApp] = useState<boolean>(false);

  // Evaluate if current user holds or applied for President status
  const userPresidentApp = applications.find(a => 
    (a.jobId === 'job_high_5' || a.jobTitle.toLowerCase().includes('president')) && 
    (a.status === 'awarded' || a.status === 'verifying') &&
    a.userId === 'user_me'
  );
  const isUserPresident = !!userPresidentApp || localStorage.getItem('user_job_title') === 'President of the State/Public' || localStorage.getItem('is_mr_president') === 'true';

  // Filter state for jobs
  const [jobFilter, setJobFilter] = useState<'all' | 'low' | 'mid' | 'high' | 'special'>('all');
  const [jobSearch, setJobSearch] = useState('');
  const [jobCurrencyTab, setJobCurrencyTab] = useState<'USD' | 'NGN'>('USD');

  // User Skills State
  const [userSkills, setUserSkills] = useState<SkillProgress[]>(() => {
    const saved = localStorage.getItem('skillsProgressionData') || localStorage.getItem('user_skills');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return INITIAL_SKILLS;
  });

  useEffect(() => {
    let isMounted = true;
    const syncSkills = async () => {
      const saved = (await getHeavyItem<SkillProgress[]>('skillsProgressionData')) ?? 
                    (await getHeavyItem<SkillProgress[]>('user_skills')) ?? 
                    localStorage.getItem('skillsProgressionData') ?? 
                    localStorage.getItem('user_skills');
      if (!isMounted || !saved) return;
      
      let parsed: SkillProgress[] | null = null;
      if (typeof saved === 'string') {
        try { parsed = JSON.parse(saved); } catch (e) {}
      } else if (Array.isArray(saved)) {
        parsed = saved;
      }

      if (parsed) {
        const skillsToSet = parsed;
        setUserSkills(prev => {
          if (JSON.stringify(prev) === JSON.stringify(skillsToSet)) return prev;
          return skillsToSet;
        });
      }
    };
    syncSkills();

    const handleUpdate = () => {
      if (!isMounted) return;
      const saved = localStorage.getItem('skillsProgressionData') || localStorage.getItem('user_skills');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setUserSkills(prev => {
            if (JSON.stringify(prev) === JSON.stringify(parsed)) return prev;
            return parsed;
          });
        } catch (e) {}
      }
    };

    window.addEventListener('skills_progression_updated', handleUpdate);
    window.addEventListener('user_skills_updated', handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('skills_progression_updated', handleUpdate);
      window.removeEventListener('user_skills_updated', handleUpdate);
    };
  }, []);

  // Connected bank mapping per job: { [jobId: string]: 'monipay' | 'polynational' }
  const [connectedBanks, setConnectedBanks] = useState<Record<string, 'monipay' | 'polynational'>>(() => {
    const saved = localStorage.getItem('lifestyle_connected_banks');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return {};
  });

  // Bank Connection Modal State
  const [bankConnectModalJob, setBankConnectModalJob] = useState<JobListing | null>(null);

  // Special Career Minigame Engine State
  const [activeMinigameJob, setActiveMinigameJob] = useState<JobListing | null>(null);
  const [minigameStep, setMinigameStep] = useState<'closed' | 'instruction' | 'playing'>('closed');
  const [minigameTimeLeft, setMinigameTimeLeft] = useState<number>(30);
  const [minigameCompletions, setMinigameCompletions] = useState<number>(0);
  const [minigameFields, setMinigameFields] = useState<[string, string, string, string]>(['', '', '', '']);
  const minigameTimerRef = useRef<any>(null);

  // Open Minigame Modal
  const handleOpenMinigameModal = (job: JobListing) => {
    setActiveMinigameJob(job);
    setMinigameStep('instruction');
    setMinigameTimeLeft(30);
    setMinigameCompletions(0);
    setMinigameFields(['', '', '', '']);
  };

  // Start 30-Second Minigame
  const handleStartMinigame = () => {
    setMinigameStep('playing');
    setMinigameTimeLeft(30);
    setMinigameCompletions(0);
    setMinigameFields(['', '', '', '']);

    if (minigameTimerRef.current) {
      clearInterval(minigameTimerRef.current);
    }

    minigameTimerRef.current = setInterval(() => {
      setMinigameTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(minigameTimerRef.current);
          minigameTimerRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Submit Task (Requirement: all 4 fields non-empty)
  const handleSubmitMinigameTask = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (minigameStep !== 'playing') return;

    const allFilled = minigameFields.every(f => f.trim() !== '');
    if (!allFilled) return;

    const nextCompletions = minigameCompletions + 1;
    setMinigameCompletions(nextCompletions);
    setMinigameFields(['', '', '', '']);

    if (nextCompletions >= 5) {
      // Early Finish Win Condition (5 tasks)
      if (minigameTimerRef.current) {
        clearInterval(minigameTimerRef.current);
        minigameTimerRef.current = null;
      }
      handleFinishMinigame(5);
    }
  };

  // Time Out Handler
  useEffect(() => {
    if (minigameStep === 'playing' && minigameTimeLeft === 0) {
      if (minigameTimerRef.current) {
        clearInterval(minigameTimerRef.current);
        minigameTimerRef.current = null;
      }
      handleFinishMinigame(minigameCompletions);
    }
  }, [minigameTimeLeft, minigameStep]);

  // Clean timer interval on unmount
  useEffect(() => {
    return () => {
      if (minigameTimerRef.current) {
        clearInterval(minigameTimerRef.current);
      }
    };
  }, []);

  // Payout Sequence & 7-Day Cooldown (604,800,000 ms)
  const handleFinishMinigame = async (finalCompletions: number) => {
    const jobToProcess = activeMinigameJob;
    if (!jobToProcess) return;

    setMinigameStep('closed');

    const nowMs = systemTime.getTime();
    const cooldownMs = 604800000; // 7 days in ms
    const nextClaimTime = nowMs + cooldownMs;

    const userApp = applications.find(
      a => a.userId === 'user_me' && (a.jobId === jobToProcess.id || a.jobTitle === jobToProcess.title) && a.status === 'awarded'
    );

    const isNGN = jobToProcess.currency === 'NGN' || (userApp && userApp.paymentBank === 'monipay') || jobCurrencyTab === 'NGN';
    const totalEarnings = isNGN ? finalCompletions * 20000 * 1000 : finalCompletions * 20000;
    const formattedEarnings = isNGN ? `₦${totalEarnings.toLocaleString()}` : `$${totalEarnings.toLocaleString()}`;

    const dateStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const txId = 'tx_career_' + Date.now();

    if (finalCompletions > 0) {
      if (isNGN) {
        const moniBal = parseFloat(localStorage.getItem('monipay_balance') || '250000');
        localStorage.setItem('monipay_balance', (moniBal + totalEarnings).toString());

        const txsStr = localStorage.getItem('monipay_transactions') || '[]';
        let txs: any[] = [];
        try { txs = JSON.parse(txsStr); } catch (e) {}
        txs.unshift({
          id: txId,
          type: 'inbound',
          title: 'Career Earnings',
          subtitle: `Career Earnings: ${finalCompletions}/5 tasks completed.`,
          amount: totalEarnings,
          currency: '₦',
          date: new Date().toISOString(),
          timeStr: dateStr,
          status: 'completed',
          recipient: jobToProcess.title
        });
        localStorage.setItem('monipay_transactions', JSON.stringify(txs));
        window.dispatchEvent(new Event('monipay_external_update'));
      } else {
        const walletsStr = localStorage.getItem('polynational_wallets');
        let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
        if (walletsStr) {
          try { wallets = JSON.parse(walletsStr); } catch (e) {}
        }
        wallets.usd = (wallets.usd || 0) + totalEarnings;
        localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
        localStorage.setItem('polynational_usd', wallets.usd.toString());

        const txsStr = localStorage.getItem('polynational_transactions') || '[]';
        let txs: any[] = [];
        try { txs = JSON.parse(txsStr); } catch (e) {}
        txs.unshift({
          id: txId,
          type: 'Credit',
          source: 'Career Shift Earnings',
          title: 'Career Earnings',
          subtitle: `Career Earnings: ${finalCompletions}/5 tasks completed.`,
          amount: totalEarnings,
          currency: 'USD',
          timestamp: dateStr,
          status: 'Completed'
        });
        localStorage.setItem('polynational_transactions', JSON.stringify(txs));
        window.dispatchEvent(new Event('polynational_external_update'));
      }

      onTriggerNotification(
        "SHIFT COMPLETED! 🌟",
        `Completed ${finalCompletions}/5 tasks in 30s. Earned ${formattedEarnings} credited to your ${isNGN ? 'MoniPay' : 'Polynational'} account.`
      );
      addLog(`Special Careers: Completed ${finalCompletions}/5 tasks for "${jobToProcess.title}". Earned ${formattedEarnings}. Weekly shift cooldown applied.`);
    } else {
      onTriggerNotification(
        "TIME EXPIRED! ⏳",
        "Time expired! You completed 0 tasks and earned nothing. Try again next week."
      );
      addLog(`Special Careers: 0 tasks completed in 30s for "${jobToProcess.title}". 0 payout. Weekly shift cooldown applied.`);
    }

    // Update job application record with 7-day cooldown (604800000 ms)
    const updatedApps = applications.map(a => {
      if (a.userId === 'user_me' && (a.jobId === jobToProcess.id || a.jobTitle === jobToProcess.title) && a.status === 'awarded') {
        return {
          ...a,
          nextClaimAvailableAt: nextClaimTime
        };
      }
      return a;
    });

    setApplications(updatedApps);
    await setHeavyItem('jobApplications', updatedApps);
    await setHeavyItem('lifestyle_job_applications', updatedApps);
    setActiveMinigameJob(null);
  };

  // Payout / Claim Salary Processing State
  const [claimingJob, setClaimingJob] = useState<JobListing | null>(null);
  const [claimCountdown, setClaimCountdown] = useState<number>(5);
  const [claimSuccessReceipt, setClaimSuccessReceipt] = useState<{
    jobTitle: string;
    amountStr: string;
    bankName: string;
    txId: string;
    newBalanceStr: string;
  } | null>(null);

  // Resignation & One-Job Replacement Modal States
  const [showResignModal, setShowResignModal] = useState(false);
  const [replacePositionModalJob, setReplacePositionModalJob] = useState<JobListing | null>(null);
  const [replacePaymentBank, setReplacePaymentBank] = useState<'monipay' | 'polynational'>('polynational');
  const [replaceFeeError, setReplaceFeeError] = useState<string | null>(null);
  const [isSubmittingReplacement, setIsSubmittingReplacement] = useState(false);

  // Admin Add Job Form State
  const [isAdminJobOpen, setIsAdminJobOpen] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobBank, setNewJobBank] = useState<'monipay' | 'polynational'>('polynational');
  const [newJobCurrency, setNewJobCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'NGN'>('USD');
  const [newJobAmountInput, setNewJobAmountInput] = useState('');
  const [newJobType, setNewJobType] = useState<'low' | 'mid' | 'high'>('mid');
  const [newJobDesc, setNewJobDesc] = useState('');
  const [jobAdminMessage, setJobAdminMessage] = useState<string | null>(null);

  // Sync Jobs to localStorage & IndexedDB
  useEffect(() => {
    localStorage.setItem('lifestyle_jobs', JSON.stringify(jobs));
    setHeavyItem('globalJobs', jobs);
    setHeavyItem('lifestyle_jobs', jobs);
  }, [jobs]);

  // Sync Connected Banks to localStorage
  useEffect(() => {
    localStorage.setItem('lifestyle_connected_banks', JSON.stringify(connectedBanks));
  }, [connectedBanks]);

  // Handle Admin Job Bank Choice Switch
  useEffect(() => {
    if (newJobBank === 'monipay') {
      setNewJobCurrency('NGN');
    } else if (newJobCurrency === 'NGN') {
      setNewJobCurrency('USD');
    }
  }, [newJobBank]);

  // ==========================================
  // REAL ESTATE & JOBS PERSISTENCE (INDEXEDDB)
  // ==========================================
  const [properties, setProperties] = useState<ApartmentListing[]>([]);
  const [propertiesHydrated, setPropertiesHydrated] = useState(false);

  // Migrate legacy data from localStorage & fetch heavy data from IndexedDB on load
  useEffect(() => {
    const initStorage = async () => {
      try {
        await migrateFromLocalStorageToIndexedDB([
          'globalProperties',
          'lifestyle_apartments',
          'shopit_products_v2',
          'globalShopitInventory',
          'globalJobs',
          'lifestyle_jobs',
          'jobApplications'
        ]);

        // Properties initialization
        const dbProps = (await getHeavyItem<ApartmentListing[]>('globalProperties')) ?? 
                        (await getHeavyItem<ApartmentListing[]>('lifestyle_apartments'));
        if (dbProps !== null && dbProps !== undefined && Array.isArray(dbProps)) {
          setProperties(dbProps);
        } else {
          await setHeavyItem('globalProperties', INITIAL_PROPERTIES);
          await setHeavyItem('lifestyle_apartments', INITIAL_PROPERTIES);
          setProperties(INITIAL_PROPERTIES);
        }
        setPropertiesHydrated(true);

        // Jobs initialization (ensure 15 tiered jobs exist) & Lazy Evaluation Eviction Engine
        const dbJobs = (await getHeavyItem<JobListing[]>('globalJobs')) ??
                       (await getHeavyItem<JobListing[]>('lifestyle_jobs'));
        if (dbJobs && Array.isArray(dbJobs) && dbJobs.some(j => j.id === 'job_low_1')) {
          const nowMs = systemTime.getTime();
          let termExpired = false;

          const evaluatedJobs = dbJobs.map(j => {
            const isPres = j.isPresident || j.id === 'job_high_5' || (j.title && j.title.toLowerCase().includes('president'));
            const expiresMs = parseTimestamp(j.termExpiresAt);
            if (isPres && j.isOccupied === true && expiresMs !== null && nowMs >= expiresMs) {
              termExpired = true;
              console.log("Lazy Evaluation Engine: Presidential term expired (1 year limit reached). Evicting current occupant...");

              // Strip user presidential flags if user was president
              if (j.occupiedBy === 'user_me') {
                localStorage.setItem('is_mr_president', 'false');
                localStorage.removeItem('is_mr_president');
                localStorage.removeItem('user_job_title');
              }

              return {
                ...j,
                isOccupied: false,
                occupiedBy: null as any,
                termExpiresAt: null as any
              };
            }
            return j;
          });

          if (termExpired) {
            await setHeavyItem('globalJobs', evaluatedJobs);
            await setHeavyItem('lifestyle_jobs', evaluatedJobs);
            localStorage.setItem('lifestyle_jobs', JSON.stringify(evaluatedJobs));
            setJobs(evaluatedJobs);

            // Purge election slate for President
            const dbApps = (await getHeavyItem<JobApplication[]>('jobApplications')) ??
                           (await getHeavyItem<JobApplication[]>('lifestyle_job_applications'));
            if (dbApps && Array.isArray(dbApps)) {
              const purgedApps = dbApps.filter(a => {
                const isPresApp = a.jobId === 'job_high_5' || a.jobId === 'president' || (a.jobTitle && a.jobTitle.toLowerCase().includes('president'));
                return !isPresApp;
              });
              await setHeavyItem('jobApplications', purgedApps);
              await setHeavyItem('lifestyle_job_applications', purgedApps);
              setApplications(purgedApps);
            }
          } else {
            setJobs(dbJobs);
            const dbApps = (await getHeavyItem<JobApplication[]>('jobApplications')) ??
                           (await getHeavyItem<JobApplication[]>('lifestyle_job_applications'));
            if (dbApps && Array.isArray(dbApps)) {
              setApplications(dbApps);
            }
          }
        } else {
          await setHeavyItem('globalJobs', INITIAL_JOBS);
          await setHeavyItem('lifestyle_jobs', INITIAL_JOBS);
          localStorage.setItem('lifestyle_jobs', JSON.stringify(INITIAL_JOBS));
          setJobs(INITIAL_JOBS);

          const dbApps = (await getHeavyItem<JobApplication[]>('jobApplications')) ??
                         (await getHeavyItem<JobApplication[]>('lifestyle_job_applications'));
          if (dbApps && Array.isArray(dbApps)) {
            setApplications(dbApps);
          }
        }
      } catch (e) {
        console.error("Error initializing IndexedDB data:", e);
        setProperties(INITIAL_PROPERTIES);
        setJobs(INITIAL_JOBS);
      }
    };
    initStorage();
  }, []);

  // Reload jobs and applications on global eviction or external updates
  useEffect(() => {
    const handleSync = async () => {
      const dbJobs = (await getHeavyItem<JobListing[]>('globalJobs')) ??
                     (await getHeavyItem<JobListing[]>('lifestyle_jobs'));
      if (dbJobs && Array.isArray(dbJobs)) {
        setJobs(dbJobs);
      }
      const dbApps = (await getHeavyItem<JobApplication[]>('jobApplications')) ??
                     (await getHeavyItem<JobApplication[]>('lifestyle_job_applications'));
      if (dbApps && Array.isArray(dbApps)) {
        setApplications(dbApps);
      }
    };

    window.addEventListener('lifestyle_jobs_updated', handleSync);
    window.addEventListener('president_evicted', handleSync);
    return () => {
      window.removeEventListener('lifestyle_jobs_updated', handleSync);
      window.removeEventListener('president_evicted', handleSync);
    };
  }, []);

  // Safe State Recovery: Forcefully purge stale President application records when seat is unoccupied
  useEffect(() => {
    if (jobs.length === 0) return;

    const presJob = jobs.find(j => j.isPresident || j.id === 'job_high_5' || (j.title && j.title.toLowerCase().includes('president')));
    if (!presJob) return;

    // Check if President role is unoccupied
    if (!presJob.isOccupied) {
      const activeVerifyingApps = applications.filter(a => 
        (a.jobId === 'job_high_5' || a.jobId === 'president' || a.jobTitle.toLowerCase().includes('president')) && 
        a.status === 'verifying'
      );

      // If no active 24-hour election pool is verifying, check if stale apps exist
      if (activeVerifyingApps.length === 0) {
        const staleApps = applications.filter(a => 
          a.jobId === 'job_high_5' || a.jobId === 'president' || (a.jobTitle && a.jobTitle.toLowerCase().includes('president'))
        );

        if (staleApps.length > 0) {
          console.log("Safe State Recovery: Unoccupied President role detected with stale application data. Purging election slate so 'Apply' button renders immediately.");
          const cleanedApps = applications.filter(a => {
            const isPresApp = a.jobId === 'job_high_5' || a.jobId === 'president' || (a.jobTitle && a.jobTitle.toLowerCase().includes('president'));
            return !isPresApp;
          });
          setApplications(cleanedApps);
          setHeavyItem('jobApplications', cleanedApps);
          setHeavyItem('lifestyle_job_applications', cleanedApps);
        }
      }
    }
  }, [jobs, applications]);

  // Live 24-Hour Job Verification Timer Check & Election Resolution Engine
  useEffect(() => {
    const nowMs = systemTime.getTime();
    let appsChanged = false;
    let jobsChanged = false;

    // 1. Check if any active President term has expired
    let updatedJobs = jobs.map(j => {
      const isPres = j.isPresident || j.id === 'job_high_5' || (j.title && j.title.toLowerCase().includes('president'));
      const expiresMs = parseTimestamp(j.termExpiresAt);
      if (isPres && j.isOccupied && expiresMs !== null && nowMs >= expiresMs) {
        jobsChanged = true;
        if (j.occupiedBy === 'user_me') {
          localStorage.setItem('is_mr_president', 'false');
          localStorage.removeItem('is_mr_president');
          localStorage.removeItem('user_job_title');
        }
        return { ...j, isOccupied: false, occupiedBy: undefined, termExpiresAt: undefined };
      }
      return j;
    });

    let updatedApps = [...applications];

    // On term expiry, purge election slate for President
    if (jobsChanged) {
      appsChanged = true;
      updatedApps = updatedApps.filter(a => {
        const isPresApp = a.jobId === 'job_high_5' || a.jobId === 'president' || (a.jobTitle && a.jobTitle.toLowerCase().includes('president'));
        return !isPresApp;
      });
    }

    // 2. Check for President election pool draw resolution
    const verifyingPresApps = updatedApps.filter(a => 
      (a.jobId === 'job_high_5' || a.jobTitle.toLowerCase().includes('president')) && 
      a.status === 'verifying' && 
      nowMs >= a.verifiesAtTimestamp &&
      !a.userId.startsWith('candidate_')
    );

    if (verifyingPresApps.length > 0) {
      appsChanged = true;

      // All verifying candidates in the current election pool (excluding legacy simulated candidates)
      const candidates = updatedApps.filter(a => 
        (a.jobId === 'job_high_5' || a.jobTitle.toLowerCase().includes('president')) && 
        a.status === 'verifying' &&
        !a.userId.startsWith('candidate_')
      );

      if (candidates.length === 1) {
        // UNCONTESTED AUTO-WIN CONDITION
        const winner = candidates[0];

        updatedApps = updatedApps.map(a => {
          if ((a.jobId === 'job_high_5' || a.jobTitle.toLowerCase().includes('president')) && a.status === 'verifying') {
            if (a.id === winner.id) {
              return { ...a, status: 'awarded' as const };
            } else {
              return { ...a, status: 'rejected' as const };
            }
          }
          return a;
        });

        updatedJobs = updatedJobs.map(j => {
          if (j.isPresident || j.id === 'job_high_5') {
            jobsChanged = true;
            return {
              ...j,
              isOccupied: true,
              occupiedBy: winner.userId,
              termExpiresAt: (winner.appliedAtTimestamp || nowMs) + 31536000000 // 1 year term
            };
          }
          return j;
        });

        if (winner.userId === 'user_me') {
          localStorage.setItem('user_job_title', 'President of the State/Public');
          localStorage.setItem('is_mr_president', 'true');
          onTriggerNotification("UNCONTESTED ELECTION VICTORY! 👑", "Congratulations! As the sole candidate in the election pool, you have automatically won the Presidency!");
          addLog("Presidential Election: User won uncontested election and assumed office!");
        }
      } else if (candidates.length > 1) {
        // CONTESTED ELECTION DYNAMIC RANDOM DRAW
        const winnerIndex = Math.floor(Math.random() * candidates.length);
        const winner = candidates[winnerIndex];

        updatedApps = updatedApps.map(a => {
          if ((a.jobId === 'job_high_5' || a.jobTitle.toLowerCase().includes('president')) && a.status === 'verifying') {
            if (a.id === winner.id) {
              return { ...a, status: 'awarded' as const };
            } else {
              return { ...a, status: 'rejected' as const };
            }
          }
          return a;
        });

        updatedJobs = updatedJobs.map(j => {
          if (j.isPresident || j.id === 'job_high_5') {
            jobsChanged = true;
            return {
              ...j,
              isOccupied: true,
              occupiedBy: winner.userId,
              termExpiresAt: (winner.appliedAtTimestamp || nowMs) + 31536000000
            };
          }
          return j;
        });

        if (winner.userId === 'user_me') {
          localStorage.setItem('user_job_title', 'President of the State/Public');
          localStorage.setItem('is_mr_president', 'true');
          onTriggerNotification("ELECTION VICTORY! 👑", "Congratulations! You won the Presidential Election draw and have been officially inaugurated as President!");
          addLog("Presidential Election: User won the election draw and assumed office!");
        } else {
          onTriggerNotification("ELECTION RESULTS 🏛️", "ELECTION RESULTS: You did not win the Presidency. Your campaign funds have been exhausted.");
          addLog("Presidential Election: Candidate won the election draw.");
        }
      }
    }

    // 3. Process regular non-President job verification timers
    updatedApps = updatedApps.map(app => {
      if (!(app.jobId === 'job_high_5' || app.jobTitle.toLowerCase().includes('president')) && 
          app.status === 'verifying' && 
          nowMs >= app.verifiesAtTimestamp) {
        appsChanged = true;
        localStorage.setItem('user_job_title', app.jobTitle);
        onTriggerNotification("Job Application Awarded! 🎉", `Your application for "${app.jobTitle}" has been verified and officially awarded!`);
        addLog(`Job Registry: Application verified and awarded for "${app.jobTitle}".`);
        return { ...app, status: 'awarded' as const };
      }
      return app;
    });

    if (appsChanged) {
      setApplications(updatedApps);
      setHeavyItem('jobApplications', updatedApps);
      setHeavyItem('lifestyle_job_applications', updatedApps);
    }

    if (jobsChanged) {
      setJobs(updatedJobs);
      setHeavyItem('globalJobs', updatedJobs);
      setHeavyItem('lifestyle_jobs', updatedJobs);
      localStorage.setItem('lifestyle_jobs', JSON.stringify(updatedJobs));
    }
  }, [systemTime, applications, jobs]);

  // Handle Application Fee Payment & Registry Creation
  const handleConfirmPurchaseApplication = async () => {
    if (!applyingJob) return;
    setAppFeeErrorModal(null);
    setIsSubmittingApp(true);

    const dateStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const txId = 'tx_job_' + Date.now();

    const isSpecialJob = applyingJob.type === 'special' || !!applyingJob.requiredSkillId;

    if (appPaymentBank === 'monipay') {
      const applicationFeeNGN = isSpecialJob
        ? (applyingJob.specialApplicationFeeUSD || 100000) * 1000
        : (applyingJob.currency === 'NGN' ? applyingJob.numericAmount : applyingJob.numericAmount * 1000) * 0.5;

      const moniBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');
      if (moniBal < applicationFeeNGN) {
        setAppFeeErrorModal(`APPLICATION DECLINED: Insufficient funds in your MoniPay account (Required: ₦${applicationFeeNGN.toLocaleString()}).`);
        setIsSubmittingApp(false);
        return;
      }

      // Deduct Fee
      const updatedBal = Math.max(0, moniBal - applicationFeeNGN);
      localStorage.setItem('monipay_balance', updatedBal.toString());

      // Log MoniPay Receipt
      const txsStr = localStorage.getItem('monipay_transactions') || '[]';
      let txs: any[] = [];
      try { txs = JSON.parse(txsStr); } catch (e) {}
      txs.unshift({
        id: txId,
        type: 'outbound',
        title: isSpecialJob ? `Special Career Application Fee: ${applyingJob.title}` : `Job Application Form Purchase: ${applyingJob.title}`,
        subtitle: isSpecialJob ? `Instant Hire Special Career Fee` : `Application Fee (50% Monthly Rate)`,
        amount: applicationFeeNGN,
        timeStr: dateStr,
        date: dateStr,
        status: 'completed',
        recipient: 'Government Job Recruitment Board'
      });
      localStorage.setItem('monipay_transactions', JSON.stringify(txs));
      window.dispatchEvent(new Event('monipay_external_update'));

    } else {
      const applicationFeeUSD = isSpecialJob
        ? (applyingJob.specialApplicationFeeUSD || 100000)
        : (applyingJob.currency === 'USD' ? applyingJob.numericAmount : applyingJob.numericAmount) * 0.5;

      const walletsStr = localStorage.getItem('polynational_wallets');
      let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
      if (walletsStr) {
        try { wallets = JSON.parse(walletsStr); } catch (e) {}
      }

      if (wallets.usd < applicationFeeUSD) {
        setAppFeeErrorModal(`APPLICATION DECLINED: Insufficient funds in your Polynational account (Required: $${applicationFeeUSD.toLocaleString()}).`);
        setIsSubmittingApp(false);
        return;
      }

      // Deduct Fee
      wallets.usd = Math.max(0, wallets.usd - applicationFeeUSD);
      localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
      localStorage.setItem('polynational_usd', wallets.usd.toString());

      // Log Polynational Receipt
      const txsStr = localStorage.getItem('polynational_transactions') || '[]';
      let txs: any[] = [];
      try { txs = JSON.parse(txsStr); } catch (e) {}
      txs.unshift({
        id: txId,
        type: 'Debit',
        source: isSpecialJob ? 'Special Career Instant Hire' : 'Job Application Form Purchase',
        amount: applicationFeeUSD,
        currency: 'USD',
        timestamp: dateStr,
        title: isSpecialJob ? `Special Career Fee: ${applyingJob.title}` : `Job Application Form Purchase: ${applyingJob.title}`,
        status: 'Completed',
        recipient: 'Government Job Recruitment Board'
      });
      localStorage.setItem('polynational_transactions', JSON.stringify(txs));
      window.dispatchEvent(new Event('polynational_external_update'));
    }

    // Save Application to IndexedDB
    const nowMs = systemTime.getTime();

    if (isSpecialJob) {
      // SPECIAL CAREER INSTANT HIRE
      const newApp: JobApplication = {
        id: 'app_' + applyingJob.id + '_' + Date.now(),
        jobId: applyingJob.id,
        userId: 'user_me',
        appliedAtTimestamp: nowMs,
        verifiesAtTimestamp: nowMs, // INSTANT
        status: 'awarded', // INSTANTLY AWARDED!
        jobTitle: applyingJob.title,
        monthlySalary: applyingJob.numericAmount,
        currency: applyingJob.currency,
        paymentBank: appPaymentBank,
        nextClaimAvailableAt: nowMs
      };

      // Auto-terminate any existing active/verifying jobs for user_me to enforce One-Job-At-A-Time
      const otherApps = applications.map(a => {
        if (a.userId === 'user_me' && (a.status === 'awarded' || a.status === 'verifying')) {
          return { ...a, status: 'rejected' as const };
        }
        return a;
      });

      let updatedAppsList = [...otherApps.filter(a => a.id !== newApp.id), newApp];

      setApplications(updatedAppsList);
      await setHeavyItem('jobApplications', updatedAppsList);
      await setHeavyItem('lifestyle_job_applications', updatedAppsList);

      localStorage.setItem('user_job_title', applyingJob.title);
      localStorage.removeItem('is_mr_president');

      setIsSubmittingApp(false);
      setApplyingJob(null);

      onTriggerNotification(
        "INSTANT HIRE CONGRATULATIONS! 🌟",
        `You have been instantly hired as "${applyingJob.title}"! Your 30-day salary cycle is now active.`
      );
      addLog(`Special Careers: Instant hire executed for "${applyingJob.title}". 30-day salary timer running.`);
      return;
    }

    const isPresidentJob = applyingJob.isPresident || applyingJob.id === 'job_high_5' || applyingJob.title.toLowerCase().includes('president');

    // Find if an active election cycle is already running with verifying applications
    const activePresApps = applications.filter(a => 
      (a.jobId === applyingJob.id || a.jobTitle.toLowerCase().includes('president')) && 
      a.status === 'verifying'
    );

    // If an election cycle is already running, match its exact verifiesAtTimestamp. Otherwise set 24 hours.
    const verifiesAt = activePresApps.length > 0 
      ? activePresApps[0].verifiesAtTimestamp 
      : nowMs + 86400000;

    const newApp: JobApplication = {
      id: 'app_' + applyingJob.id + '_' + Date.now(),
      jobId: applyingJob.id,
      userId: 'user_me',
      appliedAtTimestamp: nowMs,
      verifiesAtTimestamp: verifiesAt,
      status: 'verifying',
      jobTitle: applyingJob.title,
      monthlySalary: applyingJob.numericAmount,
      currency: applyingJob.currency,
      paymentBank: appPaymentBank
    };

    let updatedAppsList = [...applications.filter(a => a.id !== newApp.id && !a.userId.startsWith('candidate_')), newApp];

    setApplications(updatedAppsList);
    await setHeavyItem('jobApplications', updatedAppsList);
    await setHeavyItem('lifestyle_job_applications', updatedAppsList);

    setIsSubmittingApp(false);
    setApplyingJob(null);

    onTriggerNotification(
      "Application Form Submitted!",
      `Successfully purchased form for "${applyingJob.title}". 24-hour verification timer activated.`
    );
    addLog(`Job Application Registry: Form purchased for "${applyingJob.title}". Verification timer running.`);
  };

  const [propertyFilter, setPropertyFilter] = useState<'all' | 'apartment' | 'realestate'>('all');
  const [propSearch, setPropSearch] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<ApartmentListing | null>(null);

  // Carousel active image index inside modal
  const [carouselIndex, setCarouselIndex] = useState<number>(0);

  // Admin Add Property Form State
  const [isAdminPropOpen, setIsAdminPropOpen] = useState(false);
  const [adminPropTab, setAdminPropTab] = useState<'add' | 'manage'>('add');
  const [propType, setPropType] = useState<'apartment' | 'realestate'>('apartment');
  const [propTitle, setPropTitle] = useState('');
  const [propNumericPrice, setPropNumericPrice] = useState('');
  const [propBillingCycle, setPropBillingCycle] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [propCurrency, setPropCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'NGN'>('USD');
  const [propLocation, setPropLocation] = useState('');
  const [propBeds, setPropBeds] = useState('3');
  const [propBaths, setPropBaths] = useState('3');
  const [propDesc, setPropDesc] = useState('');
  const [propImagesBase64, setPropImagesBase64] = useState<string[]>([]);
  const [propImageUploading, setPropImageUploading] = useState(false);
  const [propAdminMessage, setPropAdminMessage] = useState<string | null>(null);

  // Deletion State
  const [propertyToDelete, setPropertyToDelete] = useState<ApartmentListing | null>(null);
  const [showUserDeleteConfirm, setShowUserDeleteConfirm] = useState(false);
  const [showDemolitionModal, setShowDemolitionModal] = useState(false);
  const [demolitionBank, setDemolitionBank] = useState<'monipay' | 'polynational'>('monipay');
  const [demolitionError, setDemolitionError] = useState<string | null>(null);
  const [deletionSuccessMsg, setDeletionSuccessMsg] = useState<string | null>(null);

  // Seller P2P Banking Details Modal State (Mandatory before property injection)
  const [isSellerBankModalOpen, setIsSellerBankModalOpen] = useState(false);
  const [sellerBankName, setSellerBankName] = useState('MoniPay Bank');
  const [sellerAccountNumber, setSellerAccountNumber] = useState('0123456789');
  const [sellerAccountName, setSellerAccountName] = useState('Edward Azubuike');
  const [sellerBankError, setSellerBankError] = useState<string | null>(null);

  // Buyer P2P Checkout Modal & Background Persistence State
  const [activeCheckoutProperty, setActiveCheckoutProperty] = useState<ApartmentListing | null>(() => {
    const saved = localStorage.getItem('lifestyle_pending_checkout');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return null;
  });

  const [verificationError, setVerificationError] = useState<{
    title: string;
    message: string;
    requiredAccount: string;
    requiredName: string;
    requiredAmount: string;
    actualFound?: string;
  } | null>(null);

  const [verificationSuccess, setVerificationSuccess] = useState<{
    title: string;
    isRented: boolean;
    folder: string;
    amountStr: string;
  } | null>(null);

  // Copy feedback state & handler
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopyText = (text: string, fieldId: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  };

  // Helper to ensure apartment / rental properties always display 'Rent' rather than 'Buy'
  const formatPropertyPrice = (prop: ApartmentListing | null) => {
    if (!prop) return '';
    if (prop.propertyType === 'apartment') {
      let clean = prop.price.replace(/\s*Buy/gi, ' Rent');
      if (!clean.toLowerCase().includes('rent')) {
        clean += ' Rent';
      }
      return clean;
    }
    return prop.price;
  };

  // Helper to commit property deletion to Database FIRST, then update UI State SECOND
  const deletePropertyFromDBAndState = async (propertyToDeleteId: string) => {
    // 1. Pull current master array from IndexedDB storage first
    let currentStorageList: ApartmentListing[] = [];
    try {
      const dbProps = (await getHeavyItem<ApartmentListing[]>('globalProperties')) ?? 
                      (await getHeavyItem<ApartmentListing[]>('lifestyle_apartments'));
      if (dbProps && Array.isArray(dbProps)) {
        currentStorageList = dbProps;
      } else {
        currentStorageList = properties;
      }
    } catch (e) {
      console.error("Error pulling master array prior to deletion:", e);
      currentStorageList = properties;
    }

    // 2. Filter out deleted item using strict unique ID check
    const updatedProperties = currentStorageList.filter(p => p.id !== propertyToDeleteId);

    // 3. Commit to Database FIRST
    await setHeavyItem('globalProperties', updatedProperties);
    await setHeavyItem('lifestyle_apartments', updatedProperties);
    // Clear any stale legacy localStorage keys so migration won't resurrect old data
    localStorage.removeItem('lifestyle_apartments');
    localStorage.removeItem('globalProperties');

    // 4. Update UI State SECOND (only after storage write-back completes)
    setProperties(updatedProperties);

    return updatedProperties;
  };

  // Handler when user clicks "Delete Property"
  const handleInitiatePropertyDelete = (property: ApartmentListing) => {
    setPropertyToDelete(property);
    setDemolitionError(null);

    const isUserOwned = property.ownerId === 'user_me';
    if (isUserOwned) {
      setShowUserDeleteConfirm(true);
    } else {
      setShowDemolitionModal(true);
    }
  };

  // Confirm delete for User's Own Property (Branch A)
  const handleConfirmUserPropertyDelete = async () => {
    if (!propertyToDelete) return;

    await deletePropertyFromDBAndState(propertyToDelete.id);

    setDeletionSuccessMsg(`Successfully deleted your listing "${propertyToDelete.title}".`);
    setShowUserDeleteConfirm(false);
    setPropertyToDelete(null);

    setTimeout(() => setDeletionSuccessMsg(null), 4000);
  };

  // Confirm demolition fee payment and delete for System Property (Branch B)
  const handlePayDemolitionFeeAndDelete = async () => {
    if (!propertyToDelete) return;
    setDemolitionError(null);

    const dateStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const txId = 'demo_' + Date.now();

    if (demolitionBank === 'monipay') {
      const feeInNGN = 10000;
      const moniBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');

      if (moniBal < feeInNGN) {
        setDemolitionError("Transaction Declined: Insufficient funds.");
        return;
      }

      // Deduct ₦10,000
      const updatedBal = Math.max(0, moniBal - feeInNGN);
      localStorage.setItem('monipay_balance', updatedBal.toString());

      // Log transaction receipt
      const txsStr = localStorage.getItem('monipay_transactions') || '[]';
      let txs: any[] = [];
      try { txs = JSON.parse(txsStr); } catch (e) {}
      txs.unshift({
        id: txId,
        type: 'outbound',
        title: 'System Property Demolition Fee',
        subtitle: propertyToDelete.title,
        amount: feeInNGN,
        timeStr: dateStr,
        date: dateStr,
        status: 'completed',
        recipient: 'Lifestyle Market Gateway'
      });
      localStorage.setItem('monipay_transactions', JSON.stringify(txs));
      window.dispatchEvent(new Event('monipay_external_update'));

    } else {
      const feeInUSD = 10;
      const walletsStr = localStorage.getItem('polynational_wallets');
      let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
      if (walletsStr) {
        try { wallets = JSON.parse(walletsStr); } catch (e) {}
      }

      if (wallets.usd < feeInUSD) {
        setDemolitionError("Transaction Declined: Insufficient funds.");
        return;
      }

      // Deduct $10
      wallets.usd = Math.max(0, wallets.usd - feeInUSD);
      localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
      localStorage.setItem('polynational_usd', wallets.usd.toString());

      // Log transaction receipt
      const txsStr = localStorage.getItem('polynational_transactions') || '[]';
      let txs: any[] = [];
      try { txs = JSON.parse(txsStr); } catch (e) {}
      txs.unshift({
        id: txId,
        type: 'Debit',
        source: 'System Property Demolition Fee',
        amount: feeInUSD,
        currency: 'USD',
        timestamp: dateStr,
        title: `System Property Demolition Fee: ${propertyToDelete.title}`,
        status: 'Completed',
        recipient: 'Lifestyle Market Gateway'
      });
      localStorage.setItem('polynational_transactions', JSON.stringify(txs));
      window.dispatchEvent(new Event('polynational_external_update'));
    }

    // Commit system property deletion to database FIRST, then update UI state SECOND
    await deletePropertyFromDBAndState(propertyToDelete.id);

    setShowDemolitionModal(false);
    setPropertyToDelete(null);
    setDeletionSuccessMsg("System property successfully removed from the market.");

    setTimeout(() => setDeletionSuccessMsg(null), 5000);
  };

  // Auto-sync active checkout state to localStorage for background persistence across app switching
  useEffect(() => {
    if (activeCheckoutProperty) {
      localStorage.setItem('lifestyle_pending_checkout', JSON.stringify(activeCheckoutProperty));
    } else {
      localStorage.removeItem('lifestyle_pending_checkout');
    }
  }, [activeCheckoutProperty]);

  // Injection Gateway Modal State
  const [pendingInjectionProp, setPendingInjectionProp] = useState<{
    title: string;
    propertyType: 'apartment' | 'realestate';
    priceStr: string;
    numericPrice: number;
    currency: 'USD' | 'EUR' | 'GBP' | 'NGN';
    billingCycle?: 'Monthly' | 'Yearly';
    location: string;
    bedrooms: number;
    bathrooms: number;
    description: string;
    images: string[];
    sellerBankName?: string;
    sellerAccountNumber?: string;
    sellerAccountName?: string;
  } | null>(null);

  const [selectedInjectionType, setSelectedInjectionType] = useState<'standard' | 'premium'>('standard');
  const [selectedInjectionBank, setSelectedInjectionBank] = useState<'polynational' | 'monipay'>('polynational');
  const [injectionProcessing, setInjectionProcessing] = useState(false);
  const [injectionError, setInjectionError] = useState<string | null>(null);

  // Sync Properties permanently to IndexedDB + Permanent Photo Vault (with compact localStorage mirror)
  useEffect(() => {
    if (!propertiesHydrated) return;
    void setHeavyItem('globalProperties', properties).catch(() => {});
    void setHeavyItem('lifestyle_apartments', properties).catch(() => {});
    try {
      localStorage.setItem('globalProperties', JSON.stringify(properties));
      localStorage.setItem('lifestyle_apartments', JSON.stringify(properties));
    } catch {
      // IndexedDB + Vault hold the full permanent copy including all property photos
    }
  }, [properties, propertiesHydrated]);

  // ==========================================
  // HANDLERS - JOB MARKETPLACE
  // ==========================================
  const handleAddJobSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setJobAdminMessage(null);

    if (!newJobTitle.trim() || !newJobAmountInput.trim() || !newJobDesc.trim()) {
      setJobAdminMessage("Error: Please fill out all required job fields.");
      return;
    }

    const numVal = parseFloat(newJobAmountInput.replace(/[^0-9.]/g, '')) || 5000;
    
    // Construct rate display string based on currency & bank choice
    let formattedRateStr = '';
    if (newJobCurrency === 'NGN') {
      formattedRateStr = `₦${numVal.toLocaleString()}/month`;
    } else if (newJobCurrency === 'EUR') {
      formattedRateStr = `€${numVal.toLocaleString()}/month`;
    } else if (newJobCurrency === 'GBP') {
      formattedRateStr = `£${numVal.toLocaleString()}/month`;
    } else {
      formattedRateStr = `$${numVal.toLocaleString()}/month`;
    }

    const createdJob: JobListing = {
      id: 'job_custom_' + Date.now(),
      title: newJobTitle.trim(),
      paymentRate: formattedRateStr,
      type: newJobType,
      currency: newJobCurrency,
      numericAmount: numVal,
      description: newJobDesc.trim()
    };

    setJobs(prev => [createdJob, ...prev]);

    // Automatically set default connected bank
    setConnectedBanks(prev => ({
      ...prev,
      [createdJob.id]: newJobBank
    }));

    // Reset form
    setNewJobTitle('');
    setNewJobAmountInput('');
    setNewJobDesc('');
    setJobAdminMessage(`Success! Posted ${createdJob.title} (${createdJob.paymentRate})`);
    
    onTriggerNotification("New Job Posted", `Listed ${createdJob.title} (${createdJob.paymentRate}) in Job Board.`);
    addLog(`Lifestyle App: Admin posted new ${createdJob.type} job "${createdJob.title}" (${createdJob.paymentRate})`);
  };

  const handleConnectBank = (job: JobListing, bankChoice: 'monipay' | 'polynational') => {
    setConnectedBanks(prev => ({
      ...prev,
      [job.id]: bankChoice
    }));
    setBankConnectModalJob(null);
    onTriggerNotification("Bank Connected", `Connected ${bankChoice === 'monipay' ? 'MoniPay (NGN)' : 'Polynational'} to ${job.title}`);
    addLog(`Lifestyle App: Connected ${bankChoice} to job ${job.title}`);
  };

  // Simulated Email Dispatch Helper
  const sendSimulatedEmail = (subject: string, body: string) => {
    const mailObj = {
      id: 'mail_payroll_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      sender: 'Lifestyle Payroll',
      senderEmail: 'payroll@lifestylemarket.com',
      senderPhoto: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=100',
      toName: 'Edward Azubuike',
      toEmail: 'user@lifestylemarket.com',
      subject,
      preview: body.length > 60 ? body.slice(0, 60) + '...' : body,
      body,
      time: systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false
    };

    try {
      const saved = localStorage.getItem('ios_mails');
      let mails: any[] = saved ? JSON.parse(saved) : [];
      mails.unshift(mailObj);
      localStorage.setItem('ios_mails', JSON.stringify(mails));
    } catch (e) {
      console.error("Error saving to ios_mails:", e);
    }

    window.dispatchEvent(new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Lifestyle Payroll',
        senderEmail: 'payroll@lifestylemarket.com',
        senderPhoto: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=100',
        toName: 'Edward Azubuike',
        toEmail: 'user@lifestylemarket.com',
        subject,
        preview: body.length > 60 ? body.slice(0, 60) + '...' : body,
        body,
        isSent: false
      }
    }));
  };

  // 24-Hour Asynchronous Salary Claim Handler
  const handleStartClaimSalary = async (job: JobListing) => {
    const userApp = applications.find(
      a => (a.jobId === job.id || a.jobTitle === job.title) && a.userId === 'user_me' && a.status === 'awarded'
    );
    if (!userApp) return;

    if (userApp.payoutStatus === 'processing') {
      return;
    }

    if (userApp.nextClaimAvailableAt && systemTime.getTime() < userApp.nextClaimAvailableAt) {
      return;
    }

    const bank = connectedBanks[job.id] || userApp.paymentBank || (jobCurrencyTab === 'NGN' || job.currency === 'NGN' ? 'monipay' : 'polynational');
    if (!bank) {
      setBankConnectModalJob(job);
      return;
    }

    const nowMs = systemTime.getTime();
    const payoutClearsAt = nowMs + 86400000; // 24 hours in ms

    const updatedApps = applications.map(a => {
      if (a.id === userApp.id) {
        return {
          ...a,
          paymentBank: bank,
          payoutStatus: 'processing' as const,
          payoutInitiatedAt: nowMs,
          payoutClearsAt: payoutClearsAt
        };
      }
      return a;
    });

    setApplications(updatedApps);
    await setHeavyItem('jobApplications', updatedApps);
    await setHeavyItem('lifestyle_job_applications', updatedApps);

    const isNGN = userApp.currency === 'NGN' || bank === 'monipay';
    const salaryAmt = isNGN
      ? (userApp.currency === 'NGN' ? userApp.monthlySalary : userApp.monthlySalary * 1000)
      : userApp.monthlySalary;
    const formattedAmt = isNGN ? `₦${salaryAmt.toLocaleString()}` : `$${salaryAmt.toLocaleString()}`;
    const bankName = bank === 'monipay' || isNGN ? 'MoniPay' : 'Polynational';

    sendSimulatedEmail(
      `Salary Payout Initiated - ${userApp.jobTitle}`,
      `Your monthly salary claim of ${formattedAmt} has been received. The funds are currently clearing and will reflect in your ${bankName} account in exactly 24 hours.`
    );

    onTriggerNotification(
      "PAYOUT INITIATED ⏳",
      `Salary claim of ${formattedAmt} initiated. Clearing in 24 hours.`
    );
    addLog(`Lifestyle App: User initiated 24-hour salary clearing for "${userApp.jobTitle}" (${formattedAmt}).`);
  };

  // Background Clearing Engine & Lazy Evaluation for 24-hour Salary Payouts
  useEffect(() => {
    if (applications.length === 0) return;

    const nowMs = systemTime.getTime();
    let changed = false;
    const currentApps = [...applications];

    const processPayouts = async () => {
      for (let i = 0; i < currentApps.length; i++) {
        const app = currentApps[i];
        if (
          app.userId === 'user_me' &&
          app.status === 'awarded' &&
          app.payoutStatus === 'processing' &&
          app.payoutClearsAt &&
          nowMs >= app.payoutClearsAt
        ) {
          changed = true;
          const isNGN = app.currency === 'NGN' || app.paymentBank === 'monipay';
          const bank = app.paymentBank || (isNGN ? 'monipay' : 'polynational');
          const salaryAmt = isNGN
            ? (app.currency === 'NGN' ? app.monthlySalary : app.monthlySalary * 1000)
            : app.monthlySalary;
          const formattedAmt = isNGN ? `₦${salaryAmt.toLocaleString()}` : `$${salaryAmt.toLocaleString()}`;
          const bankName = bank === 'monipay' || isNGN ? 'MoniPay' : 'Polynational';

          const txId = "tx_salary_" + Date.now();
          const isoDate = new Date().toISOString();
          const dateStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

          if (isNGN || bank === 'monipay') {
            // MoniPay Payout (NGN)
            const currentBal = parseFloat(localStorage.getItem('monipay_balance') || '250000');
            const updatedBal = currentBal + salaryAmt;
            localStorage.setItem('monipay_balance', updatedBal.toString());

            const txsStr = localStorage.getItem('monipay_transactions') || '[]';
            let txs: any[] = [];
            try { txs = JSON.parse(txsStr); } catch (e) {}
            txs.unshift({
              id: txId,
              type: 'inbound',
              title: `Salary Payout: ${app.jobTitle}`,
              subtitle: app.jobTitle,
              amount: salaryAmt,
              currency: "₦",
              date: isoDate,
              timeStr: dateStr,
              status: 'completed',
              recipient: app.jobTitle
            });
            localStorage.setItem('monipay_transactions', JSON.stringify(txs));
            window.dispatchEvent(new Event('monipay_external_update'));
          } else {
            // Polynational Payout (USD)
            const walletsStr = localStorage.getItem('polynational_wallets');
            let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
            if (walletsStr) {
              try { wallets = JSON.parse(walletsStr); } catch (e) {}
            }
            wallets.usd = (wallets.usd || 0) + salaryAmt;
            localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
            localStorage.setItem('polynational_usd', wallets.usd.toString());

            const txsStr = localStorage.getItem('polynational_transactions') || '[]';
            let txs: any[] = [];
            try { txs = JSON.parse(txsStr); } catch (e) {}
            txs.unshift({
              id: txId,
              type: 'Credit',
              title: `Salary Payout: ${app.jobTitle}`,
              source: `Salary Payout: ${app.jobTitle}`,
              amount: salaryAmt,
              currency: "$",
              date: isoDate,
              timestamp: dateStr,
              status: 'Completed',
              recipient: app.jobTitle
            });
            localStorage.setItem('polynational_transactions', JSON.stringify(txs));
            window.dispatchEvent(new Event('polynational_external_update'));
          }

          // Reset Job State: payoutStatus -> 'cleared', start 30-day cooldown
          const nextClaimAt = nowMs + 2592000000; // 30 days
          currentApps[i] = {
            ...app,
            payoutStatus: 'cleared',
            lastClaimedAt: nowMs,
            nextClaimAvailableAt: nextClaimAt
          };

          // Second Email (Final Confirmation)
          sendSimulatedEmail(
            `Salary Payout Cleared - ${app.jobTitle}`,
            `Your salary of ${formattedAmt} has successfully cleared into your ${bankName} account.`
          );

          onTriggerNotification("PAYOUT CLEARED 💰", `Your salary of ${formattedAmt} has cleared into your ${bankName} account.`);
          addLog(`Lifestyle App: Salary payout of ${formattedAmt} cleared for "${app.jobTitle}".`);
        }
      }

      if (changed) {
        setApplications(currentApps);
        await setHeavyItem('jobApplications', currentApps);
        await setHeavyItem('lifestyle_job_applications', currentApps);
      }
    };

    processPayouts();
  }, [applications, systemTime]);

  // Resignation Handler
  const handleConfirmResign = async () => {
    const activeApp = applications.find(a => a.userId === 'user_me' && (a.status === 'awarded' || a.status === 'verifying'));
    if (!activeApp) {
      setShowResignModal(false);
      return;
    }

    const resignedTitle = activeApp.jobTitle;

    // 1. Remove user application
    const updatedApps = applications.filter(a => !(a.userId === 'user_me' && (a.status === 'awarded' || a.status === 'verifying')));
    setApplications(updatedApps);
    await setHeavyItem('jobApplications', updatedApps);
    await setHeavyItem('lifestyle_job_applications', updatedApps);

    // 2. Clear President role if user was president
    const isPres = activeApp.jobId === 'job_high_5' || resignedTitle.toLowerCase().includes('president');
    if (isPres) {
      const updatedJobsList = jobs.map(j => {
        if (j.isPresident || j.id === 'job_high_5' || (j.title && j.title.toLowerCase().includes('president'))) {
          return {
            ...j,
            isOccupied: false,
            occupiedBy: null as any,
            termExpiresAt: null as any
          };
        }
        return j;
      });
      setJobs(updatedJobsList);
      await setHeavyItem('globalJobs', updatedJobsList);
      await setHeavyItem('lifestyle_jobs', updatedJobsList);
      localStorage.setItem('lifestyle_jobs', JSON.stringify(updatedJobsList));
      localStorage.setItem('is_mr_president', 'false');
      localStorage.removeItem('is_mr_president');
      localStorage.removeItem('user_job_title');
    }

    setShowResignModal(false);
    onTriggerNotification("POSITION RESIGNED 💼", `Position Resigned: You have vacated your position as "${resignedTitle}".`);
    addLog(`Lifestyle App: User resigned from job "${resignedTitle}".`);
  };

  // One-Job Replacement & Auto-Termination Handler
  const handleConfirmTerminateAndApply = async () => {
    if (!replacePositionModalJob) return;
    setReplaceFeeError(null);
    setIsSubmittingReplacement(true);

    const targetJob = replacePositionModalJob;
    const currentApp = applications.find(a => a.userId === 'user_me' && (a.status === 'awarded' || a.status === 'verifying'));
    const oldTitle = currentApp?.jobTitle || 'Current Position';

    const isSpecialJob = targetJob.type === 'special' || !!targetJob.requiredSkillId;
    const dateStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const txId = 'tx_job_' + Date.now();

    // 1. Check & Deduct Application Fee for target job FIRST
    if (replacePaymentBank === 'monipay') {
      const applicationFeeNGN = isSpecialJob
        ? (targetJob.specialApplicationFeeUSD || 100000) * 1000
        : (targetJob.currency === 'NGN' ? targetJob.numericAmount : targetJob.numericAmount * 1000) * 0.5;

      const moniBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');
      if (moniBal < applicationFeeNGN) {
        setReplaceFeeError(`APPLICATION DECLINED: Insufficient funds in your MoniPay account (Required: ₦${applicationFeeNGN.toLocaleString()}).`);
        setIsSubmittingReplacement(false);
        return;
      }

      // Deduct Fee
      const updatedBal = Math.max(0, moniBal - applicationFeeNGN);
      localStorage.setItem('monipay_balance', updatedBal.toString());

      // Log MoniPay Receipt
      const txsStr = localStorage.getItem('monipay_transactions') || '[]';
      let txs: any[] = [];
      try { txs = JSON.parse(txsStr); } catch (e) {}
      txs.unshift({
        id: txId,
        type: 'outbound',
        title: isSpecialJob ? `Special Career Fee: ${targetJob.title}` : `Job Application Form Purchase: ${targetJob.title}`,
        subtitle: isSpecialJob ? `Instant Hire Special Career Fee` : `Replacement Application Fee (50% Monthly Rate)`,
        amount: applicationFeeNGN,
        timeStr: dateStr,
        date: dateStr,
        status: 'completed',
        recipient: 'Government Job Recruitment Board'
      });
      localStorage.setItem('monipay_transactions', JSON.stringify(txs));
      window.dispatchEvent(new Event('monipay_external_update'));

    } else {
      const applicationFeeUSD = isSpecialJob
        ? (targetJob.specialApplicationFeeUSD || 100000)
        : (targetJob.currency === 'USD' ? targetJob.numericAmount : targetJob.numericAmount) * 0.5;

      const walletsStr = localStorage.getItem('polynational_wallets');
      let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
      if (walletsStr) {
        try { wallets = JSON.parse(walletsStr); } catch (e) {}
      }

      if (wallets.usd < applicationFeeUSD) {
        setReplaceFeeError(`APPLICATION DECLINED: Insufficient funds in your Polynational account (Required: $${applicationFeeUSD.toLocaleString()}).`);
        setIsSubmittingReplacement(false);
        return;
      }

      // Deduct Fee
      wallets.usd = Math.max(0, wallets.usd - applicationFeeUSD);
      localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
      localStorage.setItem('polynational_usd', wallets.usd.toString());

      // Log Polynational Receipt
      const txsStr = localStorage.getItem('polynational_transactions') || '[]';
      let txs: any[] = [];
      try { txs = JSON.parse(txsStr); } catch (e) {}
      txs.unshift({
        id: txId,
        type: 'Debit',
        source: isSpecialJob ? 'Special Career Instant Hire' : 'Job Application Form Purchase',
        amount: applicationFeeUSD,
        currency: 'USD',
        timestamp: dateStr,
        title: isSpecialJob ? `Special Career Fee: ${targetJob.title}` : `Job Application Form Purchase: ${targetJob.title}`,
        status: 'Completed',
        recipient: 'Government Job Recruitment Board'
      });
      localStorage.setItem('polynational_transactions', JSON.stringify(txs));
      window.dispatchEvent(new Event('polynational_external_update'));
    }

    // 2. Instantly terminate old job record
    let updatedAppsList = applications.filter(a => !(a.userId === 'user_me' && (a.status === 'awarded' || a.status === 'verifying')));

    // If old job was President, reset President job state
    if (currentApp && (currentApp.jobId === 'job_high_5' || currentApp.jobTitle.toLowerCase().includes('president'))) {
      const updatedJobsList = jobs.map(j => {
        if (j.isPresident || j.id === 'job_high_5' || (j.title && j.title.toLowerCase().includes('president'))) {
          return {
            ...j,
            isOccupied: false,
            occupiedBy: null as any,
            termExpiresAt: null as any
          };
        }
        return j;
      });
      setJobs(updatedJobsList);
      await setHeavyItem('globalJobs', updatedJobsList);
      await setHeavyItem('lifestyle_jobs', updatedJobsList);
      localStorage.setItem('lifestyle_jobs', JSON.stringify(updatedJobsList));
      localStorage.setItem('is_mr_president', 'false');
      localStorage.removeItem('is_mr_president');
      localStorage.removeItem('user_job_title');
    }

    // 3. Register the new job application
    const nowMs = systemTime.getTime();

    const newApp: JobApplication = {
      id: 'app_' + targetJob.id + '_' + Date.now(),
      jobId: targetJob.id,
      userId: 'user_me',
      appliedAtTimestamp: nowMs,
      verifiesAtTimestamp: isSpecialJob ? nowMs : nowMs + 86400000,
      status: isSpecialJob ? 'awarded' : 'verifying',
      jobTitle: targetJob.title,
      monthlySalary: targetJob.numericAmount,
      currency: targetJob.currency,
      paymentBank: replacePaymentBank,
      nextClaimAvailableAt: isSpecialJob ? nowMs : undefined
    };

    updatedAppsList.unshift(newApp);

    setApplications(updatedAppsList);
    await setHeavyItem('jobApplications', updatedAppsList);
    await setHeavyItem('lifestyle_job_applications', updatedAppsList);

    if (isSpecialJob) {
      localStorage.setItem('user_job_title', targetJob.title);
    }

    setIsSubmittingReplacement(false);
    setReplacePositionModalJob(null);

    if (isSpecialJob) {
      onTriggerNotification(
        "INSTANT HIRE CONGRATULATIONS! 🌟",
        `Previous job "${oldTitle}" terminated. You are now instantly hired as "${targetJob.title}"!`
      );
      addLog(`Special Careers: Terminated position "${oldTitle}" and instant hired for "${targetJob.title}".`);
    } else {
      onTriggerNotification(
        "PREVIOUS JOB TERMINATED & NEW APPLICATION SUBMITTED! 🔄",
        `Previous job "${oldTitle}" terminated. Application submitted for "${targetJob.title}".`
      );
      addLog(`Lifestyle App: Terminated position "${oldTitle}" and applied for "${targetJob.title}".`);
    }
  };

  // ==========================================
  // UTILITY - CANVAS IMAGE COMPRESSION
  // ==========================================
  const compressImageFile = (file: File, maxWidth = 800, maxHeight = 800, quality = 0.6): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(event.target?.result as string);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedBase64);
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  // ==========================================
  // HANDLERS - MULTI-IMAGE BASE64 FILE READER (STRICT PROMISE.ALL() & CANVAS COMPRESSION)
  // ==========================================
  const handlePropImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setPropImageUploading(true);
    setPropAdminMessage(null);

    // Enforce maximum 5 images rule
    const selectedFiles = Array.from(e.target.files as FileList).slice(0, 5);

    try {
      // STRICT ASYNC RULE: Promise.all() over files with Canvas image compression (max 800px, 0.6 quality)
      const base64Results = await Promise.all(
        selectedFiles.map((file: File) => compressImageFile(file, 800, 800, 0.6))
      );

      setPropImagesBase64(base64Results);
      setPropAdminMessage(`Successfully compressed and converted ${base64Results.length} image(s)!`);
    } catch (err: any) {
      console.error("Base64 conversion / compression error:", err);
      setPropAdminMessage("Error compressing images. Please try another image file.");
    } finally {
      setPropImageUploading(false);
    }
  };

  // Form submit -> Check selected injection tier
  const handleStartPropertyPublish = (e: React.FormEvent) => {
    e.preventDefault();
    setPropAdminMessage(null);

    try {
      if (!propTitle.trim() || !propNumericPrice.trim() || !propLocation.trim()) {
        setPropAdminMessage("Error: Please fill out property title, price/rent, and location.");
        return;
      }

      const numVal = parseFloat(propNumericPrice.replace(/[^0-9.]/g, '')) || 100000;
      const finalImages = propImagesBase64.length > 0 ? propImagesBase64 : [SAMPLE_IMG_1];

      let formattedPriceStr = '';
      const sym = propCurrency === 'NGN' ? '₦' : propCurrency === 'EUR' ? '€' : propCurrency === 'GBP' ? '£' : '$';

      if (propType === 'apartment') {
        formattedPriceStr = `${sym}${numVal.toLocaleString()}/${propBillingCycle === 'Yearly' ? 'yr' : 'mo'} Rent`;
      } else {
        formattedPriceStr = `${sym}${numVal.toLocaleString()} Buy`;
      }

      if (selectedInjectionType === 'standard') {
        // STANDARD INJECTION: Do NOT ask for real bank details. Auto-generate fake system sink details.
        const randomAcctNum = '99' + Math.floor(10000000 + Math.random() * 90000000).toString();
        const fakeBank = propCurrency === 'NGN' ? 'MoniPay System Vault' : 'Polynational System Escrow';
        const fakeName = 'System Sink Escrow';

        setPendingInjectionProp({
          title: propTitle.trim(),
          propertyType: propType,
          priceStr: formattedPriceStr,
          numericPrice: numVal,
          currency: propCurrency,
          billingCycle: propType === 'apartment' ? propBillingCycle : undefined,
          location: propLocation.trim(),
          bedrooms: parseInt(propBeds) || 3,
          bathrooms: parseFloat(propBaths) || 3,
          description: propDesc.trim() || 'Exquisite modern luxury property built to international standards.',
          images: finalImages,
          sellerBankName: fakeBank,
          sellerAccountNumber: randomAcctNum,
          sellerAccountName: fakeName
        });

        setInjectionError(null);
      } else {
        // PREMIUM TENANT INJECTION: Trigger mandatory modal for real banking details input
        if (propCurrency === 'NGN' && sellerBankName.toLowerCase().includes('polynational')) {
          setSellerBankName('MoniPay Bank');
          setSellerAccountName('MoniPay Landlord Escrow');
        } else if (propCurrency === 'USD' && sellerBankName.toLowerCase().includes('monipay')) {
          setSellerBankName('Polynational Bank');
          setSellerAccountName('Polynational Landlord Escrow');
        }

        setSellerBankError(null);
        setIsSellerBankModalOpen(true);
      }
    } catch (err: any) {
      console.error("Error in handleStartPropertyPublish:", err);
      setPropAdminMessage("Error initiating property injection: " + (err.message || "Unknown error"));
    }
  };

  // Seller Banking Modal confirm -> Save banking details and proceed to Injection Gateway
  const handleConfirmSellerBankSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      if (!sellerBankName.trim() || !sellerAccountNumber.trim() || !sellerAccountName.trim()) {
        setSellerBankError("All banking fields (Bank Name, Account Number, Account Name) are mandatory.");
        return;
      }

      // STRICT CURRENCY & BANKING COMPATIBILITY VALIDATION
      const bankLower = sellerBankName.trim().toLowerCase();
      const nameLower = sellerAccountName.trim().toLowerCase();

      if (propCurrency === 'USD') {
        if (bankLower.includes('monipay') || bankLower.includes('naira') || bankLower.includes('ngn') || nameLower.includes('monipay')) {
          setSellerBankError("Incompatible Banking Details: Property is listed in USD ($). You cannot bind a MoniPay (NGN) account for USD listings. Please provide a Polynational Bank or USD-compatible account.");
          return;
        }
      } else if (propCurrency === 'NGN') {
        if (bankLower.includes('polynational') || bankLower.includes('usd') || bankLower.includes('dollar') || nameLower.includes('polynational')) {
          setSellerBankError("Incompatible Banking Details: Property is listed in NGN (₦). You cannot bind a Polynational (USD) account for Naira listings. Please provide a MoniPay Bank or NGN-compatible account.");
          return;
        }
      }

      setSellerBankError(null);
      setIsSellerBankModalOpen(false);

      const numVal = parseFloat(propNumericPrice.replace(/[^0-9.]/g, '')) || 100000;
      const finalImages = propImagesBase64.length > 0 ? propImagesBase64 : [SAMPLE_IMG_1];

      let formattedPriceStr = '';
      const sym = propCurrency === 'NGN' ? '₦' : propCurrency === 'EUR' ? '€' : propCurrency === 'GBP' ? '£' : '$';

      if (propType === 'apartment') {
        formattedPriceStr = `${sym}${numVal.toLocaleString()}/${propBillingCycle === 'Yearly' ? 'yr' : 'mo'} Rent`;
      } else {
        formattedPriceStr = `${sym}${numVal.toLocaleString()} Buy`;
      }

      // Intercept and open Injection Gateway Modal with real seller banking details
      setPendingInjectionProp({
        title: propTitle.trim(),
        propertyType: propType,
        priceStr: formattedPriceStr,
        numericPrice: numVal,
        currency: propCurrency,
        billingCycle: propType === 'apartment' ? propBillingCycle : undefined,
        location: propLocation.trim(),
        bedrooms: parseInt(propBeds) || 3,
        bathrooms: parseFloat(propBaths) || 3,
        description: propDesc.trim() || 'Exquisite modern luxury property built to international standards.',
        images: finalImages,
        sellerBankName: sellerBankName.trim(),
        sellerAccountNumber: sellerAccountNumber.trim(),
        sellerAccountName: sellerAccountName.trim()
      });

      setInjectionError(null);
    } catch (err: any) {
      console.error("Error in handleConfirmSellerBankSubmit:", err);
      setSellerBankError("Failed to save bank details: " + (err.message || "Unknown error"));
    }
  };

  // Execute Injection Payment Gateway State Logic
  const handleConfirmInjectionPayment = () => {
    if (!pendingInjectionProp) return;

    try {
      setInjectionError(null);
      const isStandard = selectedInjectionType === 'standard';
      const isPresidentialFree = isUserPresident && !isStandard;
      
      // Fee Calculations
      // Standard Injection: $1,000 or ₦1,000,000
      // Premium Tenant Injection: $50,000 or ₦60,000,000 (Waived $0 for Mr. President)
      const feeInUSD = isPresidentialFree ? 0 : (isStandard ? 1000 : 50000);
      const feeInNGN = isPresidentialFree ? 0 : (isStandard ? 1000000 : 60000000);

      // Check available balance in selected bank
      if (selectedInjectionBank === 'monipay') {
        const moniBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');
        if (moniBal < feeInNGN) {
          setInjectionError(`Transaction Declined: Insufficient Funds. Required fee is ₦${feeInNGN.toLocaleString()}, but your MoniPay balance is ₦${moniBal.toLocaleString()}.`);
          return;
        }
      } else {
        const walletsStr = localStorage.getItem('polynational_wallets');
        let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
        if (walletsStr) {
          try { wallets = JSON.parse(walletsStr); } catch (e) {}
        }

        if (wallets.usd < feeInUSD) {
          setInjectionError(`Transaction Declined: Insufficient Funds. Required fee is $${feeInUSD.toLocaleString()}, but your Polynational USD balance is $${wallets.usd.toLocaleString()}.`);
          return;
        }
      }

      // Trigger 3-second processing spinner
      setInjectionProcessing(true);

      setTimeout(async () => {
        try {
          const dateStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const txId = 'inj_' + Date.now();
          const p = pendingInjectionProp;

          // 1. Create property object first
          const newPropertyObj: ApartmentListing = {
            id: 'prop_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            title: p.title,
            propertyType: p.propertyType,
            price: p.priceStr,
            currency: p.currency,
            numericPrice: p.numericPrice,
            billingCycle: p.billingCycle,
            location: p.location,
            bedrooms: p.bedrooms,
            bathrooms: p.bathrooms,
            description: p.description,
            images: p.images,
            injectionType: selectedInjectionType,
            hasTenant: !isStandard,
            tenantIncomeRate: !isStandard ? (p.currency === 'NGN' ? '₦1,500,000/mo auto-rent' : '$3,500/mo auto-rent') : undefined,
            ownerId: 'user_me',
            sellerBankName: p.sellerBankName,
            sellerAccountNumber: p.sellerAccountNumber,
            sellerAccountName: p.sellerAccountName,
            createdAt: systemTime.toISOString().split('T')[0]
          };

          // 2. Prepare cloned globalProperties array from IndexedDB
          let existingGlobalProps: ApartmentListing[] = [];
          try {
            const dbProps = await getHeavyItem<ApartmentListing[]>('globalProperties') || 
                            await getHeavyItem<ApartmentListing[]>('lifestyle_apartments');
            if (dbProps && Array.isArray(dbProps)) {
              existingGlobalProps = dbProps;
            } else {
              existingGlobalProps = properties;
            }
          } catch (e) {
            console.error("Error reading globalProperties from IndexedDB:", e);
            existingGlobalProps = properties;
          }

          const updatedGlobalProps = [newPropertyObj, ...existingGlobalProps];

          // 3. TRY TO SAVE THE NEW PROPERTY ARRAY TO INDEXEDDB FIRST
          // If storage is full or fails, this throws an error immediately, jumping to catch block BEFORE money is deducted
          await setHeavyItem('globalProperties', updatedGlobalProps);
          await setHeavyItem('lifestyle_apartments', updatedGlobalProps);

          // 4. IF (AND ONLY IF) STEP 3 SUCCEEDS, EXECUTE BANK BALANCE DEDUCTION AND RECEIPT SAVE
          if (selectedInjectionBank === 'monipay') {
            const moniBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');
            const updatedBal = Math.max(0, moniBal - feeInNGN);
            localStorage.setItem('monipay_balance', updatedBal.toString());

            // Push receipt to MoniPay transactions ledger
            const txsStr = localStorage.getItem('monipay_transactions') || '[]';
            let txs: any[] = [];
            try { txs = JSON.parse(txsStr); } catch (e) {}
            txs.unshift({
              id: txId,
              type: 'outbound',
              title: `Lifestyle App: Property Injection Fee (${isStandard ? 'Standard' : 'Premium'})`,
              subtitle: p.title,
              amount: feeInNGN,
              timeStr: dateStr,
              date: dateStr,
              status: 'completed',
              recipient: 'Lifestyle Market Gateway'
            });
            localStorage.setItem('monipay_transactions', JSON.stringify(txs));
            window.dispatchEvent(new Event('monipay_external_update'));

          } else {
            const walletsStr = localStorage.getItem('polynational_wallets');
            let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
            if (walletsStr) {
              try { wallets = JSON.parse(walletsStr); } catch (e) {}
            }

            wallets.usd = Math.max(0, wallets.usd - feeInUSD);
            localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
            localStorage.setItem('polynational_usd', wallets.usd.toString());

            // Push receipt to Polynational transactions ledger
            const txsStr = localStorage.getItem('polynational_transactions') || '[]';
            let txs: any[] = [];
            try { txs = JSON.parse(txsStr); } catch (e) {}
            txs.unshift({
              id: txId,
              type: 'Debit',
              source: `Lifestyle App: Property Injection Fee (${isStandard ? 'Standard' : 'Premium'})`,
              amount: feeInUSD,
              currency: 'USD',
              timestamp: dateStr,
              title: `Property Injection Fee: ${p.title}`,
              status: 'Completed',
              recipient: 'Lifestyle Market Gateway'
            });
            localStorage.setItem('polynational_transactions', JSON.stringify(txs));
            window.dispatchEvent(new Event('polynational_external_update'));
          }

          setProperties(prev => [newPropertyObj, ...prev]);

          // Reset Form State
          setPropTitle('');
          setPropNumericPrice('');
          setPropLocation('');
          setPropDesc('');
          setPropImagesBase64([]);
          setIsAdminPropOpen(false);
          setInjectionProcessing(false);
          setPendingInjectionProp(null);

          // Trigger 5-second iOS notification
          onTriggerNotification("Property Injected!", `Property successfully injected to market (${isStandard ? 'Standard' : 'Premium'} tier).`);
          addLog(`Lifestyle App: Injected new property "${newPropertyObj.title}" to market using ${selectedInjectionType} tier.`);
        } catch (execErr: any) {
          console.error("Error executing property injection:", execErr);
          setInjectionProcessing(false);
          setInjectionError("Injection Failed: Phone storage is full. Please delete some items from your Storage app or remove old properties.");
        }
      }, 3000);
    } catch (err: any) {
      console.error("Error in handleConfirmInjectionPayment:", err);
      setInjectionError("Injection authorization failed: " + (err.message || "Unknown error"));
      setInjectionProcessing(false);
    }
  };

  // Buyer P2P Verification Logic ("I Have Paid / Verify")
  const handleVerifyPayment = () => {
    if (!activeCheckoutProperty) return;

    const prop = activeCheckoutProperty;
    
    // Resolve required seller payment recipient details
    const reqBank = prop.sellerBankName || (prop.currency === 'NGN' ? 'MoniPay Bank' : 'Polynational Bank');
    const reqAcct = prop.sellerAccountNumber || '0987654321';
    const reqName = prop.sellerAccountName || 'Skyline Realty Escrow';
    const reqAmount = prop.numericPrice;

    // System Fee Filter: ignore injection fees or system gate transactions
    const isSystemFee = (t: any) => {
      if (!t) return false;
      const rec = String(t.recipient || t.recipientName || t.receiverName || '').toLowerCase();
      const title = String(t.title || t.source || t.subtitle || '').toLowerCase();
      return rec.includes('lifestyle market gateway') || rec.includes('system fee') || 
             title.includes('lifestyle market gateway') || title.includes('property injection fee') || 
             title.includes('system fee') || title.includes('injection fee');
    };

    let candidates: { tx: any; source: 'monipay' | 'polynational'; time: number }[] = [];

    // Target the Correct Ledger based on currency
    if (prop.currency === 'NGN') {
      // Search ONLY MoniPay ledger for NGN
      const moniStr = localStorage.getItem('monipay_transactions');
      let moniTxs: any[] = [];
      try { if (moniStr) moniTxs = JSON.parse(moniStr); } catch (e) {}
      
      const validMoni = moniTxs.filter(t => t.type === 'outbound' && !isSystemFee(t));
      if (validMoni.length > 0) {
        const latestMoni = validMoni[0];
        candidates.push({ 
          tx: latestMoni, 
          source: 'monipay', 
          time: new Date(latestMoni.date || latestMoni.timeStr || Date.now()).getTime() || Date.now() 
        });
      }
    } else {
      // Search ONLY Polynational ledger for USD (and other global currencies)
      const pnStr = localStorage.getItem('polynational_transactions');
      let pnTxs: any[] = [];
      try { if (pnStr) pnTxs = JSON.parse(pnStr); } catch (e) {}

      const validPN = pnTxs.filter(t => (t.type === 'Debit' || t.type === 'wire' || t.type === 'Transfer' || t.type === 'Outbound') && !isSystemFee(t));
      if (validPN.length > 0) {
        const latestPN = validPN[0];
        candidates.push({ 
          tx: latestPN, 
          source: 'polynational', 
          time: new Date(latestPN.timestamp || Date.now()).getTime() || Date.now() 
        });
      }

      const lastPNWireStr = localStorage.getItem('polynational_last_transfer');
      let lastPNWire: any = null;
      try { if (lastPNWireStr) lastPNWire = JSON.parse(lastPNWireStr); } catch (e) {}
      if (lastPNWire && !isSystemFee(lastPNWire)) {
        candidates.push({ 
          tx: lastPNWire, 
          source: 'polynational', 
          time: new Date(lastPNWire.timestamp || Date.now()).getTime() || Date.now() 
        });
      }
    }

    if (candidates.length === 0) {
      const bankName = prop.currency === 'NGN' ? 'MoniPay' : 'Polynational';
      setVerificationError({
        title: "Verification Failed",
        message: `No recent outbound P2P payment transaction found in ${bankName} ledger. Execute the transfer in ${bankName}, then return to verify.`,
        requiredAccount: reqAcct,
        requiredName: reqName,
        requiredAmount: prop.price,
        actualFound: `No P2P debit transaction found in ${bankName} ledger`
      });
      return;
    }

    candidates.sort((a, b) => b.time - a.time);
    const topTx = candidates[0].tx;

    const txAcctNo = String(topTx.accountNo || topTx.accountNumber || topTx.iban || topTx.subtitle || '').trim();
    const txName = String(topTx.receiverName || topTx.recipientName || topTx.recipient || topTx.title || '').trim();
    const txAmt = Number(topTx.amount || 0);

    const cleanTxAcct = txAcctNo.replace(/[^0-9a-zA-Z]/g, '').toLowerCase();
    const cleanReqAcct = reqAcct.replace(/[^0-9a-zA-Z]/g, '').toLowerCase();

    const cleanTxName = txName.toLowerCase();
    const cleanReqName = reqName.toLowerCase();

    const isAcctMatch = cleanTxAcct.includes(cleanReqAcct) || cleanReqAcct.includes(cleanTxAcct) || cleanTxAcct === cleanReqAcct;
    const isNameMatch = cleanTxName.includes(cleanReqName) || cleanReqName.includes(cleanTxName) || cleanTxName === cleanReqName;
    const isAmtMatch = Math.abs(txAmt - reqAmount) < 0.01;

    if (!isAcctMatch || !isNameMatch || !isAmtMatch) {
      setVerificationError({
        title: "Verification Failed",
        message: "Your latest transaction details do not match the required payment information. Please check recipient account, recipient name, and exact amount.",
        requiredAccount: reqAcct,
        requiredName: reqName,
        requiredAmount: `${prop.price} (Numeric: ${reqAmount})`,
        actualFound: `${txName} (${txAcctNo}) - Amount: ${txAmt}`
      });
      return;
    }

    // PERFECT MATCH -> ASSET TRANSFER & PAYOUT
    const isRented = prop.propertyType === 'apartment';
    const nextPaymentDateIso = isRented 
      ? new Date(systemTime.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : undefined;

    // 1. Push to Storage App inventory (Real Estate folder)
    const storageItem = {
      id: 'prop_asset_' + Date.now(),
      name: prop.title,
      category: 'Real Estate',
      folder: 'Real Estate',
      propertyType: prop.propertyType || 'apartment',
      isRented,
      nextPaymentDate: nextPaymentDateIso,
      price: prop.numericPrice,
      usdPrice: prop.currency === 'USD' ? prop.numericPrice : undefined,
      paidPriceText: prop.price,
      purchasePrice: prop.numericPrice,
      purchaseCurrency: prop.currency,
      quantity: 1,
      image: prop.images[0] || SAMPLE_IMG_1,
      purchaseDate: systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      location: prop.location,
      bedrooms: prop.bedrooms,
      bathrooms: prop.bathrooms,
      description: prop.description
    };

    const existingInvStr = localStorage.getItem('storage_inventory') || '[]';
    let existingInv: any[] = [];
    try { existingInv = JSON.parse(existingInvStr); } catch (e) {}
    existingInv.unshift(storageItem);
    try {
      localStorage.setItem('storage_inventory', JSON.stringify(existingInv));
    } catch {
      // ignore quota error
    }
    void setHeavyItem('storage_inventory', existingInv).catch(() => {});
    window.dispatchEvent(new Event('storage_inventory_updated'));

    // 2. Mark property off-market on Lifestyle Feed
    setProperties(prev => prev.map(p => {
      if (p.id === prop.id) {
        return {
          ...p,
          isPurchased: !isRented,
          isRented: isRented,
          boughtBy: 'Current User'
        };
      }
      return p;
    }));

    // 3. Silent Seller Payout
    // Standard Injection -> System sink (fake account details), funds do NOT go to seller's personal wallet.
    // Premium Tenant Injection -> Route & deposit payout directly to seller's MoniPay (NGN) or Polynational (USD) wallet.
    const isSystemSink = prop.injectionType === 'standard' || (prop.sellerAccountName && prop.sellerAccountName.toLowerCase().includes('system'));

    if (!isSystemSink && prop.sellerBankName && prop.sellerAccountNumber) {
      const isMoni = prop.sellerBankName.toLowerCase().includes('monipay') || prop.currency === 'NGN';
      const dateStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const payoutTxId = 'payout_prop_' + Date.now();

      if (isMoni) {
        const moniBal = parseFloat(localStorage.getItem('monipay_balance') || '250000');
        const updatedBal = moniBal + prop.numericPrice;
        localStorage.setItem('monipay_balance', updatedBal.toString());

        const moniTxsStr = localStorage.getItem('monipay_transactions') || '[]';
        let moniTxsList: any[] = [];
        try { moniTxsList = JSON.parse(moniTxsStr); } catch (e) {}
        moniTxsList.unshift({
          id: payoutTxId,
          type: 'inbound',
          title: `Property Sale Payout: ${prop.title}`,
          subtitle: `Acct: ${prop.sellerAccountNumber}`,
          amount: prop.numericPrice,
          timeStr: dateStr,
          date: dateStr,
          status: 'completed',
          recipient: prop.sellerAccountName
        });
        localStorage.setItem('monipay_transactions', JSON.stringify(moniTxsList));
        window.dispatchEvent(new Event('monipay_external_update'));
      } else {
        const walletsStr = localStorage.getItem('polynational_wallets');
        let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
        if (walletsStr) {
          try { wallets = JSON.parse(walletsStr); } catch (e) {}
        }
        const currKey = (prop.currency || 'USD').toLowerCase() as 'usd' | 'eur' | 'gbp' | 'ngn';
        wallets[currKey] = (wallets[currKey] || 0) + prop.numericPrice;
        localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
        if (currKey === 'usd') {
          localStorage.setItem('polynational_usd', wallets.usd.toString());
        }

        const pnTxsStr = localStorage.getItem('polynational_transactions') || '[]';
        let pnTxsList: any[] = [];
        try { pnTxsList = JSON.parse(pnTxsStr); } catch (e) {}
        pnTxsList.unshift({
          id: payoutTxId,
          type: 'Credit',
          source: `Property Sale Payout: ${prop.title}`,
          amount: prop.numericPrice,
          currency: prop.currency || 'USD',
          timestamp: dateStr,
          title: `Property Payout: ${prop.title}`,
          status: 'Completed',
          recipient: prop.sellerAccountName
        });
        localStorage.setItem('polynational_transactions', JSON.stringify(pnTxsList));
        window.dispatchEvent(new Event('polynational_external_update'));
      }
      addLog(`Lifestyle P2P: Silently credited seller ${prop.sellerAccountName} (${prop.sellerBankName}) with ${prop.price} for property ${prop.title}.`);
    }

    // 4. Cleanup & Notification
    localStorage.removeItem('lifestyle_pending_checkout');
    setActiveCheckoutProperty(null);
    if (selectedProperty) setSelectedProperty(null);

    onTriggerNotification(
      isRented ? "Property Rented!" : "Property Purchased!",
      `Verified payment! Asset "${prop.title}" transferred to Storage App in Real Estate folder.`
    );
    addLog(`Lifestyle App: Verified payment for "${prop.title}". Transferred to Storage App.`);

    setVerificationSuccess({
      title: prop.title,
      isRented,
      folder: 'Real Estate',
      amountStr: prop.price
    });
  };

  // Filtered lists
  const filteredJobs = jobs.filter(job => {
    if (jobFilter !== 'all' && job.type !== jobFilter) return false;
    if (jobSearch.trim()) {
      const q = jobSearch.toLowerCase();
      return (job.title || '').toLowerCase().includes(q) || (job.description || '').toLowerCase().includes(q) || (job.paymentRate || '').toLowerCase().includes(q);
    }
    return true;
  });

  const filteredProperties = properties.filter(prop => {
    if (propertyFilter !== 'all' && prop.propertyType !== propertyFilter) return false;
    if (propSearch.trim()) {
      const q = propSearch.toLowerCase();
      return (prop.title || '').toLowerCase().includes(q) || (prop.location || '').toLowerCase().includes(q) || (prop.description || '').toLowerCase().includes(q) || (prop.price || '').toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 font-sans select-none relative overflow-hidden" id="lifestyle_app_container">
      
      {/* APP HEADER & BRANDING */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-3 pb-3 pt-12 flex justify-between items-center shrink-0 backdrop-blur-md z-10" id="lifestyle_header">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
            <Sparkles className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-xs font-black tracking-wider uppercase bg-gradient-to-r from-amber-400 via-rose-300 to-indigo-300 bg-clip-text text-transparent">
              Lifestyle Hub
            </h1>
            <p className="text-[8px] text-slate-400 font-medium">Jobs Board & Real Estate Market</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isUserPresident && (
            <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-600 text-slate-950 border border-amber-300 shadow-md flex items-center gap-1 uppercase tracking-wider animate-pulse">
              👑 MR. PRESIDENT
            </span>
          )}
          <span className="text-[8px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            IndexedDB Active
          </span>
        </div>
      </div>

      {/* TOP NAVIGATION TABS */}
      <div className="bg-slate-900 border-b border-slate-800 px-3 py-1.5 flex gap-2 shrink-0" id="lifestyle_top_tabs">
        <button
          id="lifestyle_tab_jobs"
          onClick={() => setActiveTab('jobs')}
          className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'jobs' 
              ? 'bg-gradient-to-r from-amber-500 to-rose-600 text-white shadow-md' 
              : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" /> Jobs Board ({jobs.length})
        </button>

        <button
          id="lifestyle_tab_realestate"
          onClick={() => setActiveTab('realestate')}
          className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'realestate' 
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md' 
              : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Building className="w-3.5 h-3.5" /> Real Estate ({properties.length})
        </button>
      </div>

      {/* MAIN VIEW CONTENT AREA */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3" id="lifestyle_content_area">

        {/* ==================================================== */}
        {/* TAB 1: JOBS MARKETPLACE */}
        {/* ==================================================== */}
        {activeTab === 'jobs' && (
          <div className="space-y-3" id="jobs_view_section">
            
            {/* DUAL-CURRENCY SECTION TOGGLE BAR (USD vs NGN) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-1.5 flex gap-1.5 shadow-sm" id="jobs_currency_toggle_bar">
              <button
                type="button"
                id="jobs_currency_toggle_usd"
                onClick={() => setJobCurrencyTab('USD')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  jobCurrencyTab === 'USD'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md ring-2 ring-amber-400/50'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                <span className="text-sm">💵</span>
                <span>Dollar ($) Jobs</span>
                <span className="text-[9px] font-mono font-bold bg-amber-950/60 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30 ml-auto">
                  Polynational
                </span>
              </button>

              <button
                type="button"
                id="jobs_currency_toggle_ngn"
                onClick={() => setJobCurrencyTab('NGN')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  jobCurrencyTab === 'NGN'
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 shadow-md ring-2 ring-emerald-400/50'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                <span className="text-sm">🇳🇬</span>
                <span>Naira (₦) Jobs</span>
                <span className="text-[9px] font-mono font-bold bg-emerald-950/60 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/30 ml-auto">
                  MoniPay
                </span>
              </button>
            </div>

            {/* PRIVATE "MY JOB" DEDICATED SECTION (EXCLUSIVE FOR LOGGED-IN USER) */}
            {(() => {
              const myAwardedApp = applications.find(a => a.userId === 'user_me' && a.status === 'awarded');
              const myVerifyingApp = !myAwardedApp ? applications.find(a => a.userId === 'user_me' && a.status === 'verifying') : null;
              const activeApp = myAwardedApp || myVerifyingApp;
              const activeJob = activeApp ? jobs.find(j => j.id === activeApp.jobId || j.title === activeApp.jobTitle) : null;
              const isSpecialCareer = activeJob ? (activeJob.type === 'special' || activeJob.id.startsWith('job_special_') || !!activeJob.specialApplicationFeeUSD) : false;

              if (activeApp) {
                const isNGN = activeApp.currency === 'NGN' || jobCurrencyTab === 'NGN';
                const displaySalary = isNGN 
                  ? `₦${(activeApp.monthlySalary * (activeApp.currency === 'NGN' ? 1 : 1000)).toLocaleString()}/month`
                  : `$${activeApp.monthlySalary.toLocaleString()}/month`;

                const nextClaimAt = activeApp.nextClaimAvailableAt || 0;
                const isClaimOnCooldown = activeApp.status === 'awarded' && systemTime.getTime() < nextClaimAt;

                return (
                  <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/80 border border-indigo-500/30 rounded-2xl p-4 space-y-3 shadow-lg text-left" id="my_job_private_section">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/40 flex items-center justify-center">
                          <Briefcase className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                              {activeApp.status === 'awarded' ? 'Active Position' : 'Under Verification'}
                            </span>
                            <span className="text-[8px] font-bold text-slate-400">Private to You</span>
                          </div>
                          <h3 className="text-sm font-black text-slate-100 mt-0.5">{activeApp.jobTitle}</h3>
                        </div>
                      </div>

                      <span className="text-xs font-mono font-black text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-xl border border-amber-500/20">
                        {displaySalary}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                      <div className="text-[9.5px] text-slate-400 space-y-0.5">
                        <p className="font-semibold text-slate-300">
                          Route: <strong className="text-indigo-400 font-bold">{activeApp.paymentBank === 'monipay' || isNGN ? 'MoniPay Bank (NGN)' : 'Polynational Bank (USD)'}</strong>
                        </p>
                        {activeApp.status === 'verifying' && (
                          <p className="text-amber-400 font-mono font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3 animate-spin shrink-0" /> Verification Timer Active (24h)
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Claim Salary Button, Live Clearing Countdown, or Cooldown Timer */}
                        {activeApp.status === 'awarded' && (
                          activeApp.payoutStatus === 'processing' ? (
                            <div className="px-3.5 py-1.5 bg-amber-500/20 border border-amber-500/40 rounded-xl text-[9.5px] font-mono font-bold text-amber-300 flex items-center gap-1.5 shadow-inner">
                              <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
                              <span>Payout Clearing In: [{(() => {
                                const diffMs = Math.max(0, (activeApp.payoutClearsAt || 0) - systemTime.getTime());
                                const totalSec = Math.floor(diffMs / 1000);
                                const h = Math.floor(totalSec / 3600);
                                const m = Math.floor((totalSec % 3600) / 60);
                                const s = totalSec % 60;
                                const pad = (n: number) => n.toString().padStart(2, '0');
                                return `${pad(h)}:${pad(m)}:${pad(s)}`;
                              })()}]</span>
                            </div>
                          ) : isClaimOnCooldown ? (
                            <div className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-[9.5px] font-mono font-bold text-amber-300 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
                              <span>{isSpecialCareer ? 'Next Shift Available In:' : 'Cooldown:'} [{(() => {
                                const diffMs = Math.max(0, nextClaimAt - systemTime.getTime());
                                const totalSec = Math.floor(diffMs / 1000);
                                const days = Math.floor(totalSec / 86400);
                                const hours = Math.floor((totalSec % 86400) / 3600);
                                const mins = Math.floor((totalSec % 3600) / 60);
                                const secs = totalSec % 60;
                                const pad = (n: number) => n.toString().padStart(2, '0');
                                return `${pad(days)}:${pad(hours)}:${pad(mins)}:${pad(secs)}`;
                              })()}]</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (isSpecialCareer && activeJob) {
                                  handleOpenMinigameModal(activeJob);
                                } else if (activeJob) {
                                  handleStartClaimSalary(activeJob);
                                }
                              }}
                              className="px-3.5 py-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer shadow-md transition active:scale-95 flex items-center gap-1.5"
                            >
                              {isSpecialCareer && activeJob ? (
                                <>
                                  <Sparkles className="w-3.5 h-3.5 text-black" /> {getSpecialCareerConfig(activeJob).actionButtonText}
                                </>
                              ) : (
                                <>
                                  <DollarSign className="w-3.5 h-3.5" /> Claim Salary
                                </>
                              )}
                            </button>
                          )
                        )}

                        {/* Red Resign / Quit Job Button */}
                        <button
                          type="button"
                          onClick={() => setShowResignModal(true)}
                          className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer transition active:scale-95 flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Resign / Quit Job
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between text-left" id="my_job_empty_section">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-300">My Job Status</h4>
                      <p className="text-[10px] text-slate-400 font-medium">You currently do not hold an active position. Apply for a listing below.</p>
                    </div>
                  </div>
                </div>
              );
            })()}
            
            {/* Search & Category Filter Bar */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    placeholder="Search titles, skills, or rates..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 font-medium"
                  />
                  {jobSearch && (
                    <button onClick={() => setJobSearch('')} className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-300">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  id="admin_add_job_toggle_btn"
                  onClick={() => setIsAdminJobOpen(!isAdminJobOpen)}
                  className="px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Job
                </button>
              </div>

              {/* Job Tier Category Filter Buttons */}
              <div className="flex items-center gap-1.5 text-[10px] font-bold flex-wrap">
                <span className="text-slate-500 mr-1 flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Tier:
                </span>
                {(['all', 'low', 'mid', 'high', 'special'] as const).map(tier => {
                  const isActive = jobFilter === tier;
                  return (
                    <button
                      key={tier}
                      onClick={() => setJobFilter(tier)}
                      className={`px-2.5 py-1 rounded-lg uppercase tracking-wider transition cursor-pointer ${
                        isActive
                          ? tier === 'low' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' :
                            tier === 'mid' ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40' :
                            tier === 'high' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/40' :
                            tier === 'special' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 font-black shadow-sm' :
                            'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {tier === 'special' ? 'Special Careers ⭐' : tier}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ADMIN FORM - ADD NEW JOB WITH CURRENCY & BANK SWITCH */}
            {isAdminJobOpen && (
              <div className="bg-slate-900 border border-amber-500/30 p-3 rounded-2xl space-y-2.5 text-left animate-fadeIn" id="admin_add_job_form">
                <div className="flex justify-between items-center border-b border-slate-800 pb-1.5">
                  <h3 className="text-xs font-black text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4 text-amber-400" /> Admin: Post New Job
                  </h3>
                  <button onClick={() => setIsAdminJobOpen(false)} className="text-slate-500 hover:text-slate-300">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {jobAdminMessage && (
                  <p className={`text-[9.5px] p-2 rounded-xl font-bold ${
                    jobAdminMessage.startsWith('Error') ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400' : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                  }`}>
                    {jobAdminMessage}
                  </p>
                )}

                <form onSubmit={handleAddJobSubmit} className="space-y-2">
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Job Title</label>
                    <input
                      type="text"
                      value={newJobTitle}
                      onChange={(e) => setNewJobTitle(e.target.value)}
                      placeholder="e.g. Senior Mobile UI Architect"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* Payment Gateway Selection */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Payment Gateway</label>
                      <select
                        value={newJobBank}
                        onChange={(e) => setNewJobBank(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-amber-500"
                      >
                        <option value="polynational">Polynational Bank</option>
                        <option value="monipay">MoniPay Bank (NGN)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Currency Portfolio</label>
                      {newJobBank === 'monipay' ? (
                        <div className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-emerald-400 flex items-center gap-1">
                          <span>🇳🇬 NGN (₦) MoniPay</span>
                        </div>
                      ) : (
                        <select
                          value={newJobCurrency}
                          onChange={(e) => setNewJobCurrency(e.target.value as any)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-amber-500"
                        >
                          <option value="USD">USD ($) Portfolio</option>
                          <option value="EUR">EUR (€) Portfolio</option>
                          <option value="GBP">GBP (£) Portfolio</option>
                        </select>
                      )}
                    </div>
                  </div>

                  {/* Amount Input with Symbol Prefill */}
                  <div>
                    <label className="text-[8px] font-bold text-amber-400 uppercase tracking-widest block mb-0.5">
                      Monthly Salary Amount ({newJobCurrency === 'NGN' ? '₦ Naira' : newJobCurrency === 'EUR' ? '€ Euro' : newJobCurrency === 'GBP' ? '£ Pound' : '$ Dollar'})
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-xs font-mono font-black text-amber-400">
                        {newJobCurrency === 'NGN' ? '₦' : newJobCurrency === 'EUR' ? '€' : newJobCurrency === 'GBP' ? '£' : '$'}
                      </span>
                      <input
                        type="number"
                        value={newJobAmountInput}
                        onChange={(e) => setNewJobAmountInput(e.target.value)}
                        placeholder="5000"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-7 pr-3 py-2 text-xs font-mono font-bold text-slate-200 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Job Tier</label>
                      <select
                        value={newJobType}
                        onChange={(e) => setNewJobType(e.target.value as any)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-amber-500"
                      >
                        <option value="low">Low Job</option>
                        <option value="mid">Mid Job</option>
                        <option value="high">High Job</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Default Bank Route</label>
                      <span className="text-[10px] font-bold text-slate-300 bg-slate-950 p-2 rounded-xl block border border-slate-800">
                        {newJobBank === 'monipay' ? 'MoniPay (NGN)' : `Polynational (${newJobCurrency})`}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Job Description</label>
                    <textarea
                      rows={2}
                      value={newJobDesc}
                      onChange={(e) => setNewJobDesc(e.target.value)}
                      placeholder="Describe responsibilities, deliverables, and requirements..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Save Job to Board
                  </button>
                </form>
              </div>
            )}

            {/* JOB LISTINGS DISPLAY GRID */}
            <div className="space-y-2.5" id="jobs_list_grid">
              {filteredJobs.length === 0 ? (
                <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl text-center space-y-2">
                  <Briefcase className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-400 font-bold">No jobs matched your filter query.</p>
                  <p className="text-[9px] text-slate-500">Use Admin mode above to add custom jobs to localStorage.</p>
                </div>
              ) : (
                filteredJobs.map(job => {
                  const isNGN = jobCurrencyTab === 'NGN';
                  const connectedBank = connectedBanks[job.id] || (isNGN ? 'monipay' : 'polynational');

                  const isSpecialCareer = job.type === 'special' || !!job.requiredSkillId;
                  const isSkillMastered = true;

                  const tierColor = 
                    job.type === 'special' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold' :
                    job.type === 'high' ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' :
                    job.type === 'mid' ? 'bg-sky-500/10 text-sky-400 border-sky-500/30' :
                    'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';

                  const userApp = applications.find(a => (a.jobId === job.id || a.jobTitle === job.title) && a.userId === 'user_me');
                  const isPresidentRole = job.isPresident || job.id === 'job_high_5' || job.title.toLowerCase().includes('president');
                  const isOccupiedByOther = isPresidentRole && job.isOccupied && job.occupiedBy !== 'user_me' && systemTime.getTime() < (job.termExpiresAt || 0);

                  const activePresCandidates = applications.filter(a => 
                    (a.jobId === job.id || a.jobTitle.toLowerCase().includes('president')) && 
                    a.status === 'verifying' &&
                    !a.userId.startsWith('candidate_')
                  );
                  const activeCandidatesCount = activePresCandidates.length;
                  const isElectionActive = isPresidentRole && !job.isOccupied && activeCandidatesCount > 0;

                  // Currency-Aware Salary & Application Fee Calculation
                  const monthlySalaryAmount = isNGN
                    ? (job.currency === 'NGN' ? job.numericAmount : job.numericAmount * 1000)
                    : (job.currency === 'NGN' ? job.numericAmount / 1000 : job.numericAmount);

                  const formFeeAmount = isSpecialCareer
                    ? (isNGN ? (job.specialApplicationFeeUSD || 100000) * 1000 : (job.specialApplicationFeeUSD || 100000))
                    : monthlySalaryAmount * 0.5;

                  const displaySalaryStr = isNGN
                    ? `₦${monthlySalaryAmount.toLocaleString()}/month`
                    : `$${monthlySalaryAmount.toLocaleString()}/month`;

                  const displayFormFeeStr = isNGN
                    ? `₦${formFeeAmount.toLocaleString()}`
                    : `$${formFeeAmount.toLocaleString()}`;

                  // 30-Day Recurring Payout Timer Check
                  const nextClaimAt = userApp?.nextClaimAvailableAt || 0;
                  const isClaimOnCooldown = userApp?.status === 'awarded' && systemTime.getTime() < nextClaimAt;

                  return (
                    <div 
                      key={job.id} 
                      className="bg-slate-900 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-3.5 space-y-2.5 transition text-left relative group shadow-sm"
                    >
                      {/* Job Header */}
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-xs font-black text-slate-100">{job.title}</h3>
                            <span className={`text-[7.5px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${tierColor}`}>
                              {isSpecialCareer ? 'Special Career ⭐' : `${job.type} job`}
                            </span>
                            {isPresidentRole && (
                              <span className="text-[7.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-600 text-slate-950 border border-amber-300 shadow-sm flex items-center gap-1">
                                👑 President Role
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 leading-normal">{job.description}</p>
                          
                          {/* Special Career Indicator */}
                          {isSpecialCareer && (
                            <div className="mt-2 p-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-[9.5px] font-medium flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                <span>Verified Special Career Role</span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <span className={`text-xs font-black font-mono px-2.5 py-1 rounded-xl border block ${isNGN ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-amber-400 bg-amber-500/10 border-amber-500/20'}`}>
                            {displaySalaryStr}
                          </span>
                          <span className="text-[8.5px] font-bold text-slate-400 mt-0.5 block">
                            Form Fee: {displayFormFeeStr}
                          </span>
                        </div>
                      </div>

                      {/* Presidential Election Pool Banner */}
                      {isPresidentRole && isElectionActive && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 space-y-1 text-left animate-fadeIn">
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-black text-amber-400">
                            <span className="flex items-center gap-1.5 uppercase tracking-wider">
                              <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
                              PRESIDENTIAL ELECTION ACTIVE: [{activeCandidatesCount}] Candidates Running.
                            </span>
                            <span className="font-mono text-amber-300 bg-amber-950 px-2 py-0.5 rounded border border-amber-500/30">
                              ⏳ {(() => {
                                const expiresAt = activePresCandidates[0]?.verifiesAtTimestamp || (systemTime.getTime() + 86400000);
                                const diffMs = Math.max(0, expiresAt - systemTime.getTime());
                                const totalSec = Math.floor(diffMs / 1000);
                                const h = Math.floor(totalSec / 3600);
                                const m = Math.floor((totalSec % 3600) / 60);
                                const s = totalSec % 60;
                                return `${h}h ${m}m ${s}s remaining`;
                              })()}
                            </span>
                          </div>
                          <p className="text-[9px] text-slate-300 font-medium leading-tight">
                            {userApp && userApp.status === 'verifying' 
                              ? "Your candidacy is registered! When the 24-hour campaign window closes, the resolution draw will select 1 winner."
                              : `Open Enrollment Active: Pay the ${displayFormFeeStr} form fee to enter your candidacy into the active campaign pool!`}
                          </p>
                        </div>
                      )}

                      {/* Application Status or Action Bar */}
                      <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        {isPresidentRole ? (
                          /* ======================================================== */
                          /* STRICT PRESIDENT ROLE RENDERING OVERRIDE */
                          /* ======================================================== */
                          !job.isOccupied ? (
                            /* Seat is Empty */
                            !isElectionActive ? (
                              /* Condition 1: Seat is Empty & No Election Active -> Force Render Apply Button for Everyone */
                              <>
                                <div className="flex items-center gap-2 text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/20">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>RE-ELECTION OPEN: Position Vacant</span>
                                </div>

                                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentPosApp = applications.find(
                                        a => a.userId === 'user_me' && (a.status === 'awarded' || a.status === 'verifying')
                                      );
                                      if (currentPosApp && (currentPosApp.jobId !== job.id && currentPosApp.jobTitle !== job.title)) {
                                        setReplacePositionModalJob(job);
                                        setReplacePaymentBank(isNGN ? 'monipay' : 'polynational');
                                        setReplaceFeeError(null);
                                      } else {
                                        setApplyingJob(job);
                                        setAppPaymentBank(isNGN ? 'monipay' : 'polynational');
                                        setAppFeeErrorModal(null);
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black font-black rounded-xl text-[10px] uppercase tracking-wider cursor-pointer shadow-md transition active:scale-95 flex items-center gap-1.5"
                                  >
                                    <Briefcase className="w-3.5 h-3.5" /> Enter Election (Fee: {displayFormFeeStr})
                                  </button>
                                </div>
                              </>
                            ) : (
                              /* Condition 2: Election Active (Candidates currently running in pool) */
                              userApp && userApp.status === 'verifying' ? (
                                <>
                                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2 flex-1 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 text-amber-400 font-extrabold text-[10px]">
                                      <Clock className="w-3.5 h-3.5 animate-spin text-amber-400 shrink-0" />
                                      <span>Campaign Registered in Election Pool</span>
                                    </div>
                                    <span className="text-[10px] font-mono font-black text-amber-300 bg-amber-950/80 px-2 py-0.5 rounded-md border border-amber-500/30">
                                      ⏳ {(() => {
                                        const diffMs = Math.max(0, userApp.verifiesAtTimestamp - systemTime.getTime());
                                        const totalSec = Math.floor(diffMs / 1000);
                                        const h = Math.floor(totalSec / 3600);
                                        const m = Math.floor((totalSec % 3600) / 60);
                                        const s = totalSec % 60;
                                        return `${h}h ${m}m ${s}s remaining`;
                                      })()}
                                    </span>
                                  </div>

                                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled
                                      className="px-3 py-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-xl text-[10px] font-black uppercase tracking-wider cursor-not-allowed flex items-center gap-1.5 shadow-inner"
                                    >
                                      <Clock className="w-3.5 h-3.5 animate-spin" /> Campaigning
                                    </button>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div className="flex items-center gap-2 text-[9px] text-amber-400 font-bold bg-amber-500/10 px-2.5 py-1 rounded-xl border border-amber-500/20">
                                    <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                                    <span>PRESIDENTIAL ELECTION POOL OPEN</span>
                                  </div>

                                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const currentPosApp = applications.find(
                                          a => a.userId === 'user_me' && (a.status === 'awarded' || a.status === 'verifying')
                                        );
                                        if (currentPosApp && (currentPosApp.jobId !== job.id && currentPosApp.jobTitle !== job.title)) {
                                          setReplacePositionModalJob(job);
                                          setReplacePaymentBank(isNGN ? 'monipay' : 'polynational');
                                          setReplaceFeeError(null);
                                        } else {
                                          setApplyingJob(job);
                                          setAppPaymentBank(isNGN ? 'monipay' : 'polynational');
                                          setAppFeeErrorModal(null);
                                        }
                                      }}
                                      className="px-3 py-1.5 bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black font-black rounded-xl text-[10px] uppercase tracking-wider cursor-pointer shadow-md transition active:scale-95 flex items-center gap-1.5"
                                    >
                                      <Briefcase className="w-3.5 h-3.5" /> Join Election Pool (Fee: {displayFormFeeStr})
                                    </button>
                                  </div>
                                </>
                              )
                            )
                          ) : (
                            /* Condition 3: Seat is Taken (job.isOccupied === true) */
                            job.occupiedBy === 'user_me' ? (
                              <>
                                <div className="flex items-center gap-2">
                                  <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl text-[10px] font-black flex items-center gap-1 uppercase tracking-wider">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Active Role (Awarded)
                                  </span>
                                  <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-[9px] font-bold border border-slate-700">
                                    {connectedBank === 'monipay' || isNGN ? 'MoniPay (NGN)' : 'Polynational (USD)'}
                                  </span>
                                </div>

                                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setBankConnectModalJob(job)}
                                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-[9.5px] font-bold border border-slate-700 cursor-pointer transition active:scale-95 flex items-center gap-1"
                                    >
                                      <CreditCard className="w-3 h-3 text-slate-400" />
                                      Switch Bank
                                    </button>

                                    {userApp?.payoutStatus === 'processing' ? (
                                      <button
                                        type="button"
                                        disabled
                                        className="px-3 py-1 bg-amber-500/20 border border-amber-500/40 text-amber-300 rounded-xl text-[9.5px] font-mono font-bold cursor-not-allowed flex items-center gap-1 shadow-inner"
                                      >
                                        <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
                                        <span>Payout Clearing In: [{(() => {
                                          const diffMs = Math.max(0, (userApp.payoutClearsAt || 0) - systemTime.getTime());
                                          const totalSec = Math.floor(diffMs / 1000);
                                          const h = Math.floor(totalSec / 3600);
                                          const m = Math.floor((totalSec % 3600) / 60);
                                          const s = totalSec % 60;
                                          const pad = (n: number) => n.toString().padStart(2, '0');
                                          return `${pad(h)}:${pad(m)}:${pad(s)}`;
                                        })()}]</span>
                                      </button>
                                    ) : isClaimOnCooldown ? (
                                      <button
                                        type="button"
                                        disabled
                                        className="px-3 py-1 bg-slate-800 text-amber-400 rounded-xl text-[9.5px] font-mono font-bold uppercase tracking-wider border border-slate-700/80 cursor-not-allowed opacity-90 flex items-center gap-1"
                                      >
                                        <Clock className="w-3 h-3 text-amber-400" />
                                        <span>{isSpecialCareer ? 'Next Shift:' : 'Salary Claimed'} [{(() => {
                                          const diffMs = Math.max(0, nextClaimAt - systemTime.getTime());
                                          const totalSec = Math.floor(diffMs / 1000);
                                          const days = Math.floor(totalSec / 86400);
                                          const hours = Math.floor((totalSec % 86400) / 3600);
                                          const mins = Math.floor((totalSec % 3600) / 60);
                                          const secs = totalSec % 60;
                                          const pad = (n: number) => n.toString().padStart(2, '0');
                                          return `${pad(days)}:${pad(hours)}:${pad(mins)}:${pad(secs)}`;
                                        })()}]</span>
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (isSpecialCareer) {
                                            handleOpenMinigameModal(job);
                                          } else {
                                            handleStartClaimSalary(job);
                                          }
                                        }}
                                        className="px-3 py-1 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 text-black rounded-xl text-[9.5px] font-black uppercase tracking-wider cursor-pointer shadow-sm transition active:scale-95 flex items-center gap-1"
                                      >
                                        {isSpecialCareer ? (
                                          <>
                                            <Sparkles className="w-3 h-3 text-black" /> {getSpecialCareerConfig(job).actionButtonText}
                                          </>
                                        ) : (
                                          <>
                                            <DollarSign className="w-3 h-3" /> Claim Salary
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-2 flex-1 text-left">
                                  <span className="text-rose-400 font-extrabold text-[10px] flex items-center gap-1">
                                    <Lock className="w-3.5 h-3.5 shrink-0 text-rose-400" /> POSITION FILLED (Term Expires Next Year)
                                  </span>
                                  <p className="text-[9px] text-rose-300 font-semibold leading-tight">
                                    President role is currently occupied. Re-applications open when term expires.
                                  </p>
                                </div>

                                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled
                                    className="px-3 py-1.5 bg-slate-800 text-slate-500 border border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-wider cursor-not-allowed opacity-80 flex items-center gap-1"
                                  >
                                    <Lock className="w-3.5 h-3.5" /> Position Filled
                                  </button>
                                </div>
                              </>
                            )
                          )
                        ) : (
                          /* STANDARD NON-PRESIDENT ROLES */
                          <>
                            {userApp ? (
                              userApp.status === 'verifying' ? (
                                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2 flex-1 flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 text-amber-400 font-extrabold text-[10px]">
                                    <Clock className="w-3.5 h-3.5 animate-spin text-amber-400 shrink-0" />
                                    <span>Application Under Verification</span>
                                  </div>
                                  <span className="text-[10px] font-mono font-black text-amber-300 bg-amber-950/80 px-2 py-0.5 rounded-md border border-amber-500/30">
                                    ⏳ {(() => {
                                      const diffMs = Math.max(0, userApp.verifiesAtTimestamp - systemTime.getTime());
                                      const totalSec = Math.floor(diffMs / 1000);
                                      const h = Math.floor(totalSec / 3600);
                                      const m = Math.floor((totalSec % 3600) / 60);
                                      const s = totalSec % 60;
                                      return `${h}h ${m}m ${s}s remaining`;
                                    })()}
                                  </span>
                                </div>
                              ) : userApp.status === 'awarded' ? (
                                <div className="flex items-center gap-2">
                                  <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-xl text-[10px] font-black flex items-center gap-1 uppercase tracking-wider">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Active Role (Awarded)
                                  </span>
                                  <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-[9px] font-bold border border-slate-700">
                                    {connectedBank === 'monipay' || isNGN ? 'MoniPay (NGN)' : 'Polynational (USD)'}
                                  </span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 text-[9px] text-rose-400 font-bold bg-rose-500/10 px-2.5 py-1 rounded-xl border border-rose-500/20">
                                  <span>Application Rejected / Not Selected</span>
                                </div>
                              )
                            ) : isOccupiedByOther ? (
                              <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-2 flex-1 text-left">
                                <span className="text-rose-400 font-extrabold text-[10px] flex items-center gap-1">
                                  <Lock className="w-3.5 h-3.5 shrink-0 text-rose-400" /> POSITION FILLED
                                </span>
                                <p className="text-[9px] text-rose-300 font-semibold leading-tight">
                                  Role is currently occupied by another citizen.
                                </p>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-[9px] text-slate-400">
                                <span>Route: {isNGN ? 'MoniPay Bank (NGN)' : 'Polynational Bank (USD)'}</span>
                              </div>
                            )}

                            {/* Action buttons */}
                            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                              {userApp && userApp.status === 'awarded' && (
                                <>
                                  {isClaimOnCooldown && (
                                    <div className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 rounded-xl text-[9px] font-mono font-bold text-amber-300 flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-amber-400 animate-spin shrink-0" />
                                      <span>Next Salary Available In: [{(() => {
                                        const diffMs = Math.max(0, nextClaimAt - systemTime.getTime());
                                        const totalSec = Math.floor(diffMs / 1000);
                                        const days = Math.floor(totalSec / 86400);
                                        const hours = Math.floor((totalSec % 86400) / 3600);
                                        const mins = Math.floor((totalSec % 3600) / 60);
                                        const secs = totalSec % 60;
                                        const pad = (n: number) => n.toString().padStart(2, '0');
                                        return `${pad(days)}:${pad(hours)}:${pad(mins)}:${pad(secs)}`;
                                      })()}]</span>
                                    </div>
                                  )}

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setBankConnectModalJob(job)}
                                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-[9.5px] font-bold border border-slate-700 cursor-pointer transition active:scale-95 flex items-center gap-1"
                                    >
                                      <CreditCard className="w-3 h-3 text-slate-400" />
                                      Switch Bank
                                    </button>

                                    {userApp.payoutStatus === 'processing' ? (
                                      <button
                                        type="button"
                                        disabled
                                        className="px-3 py-1 bg-amber-500/20 border border-amber-500/40 text-amber-300 rounded-xl text-[9.5px] font-mono font-bold cursor-not-allowed flex items-center gap-1 shadow-inner"
                                      >
                                        <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
                                        <span>Payout Clearing In: [{(() => {
                                          const diffMs = Math.max(0, (userApp.payoutClearsAt || 0) - systemTime.getTime());
                                          const totalSec = Math.floor(diffMs / 1000);
                                          const h = Math.floor(totalSec / 3600);
                                          const m = Math.floor((totalSec % 3600) / 60);
                                          const s = totalSec % 60;
                                          const pad = (n: number) => n.toString().padStart(2, '0');
                                          return `${pad(h)}:${pad(m)}:${pad(s)}`;
                                        })()}]</span>
                                      </button>
                                    ) : isClaimOnCooldown ? (
                                      <button
                                         type="button"
                                         disabled
                                         className="px-3 py-1 bg-slate-800 text-amber-400 rounded-xl text-[9.5px] font-mono font-bold uppercase tracking-wider border border-slate-700/80 cursor-not-allowed opacity-90 flex items-center gap-1"
                                       >
                                         <Clock className="w-3 h-3 text-amber-400" />
                                         <span>{isSpecialCareer ? 'Next Shift:' : 'Salary Claimed'} [{(() => {
                                           const diffMs = Math.max(0, nextClaimAt - systemTime.getTime());
                                           const totalSec = Math.floor(diffMs / 1000);
                                           const days = Math.floor(totalSec / 86400);
                                           const hours = Math.floor((totalSec % 86400) / 3600);
                                           const mins = Math.floor((totalSec % 3600) / 60);
                                           const secs = totalSec % 60;
                                           const pad = (n: number) => n.toString().padStart(2, '0');
                                           return `${pad(days)}:${pad(hours)}:${pad(mins)}:${pad(secs)}`;
                                         })()}]</span>
                                       </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (isSpecialCareer) {
                                            handleOpenMinigameModal(job);
                                          } else {
                                            handleStartClaimSalary(job);
                                          }
                                        }}
                                        className="px-3 py-1 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 text-black rounded-xl text-[9.5px] font-black uppercase tracking-wider cursor-pointer shadow-sm transition active:scale-95 flex items-center gap-1"
                                      >
                                        {isSpecialCareer ? (
                                          <>
                                            <Sparkles className="w-3 h-3 text-black" /> {getSpecialCareerConfig(job).actionButtonText}
                                          </>
                                        ) : (
                                          <>
                                            <DollarSign className="w-3 h-3" /> Claim Salary
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </>
                              )}

                              {(!userApp || userApp.status === 'rejected') && !isOccupiedByOther && (
                                true ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const currentPosApp = applications.find(
                                        a => a.userId === 'user_me' && (a.status === 'awarded' || a.status === 'verifying')
                                      );
                                      if (currentPosApp && (currentPosApp.jobId !== job.id && currentPosApp.jobTitle !== job.title)) {
                                        setReplacePositionModalJob(job);
                                        setReplacePaymentBank(isNGN ? 'monipay' : 'polynational');
                                        setReplaceFeeError(null);
                                      } else {
                                        setApplyingJob(job);
                                        setAppPaymentBank(isNGN ? 'monipay' : 'polynational');
                                        setAppFeeErrorModal(null);
                                      }
                                    }}
                                    className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-md transition active:scale-95 flex items-center gap-1.5 ${
                                      isSpecialCareer
                                        ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 text-black'
                                        : 'bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-600 hover:to-rose-700 text-white'
                                    }`}
                                  >
                                    {isSpecialCareer ? (
                                      <>
                                        <Sparkles className="w-3.5 h-3.5" /> Instant Hire (Fee: {displayFormFeeStr})
                                      </>
                                    ) : (
                                      <>
                                        <Briefcase className="w-3.5 h-3.5" /> Apply (Fee: {displayFormFeeStr})
                                      </>
                                    )}
                                  </button>
                                ) : null
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 2: REAL ESTATE & APARTMENTS */}
        {/* ==================================================== */}
        {activeTab === 'realestate' && (
          <div className="space-y-3" id="realestate_view_section">

            {/* Real Estate Search, Filter & Admin Toggle */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                  <input
                    type="text"
                    value={propSearch}
                    onChange={(e) => setPropSearch(e.target.value)}
                    placeholder="Search location, title, or price..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                  {propSearch && (
                    <button onClick={() => setPropSearch('')} className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-300">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  id="admin_add_prop_toggle_btn"
                  onClick={() => {
                    if (isAdminPropOpen && adminPropTab === 'add') {
                      setIsAdminPropOpen(false);
                    } else {
                      setIsAdminPropOpen(true);
                      setAdminPropTab('add');
                    }
                  }}
                  className="px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Property
                </button>

                <button
                  id="admin_manage_props_btn"
                  onClick={() => {
                    if (isAdminPropOpen && adminPropTab === 'manage') {
                      setIsAdminPropOpen(false);
                    } else {
                      setIsAdminPropOpen(true);
                      setAdminPropTab('manage');
                    }
                  }}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition active:scale-95"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" /> Manage Listings
                </button>
              </div>

              {/* Property Category Filter */}
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                <span className="text-slate-500 mr-1 flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Type:
                </span>
                <button
                  onClick={() => setPropertyFilter('all')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    propertyFilter === 'all' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  All ({properties.length})
                </button>
                <button
                  onClick={() => setPropertyFilter('apartment')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    propertyFilter === 'apartment' ? 'bg-sky-600 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  For Rent
                </button>
                <button
                  onClick={() => setPropertyFilter('realestate')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    propertyFilter === 'realestate' ? 'bg-purple-600 text-white' : 'bg-slate-900 text-slate-400 border border-slate-800'
                  }`}
                >
                  For Sale
                </button>
              </div>
            </div>

            {/* ADMIN CONTROL CENTER - ADD PROPERTY & MANAGE LISTINGS (GLOBAL DELETION DASHBOARD) */}
            {isAdminPropOpen && (
              <div className="bg-slate-900 border border-indigo-500/30 p-3 rounded-2xl space-y-3 text-left animate-fadeIn" id="admin_add_prop_form">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-xs font-black text-indigo-400 uppercase tracking-wider">
                      Admin Control Center
                    </h3>
                  </div>
                  <button onClick={() => setIsAdminPropOpen(false)} className="text-slate-500 hover:text-slate-300">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Sub-tab Switcher */}
                <div className="flex border-b border-slate-800/80 gap-2 pb-1.5">
                  <button
                    type="button"
                    onClick={() => setAdminPropTab('add')}
                    className={`py-1 px-3 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      adminPropTab === 'add'
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" /> Upload New Property
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminPropTab('manage')}
                    className={`py-1 px-3 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      adminPropTab === 'manage'
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" /> Manage Listings ({properties.length})
                  </button>
                </div>

                {deletionSuccessMsg && (
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs font-bold text-emerald-400 flex items-center gap-2 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{deletionSuccessMsg}</span>
                  </div>
                )}

                {adminPropTab === 'add' ? (
                  <div className="space-y-2.5">
                    {propAdminMessage && (
                      <p className={`text-[9.5px] p-2 rounded-xl font-bold ${
                        propAdminMessage.startsWith('Error') ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400' : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                      }`}>
                        {propAdminMessage}
                      </p>
                    )}

                    <form onSubmit={handleStartPropertyPublish} className="space-y-2">
                      {/* Injection Tier Selection */}
                      <div>
                        <label className="text-[8px] font-bold text-amber-400 uppercase tracking-widest block mb-1">Select Injection Tier</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedInjectionType('standard')}
                            className={`p-2 rounded-xl text-left transition flex flex-col justify-between cursor-pointer ${
                              selectedInjectionType === 'standard' ? 'bg-indigo-900/80 border-2 border-indigo-400 text-white' : 'bg-slate-950 text-slate-400 border border-slate-800'
                            }`}
                          >
                            <span className="text-[10px] font-black">Standard Injection</span>
                            <span className="text-[8px] text-amber-300 font-mono">$1,000 / ₦1,000,000</span>
                            <span className="text-[7.5px] text-slate-400 mt-0.5">Auto-System Sink Bank</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedInjectionType('premium')}
                            className={`p-2 rounded-xl text-left transition flex flex-col justify-between cursor-pointer ${
                              selectedInjectionType === 'premium' ? 'bg-emerald-900/80 border-2 border-emerald-400 text-white' : 'bg-slate-950 text-slate-400 border border-slate-800'
                            }`}
                          >
                            <span className="text-[10px] font-black text-emerald-300">Premium Tenant Injection</span>
                            <span className="text-[8px] text-emerald-300 font-mono">$50,000 / ₦60,000,000</span>
                            <span className="text-[7.5px] text-slate-400 mt-0.5">Requires Real P2P Bank</span>
                          </button>
                        </div>
                      </div>

                      {/* Property Type Selection Toggle */}
                      <div>
                        <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Select Listing Type</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPropType('apartment')}
                            className={`py-1.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                              propType === 'apartment' ? 'bg-sky-600 text-white shadow-md' : 'bg-slate-950 text-slate-400 border border-slate-800'
                            }`}
                          >
                            <Home className="w-3.5 h-3.5" /> Apartment (For Rent)
                          </button>
                          <button
                            type="button"
                            onClick={() => setPropType('realestate')}
                            className={`py-1.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                              propType === 'realestate' ? 'bg-purple-600 text-white shadow-md' : 'bg-slate-950 text-slate-400 border border-slate-800'
                            }`}
                          >
                            <Building className="w-3.5 h-3.5" /> Real Estate (For Sale)
                          </button>
                        </div>
                      </div>

                      {/* Conditionally Rendered Title Field */}
                      <div>
                        <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">
                          {propType === 'apartment' ? 'Apartment Name' : 'Property Name'}
                        </label>
                        <input
                          type="text"
                          value={propTitle}
                          onChange={(e) => setPropTitle(e.target.value)}
                          placeholder={propType === 'apartment' ? 'e.g. Marina Executive Suite' : 'e.g. Royal Waterfront Villa'}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      {/* Price & Cycle & Currency Conditional Fields */}
                      {propType === 'apartment' ? (
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest block mb-0.5">Rent Amount</label>
                            <input
                              type="number"
                              value={propNumericPrice}
                              onChange={(e) => setPropNumericPrice(e.target.value)}
                              placeholder="4500"
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-mono font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div>
                            <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Billing Cycle</label>
                            <select
                              value={propBillingCycle}
                              onChange={(e) => setPropBillingCycle(e.target.value as any)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                            >
                              <option value="Monthly">Monthly</option>
                              <option value="Yearly">Yearly</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest block mb-0.5">Currency *</label>
                            <select
                              value={propCurrency}
                              onChange={(e) => setPropCurrency(e.target.value as any)}
                              className="w-full bg-slate-950 border border-emerald-500/50 rounded-xl p-2 text-xs font-bold text-emerald-300 focus:outline-none focus:border-emerald-400"
                            >
                              <option value="USD">USD ($)</option>
                              <option value="NGN">NGN (₦)</option>
                              <option value="EUR">EUR (€)</option>
                              <option value="GBP">GBP (£)</option>
                            </select>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest block mb-0.5">Purchase Price</label>
                            <input
                              type="number"
                              value={propNumericPrice}
                              onChange={(e) => setPropNumericPrice(e.target.value)}
                              placeholder="1500000"
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-mono font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div>
                            <label className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest block mb-0.5">Listing Currency *</label>
                            <select
                              value={propCurrency}
                              onChange={(e) => setPropCurrency(e.target.value as any)}
                              className="w-full bg-slate-950 border border-emerald-500/50 rounded-xl p-2 text-xs font-bold text-emerald-300 focus:outline-none focus:border-emerald-400"
                            >
                              <option value="USD">USD ($)</option>
                              <option value="NGN">NGN (₦)</option>
                              <option value="EUR">EUR (€)</option>
                              <option value="GBP">GBP (£)</option>
                            </select>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Bedrooms</label>
                          <input
                            type="number"
                            value={propBeds}
                            onChange={(e) => setPropBeds(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div>
                          <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Bathrooms</label>
                          <input
                            type="number"
                            value={propBaths}
                            onChange={(e) => setPropBaths(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Location Address</label>
                        <input
                          type="text"
                          value={propLocation}
                          onChange={(e) => setPropLocation(e.target.value)}
                          placeholder="e.g. 104 Skyway Ave, Financial District"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      {/* MULTI-IMAGE FILE INPUT (STRICT MAX 5 BASE64 RULE WITH PROMISE.ALL) */}
                      <div>
                        <label className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest block mb-0.5">
                          Upload Property Photos (Max 5 Files, Promise.all Base64 conversion)
                        </label>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handlePropImageSelect}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-300 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-[9px] file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
                        />
                        {propImageUploading && (
                          <p className="text-[9px] text-amber-400 mt-1 flex items-center gap-1 font-mono">
                            <RefreshCw className="w-3 h-3 animate-spin" /> Converting files using Promise.all() to Base64...
                          </p>
                        )}

                        {/* Preview converted thumbnails */}
                        {propImagesBase64.length > 0 && (
                          <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1">
                            {propImagesBase64.map((imgBase64, idx) => (
                              <div key={idx} className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-700 shrink-0">
                                <img src={imgBase64} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                                <span className="absolute bottom-0 right-0 bg-black/80 text-[7px] text-white px-1 font-bold">
                                  #{idx + 1}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Property Description</label>
                        <textarea
                          rows={2}
                          value={propDesc}
                          onChange={(e) => setPropDesc(e.target.value)}
                          placeholder="Highlight architectural details, amenities, view, and features..."
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={propImageUploading}
                        className="w-full py-2.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <Plus className="w-3.5 h-3.5" /> Publish Property (Requires Injection Gateway)
                      </button>
                    </form>
                  </div>
                ) : (
                  /* MANAGE LISTINGS / GLOBAL DELETION DASHBOARD */
                  <div className="space-y-2.5">
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-[10px] text-slate-400 space-y-1">
                      <p className="font-extrabold text-slate-200">Global Deletion Rules:</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-[9.5px]">
                        <li><strong className="text-indigo-300">Your Listings:</strong> Free instant deletion.</li>
                        <li><strong className="text-amber-300">System Properties:</strong> Requires a <strong>$10 (Polynational)</strong> or <strong>₦10,000 (MoniPay)</strong> demolition fee.</li>
                      </ul>
                    </div>

                    <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
                      {properties.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-6">No properties found in database.</p>
                      ) : (
                        properties.map((prop) => {
                          const isUserOwned = prop.ownerId === 'user_me';
                          return (
                            <div key={prop.id} className="bg-slate-950 border border-slate-800/80 p-2.5 rounded-xl flex items-center justify-between gap-2 hover:border-slate-700 transition">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={(prop.images && prop.images[0]) || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=200'}
                                  alt={prop.title}
                                  className="w-12 h-12 object-cover rounded-lg shrink-0 border border-slate-800"
                                />
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h4 className="text-xs font-bold text-slate-100 truncate">{prop.title}</h4>
                                    {isUserOwned ? (
                                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[8.5px] font-extrabold uppercase shrink-0">
                                        Your Listing
                                      </span>
                                    ) : (
                                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[8.5px] font-extrabold uppercase shrink-0">
                                        System Property
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[9.5px] text-slate-400 truncate">{prop.location}</p>
                                  <p className="text-[10px] font-mono font-black text-emerald-400">{formatPropertyPrice(prop)}</p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleInitiatePropertyDelete(prop)}
                                className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 rounded-xl text-[10px] font-extrabold flex items-center gap-1 cursor-pointer transition active:scale-95 shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete Property
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PUBLIC REAL ESTATE FEED (ZILLOW-STYLE) */}
            <div className="grid grid-cols-1 gap-3" id="properties_list_grid">
              {filteredProperties.length === 0 ? (
                <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl text-center space-y-2">
                  <Building className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-xs text-slate-400 font-bold">No property listings found in feed.</p>
                </div>
              ) : (
                filteredProperties.map(prop => (
                  <div
                    key={prop.id}
                    onClick={() => {
                      setSelectedProperty(prop);
                      setCarouselIndex(0);
                    }}
                    className="bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-2xl overflow-hidden text-left cursor-pointer transition shadow-md group relative"
                  >
                    {/* Off-Market Overlay for Purchased / Rented Properties */}
                    {(prop.isPurchased || prop.isRented) && (
                      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] flex items-center justify-center z-10 p-3 text-center">
                        <div className="bg-slate-900/90 border border-slate-700 px-4 py-2 rounded-2xl shadow-2xl space-y-0.5">
                          <span className="text-xs font-black font-mono tracking-widest text-slate-200 uppercase block">
                            {prop.isRented ? 'RENTED' : 'PURCHASED'}
                          </span>
                          <span className="text-[8px] font-extrabold text-amber-400 uppercase tracking-widest block">
                            OFF MARKET
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Thumbnail Image Box */}
                    <div className="h-36 w-full relative bg-slate-950 overflow-hidden">
                      <img 
                        src={prop.images[0] || SAMPLE_IMG_1} 
                        alt={prop.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent"></div>
                      
                      {/* Price Badge */}
                      <span className="absolute bottom-2 left-2 bg-indigo-600/90 text-white font-black font-mono text-xs px-2.5 py-1 rounded-lg backdrop-blur-xs">
                        {formatPropertyPrice(prop)}
                      </span>

                      {/* Property Type Badge */}
                      <span className={`absolute top-2 left-2 text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md text-white shadow-md ${
                        prop.propertyType === 'realestate' ? 'bg-purple-600' : 'bg-sky-600'
                      }`}>
                        {prop.propertyType === 'realestate' ? 'For Sale' : 'For Rent'}
                      </span>

                      {/* Injection / Tenant Status Badge */}
                      {prop.hasTenant && (
                        <span className="absolute bottom-2 right-2 bg-emerald-500 text-black font-extrabold text-[8px] px-2 py-0.5 rounded-full flex items-center gap-1 shadow-md">
                          <TrendingUp className="w-2.5 h-2.5" /> Guaranteed Tenant
                        </span>
                      )}

                      {/* Image Count Badge */}
                      <span className="absolute top-2 right-2 bg-slate-950/80 text-slate-200 text-[8px] font-bold px-2 py-0.5 rounded-full border border-slate-800 flex items-center gap-1">
                        <ImageIcon className="w-3 h-3 text-indigo-400" /> {prop.images.length} Photos
                      </span>
                    </div>

                    {/* Details Info */}
                    <div className="p-3 space-y-1.5">
                      <h3 className="text-xs font-black text-slate-100 group-hover:text-indigo-400 transition">
                        {prop.title}
                      </h3>
                      
                      <div className="flex items-center gap-1 text-[9.5px] text-slate-400">
                        <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                        <span className="truncate">{prop.location}</span>
                      </div>

                      <div className="flex items-center gap-3 pt-1 text-[9px] font-bold text-slate-300 border-t border-slate-800/80">
                        {prop.bedrooms ? (
                          <span className="flex items-center gap-1">
                            <Bed className="w-3.5 h-3.5 text-indigo-400" /> {prop.bedrooms} Beds
                          </span>
                        ) : null}
                        {prop.bathrooms ? (
                          <span className="flex items-center gap-1">
                            <Bath className="w-3.5 h-3.5 text-purple-400" /> {prop.bathrooms} Baths
                          </span>
                        ) : null}
                        <span className="ml-auto text-indigo-400 text-[8px] uppercase tracking-wider font-extrabold flex items-center gap-0.5">
                          View Details <ChevronRight className="w-3 h-3" />
                        </span>
                      </div>

                      {/* Card Action Button */}
                      <div className="pt-1" onClick={(e) => e.stopPropagation()}>
                        {(prop.isPurchased || prop.isRented) ? (
                          <button
                            disabled
                            className="w-full py-1.5 bg-slate-800 text-slate-500 border border-slate-700/60 rounded-xl text-[9.5px] font-extrabold uppercase tracking-wider cursor-not-allowed flex items-center justify-center gap-1"
                          >
                            <Lock className="w-3 h-3" /> {prop.isRented ? 'RENTED' : 'PURCHASED'} (OFF MARKET)
                          </button>
                        ) : (prop.ownerId === 'user_me' && prop.injectionType === 'premium') ? (
                          <button
                            disabled
                            className="w-full py-1.5 bg-slate-800 text-slate-500 border border-slate-700/60 rounded-xl text-[9.5px] font-extrabold uppercase tracking-wider cursor-not-allowed flex items-center justify-center gap-1 opacity-60"
                          >
                            <Lock className="w-3 h-3" /> YOUR PREMIUM LISTING
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveCheckoutProperty(prop)}
                            className="w-full py-1.5 bg-gradient-to-r from-emerald-500 via-indigo-600 to-purple-600 hover:from-emerald-400 hover:to-purple-500 text-white font-black text-[9.5px] uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1"
                          >
                            <CreditCard className="w-3 h-3" /> {prop.propertyType === 'apartment' ? 'Rent' : 'Buy'} • {formatPropertyPrice(prop)}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

      </div>

      {/* ==================================================== */}
      {/* MODAL 1: BANK SELECTION PROMPT FOR SALARY */}
      {/* ==================================================== */}
      {bankConnectModalJob && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-40 animate-fadeIn" id="bank_modal_overlay">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-xs rounded-2xl p-4 text-left space-y-3 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <h3 className="text-xs font-black text-slate-100 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-emerald-400" /> Connect Bank Account
              </h3>
              <button onClick={() => setBankConnectModalJob(null)} className="text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[10px] text-slate-300 leading-normal">
              Select your preferred financial destination for salary payouts from <strong>{bankConnectModalJob.title}</strong> ({bankConnectModalJob.paymentRate}):
            </p>

            <div className="space-y-2 pt-1">
              {/* MoniPay Button */}
              <button
                type="button"
                onClick={() => handleConnectBank(bankConnectModalJob, 'monipay')}
                className="w-full p-2.5 bg-slate-950 hover:bg-slate-800 border border-emerald-500/30 hover:border-emerald-500/60 rounded-xl text-left transition cursor-pointer flex items-center justify-between group active:scale-95"
              >
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                    🇳🇬
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-100 group-hover:text-emerald-400">MoniPay Bank</h4>
                    <p className="text-[8px] text-slate-400">Nigerian Naira (NGN ₦) Wallet</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400" />
              </button>

              {/* Polynational Button */}
              <button
                type="button"
                onClick={() => handleConnectBank(bankConnectModalJob, 'polynational')}
                className="w-full p-2.5 bg-slate-950 hover:bg-slate-800 border border-indigo-500/30 hover:border-indigo-500/60 rounded-xl text-left transition cursor-pointer flex items-center justify-between group active:scale-95"
              >
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                    🌐
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-100 group-hover:text-indigo-400">Polynational Banking</h4>
                    <p className="text-[8px] text-slate-400">USD/EUR/GBP Foreign Accounts</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 2: 5-SECOND SALARY PAYOUT PROCESSING OVERLAY */}
      {/* ==================================================== */}
      {claimingJob && (
        <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center space-y-4 animate-fadeIn" id="payout_processing_overlay">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 border-t-emerald-400 animate-spin"></div>
            <DollarSign className="w-8 h-8 text-emerald-400 animate-pulse" />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider">Processing Salary Payout</h3>
            <p className="text-xs font-bold text-amber-400 font-mono">
              {claimingJob.title}
            </p>
            <p className="text-lg font-black font-mono text-emerald-400 mt-1">
              {claimingJob.paymentRate}
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 w-full max-w-xs space-y-2">
            <div className="flex justify-between items-center text-[10px] text-slate-400 font-mono">
              <span>Verification Status:</span>
              <span className="text-emerald-400 font-bold">Verifying Work Logs...</span>
            </div>
            
            <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
              <div 
                className="bg-gradient-to-r from-emerald-500 to-amber-400 h-full transition-all duration-1000 ease-linear"
                style={{ width: `${((5 - claimCountdown) / 5) * 100}%` }}
              ></div>
            </div>

            <p className="text-[9px] text-slate-400 italic">
              Estimated processing time: <strong className="text-slate-200 font-mono">{claimCountdown}s</strong> remaining
            </p>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 3: PAYOUT SUCCESS RECEIPT OVERLAY */}
      {/* ==================================================== */}
      {claimSuccessReceipt && (
        <div className="absolute inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn" id="payout_success_receipt">
          <div className="bg-slate-900 border border-emerald-500/40 w-full max-w-xs rounded-2xl p-4 text-center space-y-3 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[8px] font-extrabold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                Salary Payout Completed
              </span>
              <h3 className="text-base font-black text-slate-100 mt-1 font-mono">{claimSuccessReceipt.amountStr}</h3>
              <p className="text-[9.5px] text-slate-300 font-medium">{claimSuccessReceipt.jobTitle}</p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-[9px] font-mono space-y-1.5 text-left">
              <div className="flex justify-between">
                <span className="text-slate-500">Destination Bank:</span>
                <span className="text-slate-200 font-bold">{claimSuccessReceipt.bankName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transaction ID:</span>
                <span className="text-slate-400">{claimSuccessReceipt.txId}</span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-1">
                <span className="text-slate-500">New Available Balance:</span>
                <span className="text-emerald-400 font-bold">{claimSuccessReceipt.newBalanceStr}</span>
              </div>
            </div>

            <button
              onClick={() => setClaimSuccessReceipt(null)}
              className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer active:scale-95"
            >
              Done / Close Receipt
            </button>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 4: PROPERTY INJECTION PAYMENT GATEWAY MODAL (STRICT REQUIREMENT) */}
      {/* ==================================================== */}
      {pendingInjectionProp && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-left animate-fadeIn overflow-y-auto" id="injection_gateway_modal">
          <div className="bg-slate-900 border border-indigo-500/40 w-full max-w-sm rounded-2xl p-4 space-y-3 shadow-2xl relative my-auto">
            
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <Building className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider">Property Injection Gateway</h3>
              </div>
              {!injectionProcessing && (
                <button onClick={() => setPendingInjectionProp(null)} className="text-slate-500 hover:text-slate-300">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Property Summary Header */}
            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex justify-between items-center">
              <div>
                <h4 className="text-xs font-black text-slate-200">{pendingInjectionProp.title}</h4>
                <p className="text-[9px] text-slate-400">{pendingInjectionProp.location}</p>
              </div>
              <span className="text-xs font-mono font-black text-indigo-400">{pendingInjectionProp.priceStr}</span>
            </div>

            {injectionError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-[9.5px] font-bold text-rose-400 space-y-1">
                <div className="flex items-center gap-1 font-black uppercase text-rose-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Transaction Declined: Insufficient Funds
                </div>
                <p className="text-[9px] text-slate-300 leading-normal">{injectionError}</p>
              </div>
            )}

            {/* Step 1: Select Injection Tier */}
            <div className="space-y-1.5">
              <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">1. Select Injection Tier</label>
              
              <div className="space-y-1.5">
                {/* Standard Injection */}
                <button
                  type="button"
                  onClick={() => setSelectedInjectionType('standard')}
                  className={`w-full p-2.5 rounded-xl border text-left transition cursor-pointer flex items-start justify-between ${
                    selectedInjectionType === 'standard' 
                      ? 'bg-indigo-950/60 border-indigo-500 text-white' 
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-slate-100">Standard Injection</span>
                      <span className="text-[7.5px] bg-sky-500/20 text-sky-400 font-bold px-1.5 py-0.5 rounded">Public Listing</span>
                    </div>
                    <p className="text-[8.5px] text-slate-400">Publishes property to global public feed for buyers & renters.</p>
                  </div>
                  <span className="text-xs font-mono font-black text-amber-400 shrink-0">
                    {selectedInjectionBank === 'monipay' ? '₦1,000,000' : '$1,000'}
                  </span>
                </button>

                {/* Premium Tenant Injection */}
                <button
                  type="button"
                  onClick={() => setSelectedInjectionType('premium')}
                  className={`w-full p-2.5 rounded-xl border text-left transition cursor-pointer flex items-start justify-between ${
                    selectedInjectionType === 'premium' 
                      ? 'bg-emerald-950/60 border-emerald-500 text-white' 
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-emerald-400">Premium Tenant Injection</span>
                      <span className="text-[7.5px] bg-emerald-500/20 text-emerald-400 font-bold px-1.5 py-0.5 rounded">Automated Income</span>
                    </div>
                    <p className="text-[8.5px] text-slate-400">Publishes with guaranteed simulated tenant, generating automated rental income.</p>
                  </div>
                  <span className="text-xs font-mono font-black text-emerald-400 shrink-0">
                    {selectedInjectionBank === 'monipay' ? '₦60,000,000' : '$50,000'}
                  </span>
                </button>
              </div>
            </div>

            {/* Step 2: Select Payment Method */}
            <div className="space-y-1.5">
              <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">2. Select Payment Bank</label>
              
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedInjectionBank('polynational')}
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    selectedInjectionBank === 'polynational' 
                      ? 'bg-indigo-600 border-indigo-400 text-white' 
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="text-[10px] font-bold block">Polynational</span>
                  <span className="text-[8px] font-mono text-slate-300">USD Wallet</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedInjectionBank('monipay')}
                  className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                    selectedInjectionBank === 'monipay' 
                      ? 'bg-emerald-600 border-emerald-400 text-white' 
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="text-[10px] font-bold block">MoniPay</span>
                  <span className="text-[8px] font-mono text-slate-300">NGN ₦ Wallet</span>
                </button>
              </div>
            </div>

            {/* Confirm Payment Action Button */}
            <button
              type="button"
              onClick={handleConfirmInjectionPayment}
              disabled={injectionProcessing}
              className="w-full py-2.5 bg-gradient-to-r from-emerald-500 via-indigo-600 to-purple-600 hover:from-emerald-400 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-lg active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {injectionProcessing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Authorizing Property Injection Fee (3s)...
                </>
              ) : (
                <>
                  <Building className="w-3.5 h-3.5" /> Pay Injection Fee ({selectedInjectionBank === 'monipay' ? (selectedInjectionType === 'standard' ? '₦1,000,000' : '₦60,000,000') : (selectedInjectionType === 'standard' ? '$1,000' : '$50,000')})
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 5: PROPERTY DETAILS & 5-IMAGE CAROUSEL */}
      {/* ==================================================== */}
      {selectedProperty && (
        <div className="absolute inset-0 bg-slate-950 z-50 flex flex-col font-sans text-left overflow-y-auto animate-fadeIn" id="property_details_modal">
          
          {/* Modal Top Header Bar */}
          <div className="p-3 bg-slate-900 border-b border-slate-800 flex justify-between items-center sticky top-0 z-20 backdrop-blur-md">
            <button
              onClick={() => setSelectedProperty(null)}
              className="text-xs font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Back to Feed
            </button>
            <span className="text-xs font-black text-indigo-400">{formatPropertyPrice(selectedProperty)}</span>
          </div>

          {/* HORIZONTAL FLEX CAROUSEL WITH PAGINATION DOTS (STRICT REQUIREMENT) */}
          <div className="relative w-full h-56 bg-black shrink-0 overflow-hidden" id="property_image_carousel">
            {selectedProperty.images && selectedProperty.images.length > 0 ? (
              <img
                src={selectedProperty.images[carouselIndex] || selectedProperty.images[0]}
                alt={`Property view ${carouselIndex + 1}`}
                className="w-full h-full object-cover transition duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                No image available
              </div>
            )}

            {/* Carousel Prev / Next Overlay Buttons */}
            {selectedProperty.images && selectedProperty.images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setCarouselIndex(prev => prev === 0 ? selectedProperty.images.length - 1 : prev - 1)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center border border-white/20 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setCarouselIndex(prev => (prev + 1) % selectedProperty.images.length)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center border border-white/20 transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* PAGINATION DOTS (e.g., Image 1 of 5) */}
                <div className="absolute bottom-2 inset-x-0 flex flex-col items-center gap-1 z-10">
                  <span className="text-[8px] font-mono font-extrabold bg-black/75 text-white px-2 py-0.5 rounded-full border border-white/10">
                    Photo {carouselIndex + 1} of {selectedProperty.images.length}
                  </span>
                  
                  <div className="flex gap-1">
                    {selectedProperty.images.map((_, dotIdx) => (
                      <button
                        key={dotIdx}
                        onClick={() => setCarouselIndex(dotIdx)}
                        className={`w-2 h-2 rounded-full transition-all cursor-pointer ${
                          dotIdx === carouselIndex ? 'bg-indigo-400 w-4' : 'bg-white/40'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Details Content Body */}
          <div className="p-4 space-y-4 flex-1">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[8px] font-extrabold uppercase tracking-widest text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                  Verified Property Listing
                </span>
                {selectedProperty.hasTenant && (
                  <span className="text-[8px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Guaranteed Tenant Active
                  </span>
                )}
              </div>
              <h2 className="text-base font-black text-slate-100 mt-1">{selectedProperty.title}</h2>
              <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-rose-400" /> {selectedProperty.location}
              </p>
            </div>

            {/* Spec Highlights */}
            <div className="grid grid-cols-3 gap-2 py-2 border-y border-slate-800 text-center font-bold">
              <div className="p-2 bg-slate-900 rounded-xl">
                <span className="text-[8px] text-slate-500 block uppercase">Type</span>
                <span className="text-xs text-slate-200 uppercase">{selectedProperty.propertyType === 'apartment' ? 'Apartment (Rent)' : 'Real Estate (Sale)'}</span>
              </div>
              <div className="p-2 bg-slate-900 rounded-xl">
                <span className="text-[8px] text-slate-500 block uppercase">Bedrooms</span>
                <span className="text-xs text-slate-200">{selectedProperty.bedrooms || 3} Beds</span>
              </div>
              <div className="p-2 bg-slate-900 rounded-xl">
                <span className="text-[8px] text-slate-500 block uppercase">Price</span>
                <span className="text-xs text-indigo-400 font-mono">{formatPropertyPrice(selectedProperty)}</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-extrabold text-slate-300 uppercase tracking-wider mb-1">Property Description</h4>
              <p className="text-xs text-slate-400 leading-relaxed bg-slate-900 p-3 rounded-2xl border border-slate-800">
                {selectedProperty.description}
              </p>
            </div>

            {selectedProperty.hasTenant && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-2xl text-left space-y-1">
                <h4 className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" /> Guaranteed Tenant Active
                </h4>
                <p className="text-[9.5px] text-slate-300">
                  This property is currently occupied by a verified tenant producing automated rental income ({selectedProperty.tenantIncomeRate || '+$3,500/mo'}).
                </p>
              </div>
            )}

            {/* Buy / Rent P2P Action Button inside Details Modal */}
            <div className="pt-2">
              {(selectedProperty.isPurchased || selectedProperty.isRented) ? (
                <div className="bg-slate-900 border border-slate-700 p-3 rounded-2xl text-center space-y-1">
                  <span className="text-xs font-black font-mono text-amber-400 uppercase tracking-widest block">
                    {selectedProperty.isRented ? 'PROPERTY RENTED' : 'PROPERTY PURCHASED'}
                  </span>
                  <p className="text-[9px] text-slate-400">This property is currently off the market.</p>
                </div>
              ) : (selectedProperty.ownerId === 'user_me' && selectedProperty.injectionType === 'premium') ? (
                <button
                  disabled
                  className="w-full py-3 bg-slate-800 text-slate-500 border border-slate-700/60 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-not-allowed flex items-center justify-center gap-1.5 opacity-60"
                >
                  <Lock className="w-4 h-4" /> YOUR PREMIUM LISTING
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveCheckoutProperty(selectedProperty)}
                  className="w-full py-3 bg-gradient-to-r from-emerald-500 via-indigo-600 to-purple-600 hover:from-emerald-400 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-xl active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <CreditCard className="w-4 h-4" /> {selectedProperty.propertyType === 'apartment' ? 'Rent Apartment' : 'Buy Property'} ({formatPropertyPrice(selectedProperty)})
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 6: MANDATORY SELLER P2P BANKING SETUP MODAL */}
      {/* ==================================================== */}
      {isSellerBankModalOpen && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-left animate-fadeIn overflow-y-auto">
          <div className="bg-slate-900 border border-indigo-500/50 w-full max-w-sm rounded-2xl p-4 space-y-3 shadow-2xl my-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-indigo-400" />
                <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider">Seller P2P Payout Account</h3>
              </div>
              <button onClick={() => setIsSellerBankModalOpen(false)} className="text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-1">
              <div className="flex justify-between items-center text-[9.5px]">
                <span className="text-slate-400 font-bold uppercase">Listing Title:</span>
                <span className="text-slate-100 font-bold">{propTitle || 'Property'}</span>
              </div>
              <div className="flex justify-between items-center text-[9.5px]">
                <span className="text-slate-400 font-bold uppercase">Designated Currency:</span>
                <span className={`font-mono font-black px-2 py-0.5 rounded text-[9px] ${
                  propCurrency === 'NGN' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                }`}>
                  {propCurrency} ({propCurrency === 'NGN' ? '₦ - Requires MoniPay / NGN Bank' : '$ - Requires Polynational / USD Bank'})
                </span>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="flex gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setSellerBankName('MoniPay Bank');
                  setSellerAccountNumber('0123456789');
                  setSellerAccountName('MoniPay Landlord Escrow');
                  setSellerBankError(null);
                }}
                className="flex-1 py-1 px-2 bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 rounded-lg text-[8.5px] font-bold text-center transition cursor-pointer"
              >
                Preset: MoniPay NGN
              </button>
              <button
                type="button"
                onClick={() => {
                  setSellerBankName('Polynational Bank');
                  setSellerAccountNumber('9876543210');
                  setSellerAccountName('Polynational Landlord Escrow');
                  setSellerBankError(null);
                }}
                className="flex-1 py-1 px-2 bg-sky-950/60 hover:bg-sky-900/60 border border-sky-500/30 text-sky-300 rounded-lg text-[8.5px] font-bold text-center transition cursor-pointer"
              >
                Preset: Polynational USD
              </button>
            </div>

            {sellerBankError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/40 rounded-xl text-[9px] font-bold text-rose-400 leading-normal">
                ⚠️ {sellerBankError}
              </div>
            )}

            <form onSubmit={handleConfirmSellerBankSubmit} className="space-y-2.5 pt-1">
              <div>
                <label className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest block mb-0.5">Bank Name</label>
                <input
                  type="text"
                  required
                  value={sellerBankName}
                  onChange={(e) => setSellerBankName(e.target.value)}
                  placeholder="e.g. MoniPay Bank, Polynational Bank, Chase, GTBank"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest block mb-0.5">Account Number</label>
                <input
                  type="text"
                  required
                  value={sellerAccountNumber}
                  onChange={(e) => setSellerAccountNumber(e.target.value)}
                  placeholder="e.g. 0123456789"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-mono font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest block mb-0.5">Account Name (Recipient Name)</label>
                <input
                  type="text"
                  required
                  value={sellerAccountName}
                  onChange={(e) => setSellerAccountName(e.target.value)}
                  placeholder="e.g. Edward Azubuike"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-bold text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Save Banking Details & Continue to Injection
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 7: BUYER P2P PAYMENT REQUIRED CHECKOUT MODAL */}
      {/* ==================================================== */}
      {activeCheckoutProperty && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-left animate-fadeIn overflow-y-auto">
          <div className="bg-slate-900 border border-emerald-500/50 w-full max-w-sm rounded-2xl p-4 space-y-3 shadow-2xl my-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider">
                  {activeCheckoutProperty.propertyType === 'apartment' ? 'Rent Payment Required' : 'Purchase Payment Required'}
                </h3>
              </div>
              <button onClick={() => setActiveCheckoutProperty(null)} className="text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex justify-between items-center">
              <div>
                <h4 className="text-xs font-black text-slate-100">{activeCheckoutProperty.title}</h4>
                <p className="text-[9px] text-slate-400">{activeCheckoutProperty.location}</p>
              </div>
              <span className="text-xs font-mono font-black text-emerald-400">{formatPropertyPrice(activeCheckoutProperty)}</span>
            </div>

            <div className="bg-amber-500/10 border border-amber-500/30 p-2.5 rounded-xl text-[9.5px] text-amber-300 space-y-1">
              <p className="font-extrabold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" /> Manual Payment Instructions:
              </p>
              <p className="text-[9px] text-slate-300 leading-normal">
                Transfer the exact amount below via <strong>MoniPay Bank</strong> or <strong>Polynational Banking</strong>. You can switch apps freely; this checkout screen will wait for your return.
              </p>
            </div>

            {/* Seller Banking Details Box */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2 text-[10px] font-mono">
              <div className="flex justify-between items-center border-b border-slate-800/80 pb-1.5">
                <span className="text-slate-500">Bank Name:</span>
                <span className="text-slate-100 font-bold">
                  {activeCheckoutProperty.sellerBankName || (activeCheckoutProperty.currency === 'NGN' ? 'MoniPay Bank' : 'Polynational Bank')}
                </span>
              </div>

              <div className="flex justify-between items-center border-b border-slate-800/80 pb-1.5 gap-2">
                <span className="text-slate-500 shrink-0">Account Number:</span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-emerald-400 font-bold font-mono select-all truncate">
                    {activeCheckoutProperty.sellerAccountNumber || '0987654321'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(activeCheckoutProperty.sellerAccountNumber || '0987654321', 'acctNum')}
                    className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white transition text-[8.5px] font-sans font-bold flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                    title="Copy Account Number"
                  >
                    {copiedField === 'acctNum' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-extrabold">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-indigo-400" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center border-b border-slate-800/80 pb-1.5 gap-2">
                <span className="text-slate-500 shrink-0">Account Name:</span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-slate-200 font-bold font-sans select-all truncate">
                    {activeCheckoutProperty.sellerAccountName || 'Skyline Realty Escrow'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText(activeCheckoutProperty.sellerAccountName || 'Skyline Realty Escrow', 'acctName')}
                    className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white transition text-[8.5px] font-sans font-bold flex items-center gap-1 cursor-pointer shrink-0 active:scale-95"
                    title="Copy Account Name"
                  >
                    {copiedField === 'acctName' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-extrabold">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-indigo-400" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-0.5">
                <span className="text-slate-500">{activeCheckoutProperty.propertyType === 'apartment' ? 'Rent Price:' : 'Required Price:'}</span>
                <span className="text-emerald-400 font-extrabold">{formatPropertyPrice(activeCheckoutProperty)}</span>
              </div>
            </div>

            {/* Primary Action Button: "I Have Paid / Verify" */}
            <button
              type="button"
              onClick={handleVerifyPayment}
              className="w-full py-2.5 bg-gradient-to-r from-emerald-500 via-indigo-600 to-purple-600 hover:from-emerald-400 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-lg active:scale-95 flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" /> I Have Paid / Verify Payment
            </button>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 8: VERIFICATION FAILED HARD ERROR MODAL */}
      {/* ==================================================== */}
      {verificationError && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-left animate-fadeIn">
          <div className="bg-slate-900 border border-rose-500/50 w-full max-w-sm rounded-2xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
              <div className="w-8 h-8 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/40">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-black text-rose-400 uppercase tracking-wider">{verificationError.title}</h3>
                <p className="text-[9px] text-slate-400">P2P Ledger Cross-Reference Mismatch</p>
              </div>
            </div>

            <p className="text-[10px] text-slate-300 leading-normal bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-xl font-medium">
              {verificationError.message}
            </p>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-[9px] font-mono space-y-1 text-slate-400">
              <div className="flex justify-between">
                <span>Expected Account:</span>
                <span className="text-slate-200 font-bold">{verificationError.requiredAccount}</span>
              </div>
              <div className="flex justify-between">
                <span>Expected Name:</span>
                <span className="text-slate-200 font-bold">{verificationError.requiredName}</span>
              </div>
              <div className="flex justify-between">
                <span>Expected Amount:</span>
                <span className="text-amber-400 font-bold">{verificationError.requiredAmount}</span>
              </div>
              {verificationError.actualFound && (
                <div className="flex justify-between border-t border-slate-800 pt-1 text-rose-400 font-bold">
                  <span>Last Outbound Found:</span>
                  <span>{verificationError.actualFound}</span>
                </div>
              )}
            </div>

            <button
              onClick={() => setVerificationError(null)}
              className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer active:scale-95"
            >
              Dismiss & Try Again
            </button>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 9: VERIFICATION SUCCESS & ASSET TRANSFER MODAL */}
      {/* ==================================================== */}
      {verificationSuccess && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-center animate-fadeIn">
          <div className="bg-slate-900 border border-emerald-500/50 w-full max-w-xs rounded-2xl p-4 space-y-3 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[8px] font-extrabold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                Payment Verified & Asset Transferred
              </span>
              <h3 className="text-sm font-black text-slate-100 mt-1.5">{verificationSuccess.title}</h3>
              <p className="text-[10px] font-mono text-emerald-400 mt-0.5">{verificationSuccess.amountStr}</p>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-[9px] font-mono text-slate-300 space-y-1 text-left">
              <div className="flex justify-between">
                <span className="text-slate-500">Destination Folder:</span>
                <span className="text-indigo-400 font-bold">{verificationSuccess.folder}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ownership Status:</span>
                <span className="text-emerald-400 font-bold">{verificationSuccess.isRented ? 'Rented (30-day Timer)' : 'Purchased (Permanent)'}</span>
              </div>
            </div>

            <button
              onClick={() => setVerificationSuccess(null)}
              className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer active:scale-95"
            >
              Done / View in Storage App
            </button>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 10: USER PROPERTY DELETE CONFIRMATION MODAL */}
      {/* ==================================================== */}
      {showUserDeleteConfirm && propertyToDelete && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-left animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl p-4 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <Trash2 className="w-4 h-4 text-rose-400" />
                <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider">Delete Your Listing</h3>
              </div>
              <button onClick={() => { setShowUserDeleteConfirm(false); setPropertyToDelete(null); }} className="text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center gap-2.5">
              <img
                src={(propertyToDelete.images && propertyToDelete.images[0]) || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=200'}
                alt={propertyToDelete.title}
                className="w-10 h-10 object-cover rounded-lg shrink-0 border border-slate-800"
              />
              <div className="min-w-0">
                <h4 className="text-xs font-black text-slate-100 truncate">{propertyToDelete.title}</h4>
                <p className="text-[9px] text-slate-400 truncate">{propertyToDelete.location}</p>
                <span className="text-[10px] font-mono font-bold text-emerald-400">{formatPropertyPrice(propertyToDelete)}</span>
              </div>
            </div>

            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs font-medium text-rose-300 leading-normal">
              Are you sure you want to delete your listing? This cannot be undone.
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => { setShowUserDeleteConfirm(false); setPropertyToDelete(null); }}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmUserPropertyDelete}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 11: SYSTEM PROPERTY DEMOLITION FEE PAYMENT MODAL */}
      {/* ==================================================== */}
      {showDemolitionModal && propertyToDelete && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-left animate-fadeIn">
          <div className="bg-slate-900 border border-amber-500/40 w-full max-w-sm rounded-2xl p-4 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <Trash2 className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-black text-amber-400 uppercase tracking-wider">Demolition Fee Required</h3>
              </div>
              <button onClick={() => { setShowDemolitionModal(false); setPropertyToDelete(null); }} className="text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center gap-2.5">
              <img
                src={(propertyToDelete.images && propertyToDelete.images[0]) || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=200'}
                alt={propertyToDelete.title}
                className="w-10 h-10 object-cover rounded-lg shrink-0 border border-slate-800"
              />
              <div className="min-w-0">
                <h4 className="text-xs font-black text-slate-100 truncate">{propertyToDelete.title}</h4>
                <p className="text-[9px] text-slate-400 truncate">{propertyToDelete.location}</p>
                <span className="text-[10px] font-mono font-bold text-amber-400">System Property</span>
              </div>
            </div>

            <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-[10px] text-amber-300 space-y-1">
              <p className="font-extrabold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" /> System Listing Demolition:
              </p>
              <p className="text-[9.5px] text-slate-300 leading-normal">
                To remove a public system property from the global market, you must pay a demolition fee.
              </p>
            </div>

            {demolitionError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/40 rounded-xl text-[9.5px] font-bold text-rose-400 leading-normal flex items-center gap-1.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{demolitionError}</span>
              </div>
            )}

            {/* Select Bank Payment Method */}
            <div>
              <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
                Select Demolition Payment Account
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { setDemolitionBank('monipay'); setDemolitionError(null); }}
                  className={`p-2 rounded-xl text-left transition cursor-pointer ${
                    demolitionBank === 'monipay'
                      ? 'bg-emerald-950 border-2 border-emerald-400 text-white'
                      : 'bg-slate-950 border border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="text-[10px] font-black block">MoniPay Bank</span>
                  <span className="text-[9px] font-mono text-emerald-400 font-extrabold">₦10,000 Fee</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setDemolitionBank('polynational'); setDemolitionError(null); }}
                  className={`p-2 rounded-xl text-left transition cursor-pointer ${
                    demolitionBank === 'polynational'
                      ? 'bg-sky-950 border-2 border-sky-400 text-white'
                      : 'bg-slate-950 border border-slate-800 text-slate-400'
                  }`}
                >
                  <span className="text-[10px] font-black block">Polynational</span>
                  <span className="text-[9px] font-mono text-sky-400 font-extrabold">$10.00 Fee</span>
                </button>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => { setShowDemolitionModal(false); setPropertyToDelete(null); }}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePayDemolitionFeeAndDelete}
                className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1"
              >
                <CreditCard className="w-3.5 h-3.5" /> Pay Fee & Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 8: JOB APPLICATION FORM PURCHASE MODAL */}
      {/* ==================================================== */}
      {applyingJob && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-left animate-fadeIn overflow-y-auto">
          <div className="bg-slate-900 border border-amber-500/50 w-full max-w-sm rounded-2xl p-4 space-y-3 shadow-2xl my-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider">
                  Job Application Registry
                </h3>
              </div>
              <button onClick={() => setApplyingJob(null)} className="text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const isSpecialApp = applyingJob.type === 'special' || !!applyingJob.requiredSkillId;
              const specialFeeUSD = applyingJob.specialApplicationFeeUSD || 100000;
              const appFeeUSD = isSpecialApp ? specialFeeUSD : applyingJob.numericAmount * 0.5;
              const appFeeNGN = isSpecialApp ? specialFeeUSD * 1000 : (applyingJob.currency === 'NGN' ? applyingJob.numericAmount : applyingJob.numericAmount * 1000) * 0.5;

              return (
                <>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex justify-between items-center">
                    <div>
                      <h4 className="text-xs font-black text-slate-100">{applyingJob.title}</h4>
                      <p className="text-[9px] text-slate-400 font-medium">Monthly Salary: {applyingJob.paymentRate}</p>
                    </div>
                    <span className="text-xs font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-1 rounded-lg border border-amber-500/20">
                      Fee: ${appFeeUSD.toLocaleString()}
                    </span>
                  </div>

                  <div className="bg-amber-500/10 border border-amber-500/30 p-2.5 rounded-xl text-[9.5px] text-amber-300 space-y-1">
                    <p className="font-extrabold flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" /> Application & Campaign Terms:
                    </p>
                    <p className="text-[9px] text-slate-300 leading-normal">
                      {isSpecialApp ? (
                        <>Special Career Instant Hire: Payment of the <strong>${appFeeUSD.toLocaleString()}</strong> fee (or ₦{appFeeNGN.toLocaleString()}) will <strong>instantly hire</strong> you for this career bypassing the 24-hour verification queue!</>
                      ) : applyingJob.isPresident || applyingJob.id === 'job_high_5' || applyingJob.title.toLowerCase().includes('president') ? (
                        <>A campaign fee of <strong>$50,000</strong> (50% of rate) will be deducted immediately. When the <strong>24-hour election window</strong> closes, the resolution draw will select 1 winner from all candidates in the campaign pool. Unsuccessful candidates do not receive refunds.</>
                      ) : (
                        <>An application fee equal to <strong>50% of the monthly rate</strong> (${appFeeUSD.toLocaleString()}) will be deducted from your bank. Once paid, a <strong>24-hour verification timer</strong> will begin before your position is officially awarded.</>
                      )}
                    </p>
                  </div>

                  {appFeeErrorModal && (
                    <div className="p-2.5 bg-rose-500/10 border border-rose-500/40 rounded-xl text-[9.5px] font-bold text-rose-400 leading-normal flex items-center gap-1.5 animate-fadeIn">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                      <span>{appFeeErrorModal}</span>
                    </div>
                  )}

                  {/* Select Bank Payment Method */}
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
                      Select Account For Fee Deduction
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => { setAppPaymentBank('monipay'); setAppFeeErrorModal(null); }}
                        className={`p-2 rounded-xl text-left transition cursor-pointer ${
                          appPaymentBank === 'monipay'
                            ? 'bg-emerald-950 border-2 border-emerald-400 text-white'
                            : 'bg-slate-950 border border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="text-[10px] font-black block">MoniPay Bank</span>
                        <span className="text-[9px] font-mono text-emerald-400 font-extrabold">₦{appFeeNGN.toLocaleString()}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setAppPaymentBank('polynational'); setAppFeeErrorModal(null); }}
                        className={`p-2 rounded-xl text-left transition cursor-pointer ${
                          appPaymentBank === 'polynational'
                            ? 'bg-sky-950 border-2 border-sky-400 text-white'
                            : 'bg-slate-950 border border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="text-[10px] font-black block">Polynational</span>
                        <span className="text-[9px] font-mono text-sky-400 font-extrabold">${appFeeUSD.toLocaleString()}</span>
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingApp}
                onClick={handleConfirmPurchaseApplication}
                className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1 disabled:opacity-50"
              >
                {isSubmittingApp ? (
                  <>
                    <Clock className="w-3.5 h-3.5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-3.5 h-3.5" /> {applyingJob?.type === 'special' ? 'Pay Fee & Get Hired' : 'Pay Fee & Apply'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: RESIGN / QUIT JOB CONFIRMATION MODAL */}
      {/* ==================================================== */}
      {showResignModal && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-left animate-fadeIn">
          <div className="bg-slate-900 border border-rose-500/40 w-full max-w-sm rounded-2xl p-4 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-rose-400" />
                <h3 className="text-xs font-black text-rose-400 uppercase tracking-wider">Resign From Position</h3>
              </div>
              <button onClick={() => setShowResignModal(false)} className="text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs font-semibold text-slate-200 leading-normal bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl">
              Are you sure you want to resign from your current position? You will vacate this role immediately and can apply for new listings.
            </p>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowResignModal(false)}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResign}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                Confirm Resign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: REPLACE CURRENT POSITION CONFIRMATION MODAL */}
      {/* ==================================================== */}
      {replacePositionModalJob && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 text-left animate-fadeIn overflow-y-auto">
          <div className="bg-slate-900 border border-amber-500/50 w-full max-w-sm rounded-2xl p-4 space-y-3 shadow-2xl my-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider">Replace Current Position?</h3>
              </div>
              <button onClick={() => setReplacePositionModalJob(null)} className="text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs font-medium text-amber-200 leading-normal">
              You are currently employed as <strong>{
                applications.find(a => a.userId === 'user_me' && (a.status === 'awarded' || a.status === 'verifying'))?.jobTitle || 'a job'
              }</strong>. Applying for <strong>{replacePositionModalJob.title}</strong> will automatically terminate your current position. Do you want to proceed?
            </div>

            {(() => {
              const isSpecialApp = replacePositionModalJob.type === 'special' || !!replacePositionModalJob.requiredSkillId;
              const specialFeeUSD = replacePositionModalJob.specialApplicationFeeUSD || 100000;
              const appFeeUSD = isSpecialApp ? specialFeeUSD : replacePositionModalJob.numericAmount * 0.5;
              const appFeeNGN = isSpecialApp ? specialFeeUSD * 1000 : (replacePositionModalJob.currency === 'NGN' ? replacePositionModalJob.numericAmount : replacePositionModalJob.numericAmount * 1000) * 0.5;

              return (
                <>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex justify-between items-center">
                    <div>
                      <h4 className="text-xs font-black text-slate-100">{replacePositionModalJob.title}</h4>
                      <p className="text-[9px] text-slate-400 font-medium">Monthly Salary: {replacePositionModalJob.paymentRate}</p>
                    </div>
                    <span className="text-xs font-mono font-black text-amber-400 bg-amber-500/10 px-2 py-1 rounded-lg border border-amber-500/20">
                      Fee: ${appFeeUSD.toLocaleString()}
                    </span>
                  </div>

                  {replaceFeeError && (
                    <div className="p-2.5 bg-rose-500/10 border border-rose-500/40 rounded-xl text-[9.5px] font-bold text-rose-400 leading-normal flex items-center gap-1.5 animate-fadeIn">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                      <span>{replaceFeeError}</span>
                    </div>
                  )}

                  {/* Select Bank Payment Account */}
                  <div>
                    <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
                      Select Account For Fee Deduction
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => { setReplacePaymentBank('monipay'); setReplaceFeeError(null); }}
                        className={`p-2 rounded-xl text-left transition cursor-pointer ${
                          replacePaymentBank === 'monipay'
                            ? 'bg-emerald-950 border-2 border-emerald-400 text-white'
                            : 'bg-slate-950 border border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="text-[10px] font-black block">MoniPay Bank</span>
                        <span className="text-[9px] font-mono text-emerald-400 font-extrabold">₦{appFeeNGN.toLocaleString()}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setReplacePaymentBank('polynational'); setReplaceFeeError(null); }}
                        className={`p-2 rounded-xl text-left transition cursor-pointer ${
                          replacePaymentBank === 'polynational'
                            ? 'bg-sky-950 border-2 border-sky-400 text-white'
                            : 'bg-slate-950 border border-slate-800 text-slate-400'
                        }`}
                      >
                        <span className="text-[10px] font-black block">Polynational</span>
                        <span className="text-[9px] font-mono text-sky-400 font-extrabold">${appFeeUSD.toLocaleString()}</span>
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReplacePositionModalJob(null)}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingReplacement}
                onClick={handleConfirmTerminateAndApply}
                className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-1 disabled:opacity-50"
              >
                {isSubmittingReplacement ? (
                  <>
                    <Clock className="w-3.5 h-3.5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Briefcase className="w-3.5 h-3.5" /> {replacePositionModalJob?.type === 'special' ? 'Terminate & Get Hired' : 'Terminate & Apply'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* 30-SECOND SPECIAL CAREER MINIGAME MODAL    */}
      {/* ========================================== */}
      {minigameStep !== 'closed' && activeMinigameJob && (() => {
        const specConfig = getSpecialCareerConfig(activeMinigameJob);
        const isNGN = activeMinigameJob.currency === 'NGN' || jobCurrencyTab === 'NGN';
        const unitEarningsStr = isNGN ? '₦20,000,000' : '$20,000';
        const currentEarningsStr = isNGN 
          ? `₦${(minigameCompletions * 20000000).toLocaleString()}` 
          : `$${(minigameCompletions * 20000).toLocaleString()}`;

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 animate-fadeIn">
            <div className="bg-slate-900 border-2 border-amber-500/40 w-full max-w-lg rounded-2xl p-5 shadow-2xl relative text-left overflow-hidden flex flex-col gap-4 max-h-[90vh]">
              
              {/* Glow Header Accent */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600" />

              {/* Modal Top Title Bar */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center font-black shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-100 flex items-center gap-1.5">
                      <span>{activeMinigameJob.title}</span>
                      <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                        Special Shift
                      </span>
                    </h3>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Action: <strong className="text-amber-400">{specConfig.actionButtonText}</strong>
                    </p>
                  </div>
                </div>

                {minigameStep === 'instruction' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMinigameStep('closed');
                      setActiveMinigameJob(null);
                    }}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* STEP 1: INSTRUCTION MODAL */}
              {minigameStep === 'instruction' && (
                <div className="space-y-4 py-2">
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-center space-y-2">
                    <div className="inline-flex p-2 bg-amber-500/20 rounded-full text-amber-400 mb-1">
                      <Clock className="w-6 h-6 animate-pulse" />
                    </div>
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
                      30-Second Task Minigame Challenge
                    </h4>
                    <p className="text-xs text-slate-200 font-medium leading-relaxed">
                      You have <strong>30 seconds</strong> to complete as many tasks as possible (Max 5). Each completion earns <strong>{unitEarningsStr}</strong>. Click <strong>START</strong> to begin.
                    </p>
                  </div>

                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2 text-[11px]">
                    <span className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400 block">
                      Required Input Fields Per Task:
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-slate-300 font-semibold">
                      {specConfig.fields.map((fName, idx) => (
                        <div key={idx} className="bg-slate-900 border border-slate-800 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-[10px]">
                          <span className="w-4 h-4 rounded bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-[9px]">
                            {idx + 1}
                          </span>
                          <span>{fName}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleStartMinigame}
                    className="w-full py-3 bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 text-slate-950 font-black text-sm uppercase tracking-wider rounded-xl cursor-pointer shadow-lg transition active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" /> START MINIGAME
                  </button>
                </div>
              )}

              {/* STEP 2: ACTIVE MINIGAME PLAYING */}
              {minigameStep === 'playing' && (
                <form onSubmit={handleSubmitMinigameTask} className="space-y-4">
                  {/* Top Bar Stats */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl">
                      <span className="text-[8px] uppercase tracking-wider font-bold text-slate-400 block">Time Left</span>
                      <span className={`text-base font-mono font-black ${minigameTimeLeft <= 5 ? 'text-rose-400 animate-pulse' : 'text-amber-400'}`}>
                        {minigameTimeLeft}s
                      </span>
                    </div>

                    <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl">
                      <span className="text-[8px] uppercase tracking-wider font-bold text-slate-400 block">Completed</span>
                      <span className="text-base font-mono font-black text-emerald-400">
                        {minigameCompletions} / 5
                      </span>
                    </div>

                    <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl">
                      <span className="text-[8px] uppercase tracking-wider font-bold text-slate-400 block">Earned</span>
                      <span className="text-xs font-mono font-black text-sky-400 leading-normal block mt-1">
                        {currentEarningsStr}
                      </span>
                    </div>
                  </div>

                  {/* Time Bar */}
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                    <div 
                      className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-1000 ease-linear"
                      style={{ width: `${(minigameTimeLeft / 30) * 100}%` }}
                    />
                  </div>

                  {/* Input Fields */}
                  <div className="space-y-2.5">
                    <label className="text-[9px] font-black uppercase tracking-widest text-amber-300 flex items-center justify-between">
                      <span>Task #{minigameCompletions + 1} Configuration</span>
                      <span className="text-slate-500 text-[8px]">All 4 fields required</span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {specConfig.fields.map((fieldName, idx) => (
                        <div key={idx} className="space-y-1">
                          <label className="text-[8.5px] font-bold text-slate-400 block">
                            {fieldName} <span className="text-rose-400">*</span>
                          </label>
                          <input
                            type="text"
                            value={minigameFields[idx]}
                            onChange={(e) => {
                              const val = e.target.value;
                              setMinigameFields(prev => {
                                const copy = [...prev] as [string, string, string, string];
                                copy[idx] = val;
                                return copy;
                              });
                            }}
                            placeholder={`Type ${fieldName}...`}
                            className="w-full bg-slate-950 border border-slate-800 focus:border-amber-400 text-slate-100 rounded-xl px-3 py-1.5 text-xs outline-none transition"
                            autoFocus={idx === 0}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Submit Task Button */}
                  <button
                    type="submit"
                    disabled={!minigameFields.every(f => f.trim() !== '')}
                    className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg transition flex items-center justify-center gap-2 ${
                      minigameFields.every(f => f.trim() !== '')
                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-slate-950 cursor-pointer active:scale-95'
                        : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Submit Task ({minigameCompletions + 1}/5)</span>
                  </button>
                </form>
              )}

            </div>
          </div>
        );
      })()}

    </div>
  );
};
