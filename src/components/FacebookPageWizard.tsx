import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  Search,
  CheckCircle2,
  Camera,
  Briefcase,
  Sparkles,
  Loader2,
  Flag,
  AlertCircle,
} from 'lucide-react';
import {
  FacebookAccount,
  FacebookPage,
  FacebookPageType,
  MAX_PAGES_PER_ACCOUNT,
  createFacebookPageForAccount,
  updateFacebookAccount,
} from '../lib/facebook';
import { saveFacebookPageAvatar, saveFacebookPageCover } from '../lib/facebookDb';

interface FacebookPageWizardProps {
  account: FacebookAccount;
  isDark: boolean;
  onClose: () => void;
  onPageCreated: (updatedAccount: FacebookAccount, createdPage: FacebookPage) => void;
}

type WizardStep = 'intro' | 'name' | 'category' | 'loading' | 'type' | 'created';

const POPULAR_CATEGORIES = [
  'Personal blog',
  'Product/service',
  'Art',
  'Musician/band',
  'Digital creator',
  'Clothing (Brand)',
  'Health/beauty',
  'Restaurant',
  'Gaming video creator',
  'Shopping & retail',
  'Real estate',
  'Media/news company',
];

export const FacebookPageWizard: React.FC<FacebookPageWizardProps> = ({
  account,
  isDark,
  onClose,
  onPageCreated,
}) => {
  const [step, setStep] = useState<WizardStep>('intro');
  const [pageName, setPageName] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingSecondsLeft, setLoadingSecondsLeft] = useState(8);
  const [createdPage, setCreatedPage] = useState<FacebookPage | null>(null);
  const [latestAccount, setLatestAccount] = useState<FacebookAccount>(account);

  // Customize step state (after created)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [pageBio, setPageBio] = useState('');

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const atPageLimit = account.pages.length >= MAX_PAGES_PER_ACCOUNT;

  // Exact 8-second creation loading timer
  useEffect(() => {
    if (step !== 'loading') return;
    setLoadingSecondsLeft(8);
    const interval = setInterval(() => {
      setLoadingSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    const timer = setTimeout(() => {
      clearInterval(interval);
      setStep('type');
    }, 8000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [step]);

  const handleSelectPageType = (pageType: FacebookPageType) => {
    const res = createFacebookPageForAccount(account.id, {
      name: pageName.trim(),
      category: selectedCategory || categorySearch.trim() || 'Digital creator',
      pageType,
    });
    if (!res.ok) {
      setErrorMsg('error' in res ? res.error : 'Unable to create Page.');
      return;
    }
    setCreatedPage(res.page);
    setLatestAccount(res.account);
    setStep('created');
  };

  const handleUploadPageAvatar = async (file: File | undefined) => {
    if (!file || !createdPage) return;
    try {
      const url = await saveFacebookPageAvatar(createdPage.id, file);
      setAvatarPreview(url);
      const updated = updateFacebookAccount(account.id, (acc) => ({
        ...acc,
        pages: acc.pages.map((p) => (p.id === createdPage.id ? { ...p, hasAvatar: true } : p)),
      }));
      if (updated) {
        setLatestAccount(updated);
        const refreshed = updated.pages.find((p) => p.id === createdPage.id);
        if (refreshed) setCreatedPage(refreshed);
      }
    } catch {
      // ignore
    }
  };

  const handleUploadPageCover = async (file: File | undefined) => {
    if (!file || !createdPage) return;
    try {
      const url = await saveFacebookPageCover(createdPage.id, file);
      setCoverPreview(url);
      const updated = updateFacebookAccount(account.id, (acc) => ({
        ...acc,
        pages: acc.pages.map((p) => (p.id === createdPage.id ? { ...p, hasCover: true } : p)),
      }));
      if (updated) {
        setLatestAccount(updated);
        const refreshed = updated.pages.find((p) => p.id === createdPage.id);
        if (refreshed) setCreatedPage(refreshed);
      }
    } catch {
      // ignore
    }
  };

  const handleFinishCustomize = () => {
    if (!createdPage) {
      onClose();
      return;
    }
    let finalAccount = latestAccount;
    let finalPage = createdPage;
    if (pageBio.trim()) {
      const updated = updateFacebookAccount(account.id, (acc) => ({
        ...acc,
        pages: acc.pages.map((p) =>
          p.id === createdPage.id ? { ...p, bio: pageBio.trim() } : p
        ),
      }));
      if (updated) {
        finalAccount = updated;
        finalPage = updated.pages.find((p) => p.id === createdPage.id) || createdPage;
      }
    }
    onPageCreated(finalAccount, finalPage);
  };

  const filteredCategories = POPULAR_CATEGORIES.filter((c) =>
    !categorySearch.trim()
      ? true
      : c.toLowerCase().includes(categorySearch.trim().toLowerCase())
  );

  const bgClass = isDark ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-white text-[#050505]';
  const mutedClass = isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]';
  const inputBg = isDark
    ? 'bg-[#242526] border-[#3E4042] text-white placeholder-[#B0B3B8]'
    : 'bg-white border-[#CCD0D5] text-[#050505] placeholder-[#65676B]';

  return (
    <div
      id="fb_create_page_wizard"
      className={`absolute inset-0 z-50 flex flex-col pt-11 px-4 pb-6 overflow-y-auto ${bgClass}`}
    >
      {/* Top Navigation */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        {step !== 'loading' && step !== 'created' ? (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              if (step === 'intro') onClose();
              else if (step === 'name') setStep('intro');
              else if (step === 'category') setStep('name');
              else if (step === 'type') setStep('category');
            }}
            className="w-9 h-9 -ml-2 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Back"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        ) : (
          <div className="w-9" />
        )}
        <span className={`text-[13px] font-semibold ${mutedClass}`}>Create Page</span>
        <div className="w-9" />
      </div>

      {/* MAX 2 PAGES LIMIT GUARD */}
      {atPageLimit && step === 'intro' ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-3">
          <div className="w-16 h-16 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center mb-4">
            <AlertCircle className="w-9 h-9" />
          </div>
          <h2 className="text-[20px] font-extrabold">Page Limit Reached</h2>
          <p className={`text-[13.5px] mt-2 leading-relaxed ${mutedClass}`}>
            Each Facebook account can create up to <strong>{MAX_PAGES_PER_ACCOUNT} Pages</strong>. You currently have {account.pages.length} Pages linked to {account.fullName}.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] mt-6 rounded-full bg-[#1877F2] text-white font-semibold text-[14.5px] cursor-pointer"
          >
            Back to Menu
          </button>
        </div>
      ) : null}

      {/* STEP 1: INTRO */}
      {!atPageLimit && step === 'intro' && (
        <div className="flex-1 flex flex-col">
          <div className="w-16 h-16 rounded-2xl bg-[#1877F2]/15 text-[#1877F2] flex items-center justify-center mt-4 mb-4">
            <Flag className="w-8 h-8" />
          </div>
          <h1 className="text-[24px] font-extrabold tracking-tight leading-tight">
            Create your Page
          </h1>
          <p className={`text-[14px] mt-2 leading-relaxed ${mutedClass}`}>
            A Page is a space where people can publicly connect with your business, personal brand, or creator community.
          </p>

          <div
            className={`mt-5 p-3.5 rounded-2xl border space-y-2.5 text-[13px] ${
              isDark ? 'bg-[#242526] border-[#3E4042]' : 'bg-[#F0F2F5] border-transparent'
            }`}
          >
            <p className="font-semibold">
              Pages created on this account: {account.pages.length} / {MAX_PAGES_PER_ACCOUNT}
            </p>
            <p className={mutedClass}>
              You can manage your Page from the top menu switcher, customize its profile and cover photo, and publish posts.
            </p>
          </div>

          <button
            id="fb_page_wizard_start_btn"
            type="button"
            onClick={() => setStep('name')}
            className="w-full min-h-[46px] mt-auto rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] cursor-pointer"
          >
            Create a new Page
          </button>
        </div>
      )}

      {/* STEP 2: PAGE NAME */}
      {step === 'name' && (
        <div className="flex-1 flex flex-col">
          <h2 className="text-[22px] font-extrabold tracking-tight">
            What&apos;s the name of your Page?
          </h2>
          <p className={`text-[13.5px] mt-1.5 leading-snug ${mutedClass}`}>
            Use the name of your business, brand or organization, or a name that helps explain your Page.
          </p>

          <input
            id="fb_page_name_input"
            type="text"
            value={pageName}
            onChange={(e) => {
              setPageName(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="Page name"
            className={`w-full min-h-[48px] mt-5 px-3.5 rounded-xl border text-[15px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
          />

          {errorMsg && <p className="text-xs text-rose-500 font-medium mt-2">{errorMsg}</p>}

          <button
            id="fb_page_name_next_btn"
            type="button"
            onClick={() => {
              if (pageName.trim().length < 2) {
                setErrorMsg('Enter a Page name with at least 2 characters.');
                return;
              }
              setErrorMsg(null);
              setStep('category');
            }}
            className="w-full min-h-[46px] mt-6 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] cursor-pointer"
          >
            Next
          </button>
        </div>
      )}

      {/* STEP 3: CATEGORY (Matching User Screenshot 8) */}
      {step === 'category' && (
        <div className="flex-1 flex flex-col">
          <h2 className="text-[22px] font-extrabold tracking-tight leading-snug">
            What category best describes {pageName.trim()}?
          </h2>
          <p className={`text-[13.5px] mt-1.5 leading-snug ${mutedClass}`}>
            A category will help people find this Page in search results.
          </p>

          <div
            className={`mt-4 min-h-[46px] px-3.5 rounded-xl border flex items-center gap-2 ${inputBg}`}
          >
            <Search className={`w-4 h-4 shrink-0 ${mutedClass}`} />
            <input
              type="text"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              placeholder="Search for categories"
              className="flex-1 bg-transparent text-[14px] focus:outline-none"
            />
          </div>

          <p className="text-[13.5px] font-bold mt-4 mb-2.5">Popular categories</p>
          <div className="flex flex-wrap gap-2">
            {filteredCategories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setErrorMsg(null);
                  }}
                  className={`px-3.5 py-2 rounded-full text-[13px] font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#1877F2] text-white'
                      : isDark
                        ? 'bg-[#3A3B3C] text-[#E4E6EB]'
                        : 'bg-[#E4E6EB] text-[#050505]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {errorMsg && <p className="text-xs text-rose-500 font-medium mt-3">{errorMsg}</p>}

          <button
            id="fb_page_create_btn"
            type="button"
            onClick={() => {
              if (!selectedCategory && !categorySearch.trim()) {
                setErrorMsg('Select a category for your Page.');
                return;
              }
              if (!selectedCategory && categorySearch.trim()) {
                setSelectedCategory(categorySearch.trim());
              }
              setErrorMsg(null);
              setStep('loading');
            }}
            className={`w-full min-h-[46px] mt-auto pt-0 rounded-full font-semibold text-[15px] transition cursor-pointer ${
              selectedCategory || categorySearch.trim()
                ? 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
                : isDark
                  ? 'bg-[#3A3B3C] text-[#7A7D82]'
                  : 'bg-[#E4E6EB] text-[#8A8D91]'
            }`}
          >
            Create
          </button>
        </div>
      )}

      {/* STEP 4: 8-SECOND LOADING SCREEN */}
      {step === 'loading' && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <div className="w-16 h-16 rounded-full bg-[#1877F2]/15 flex items-center justify-center mb-4">
            <Loader2 className="w-9 h-9 text-[#1877F2] animate-spin" />
          </div>
          <h2 className="text-[19px] font-extrabold">Creating {pageName.trim()}...</h2>
          <p className={`text-[13px] mt-2 max-w-[260px] ${mutedClass}`}>
            Setting up your Page profile, permissions, and Meta Business tools.
          </p>
          <div className={`w-48 h-1.5 rounded-full overflow-hidden mt-5 ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}>
            <div
              className="h-full bg-[#1877F2] transition-all duration-1000"
              style={{ width: `${((8 - loadingSecondsLeft) / 8) * 100}%` }}
            />
          </div>
          <p className={`text-[11px] mt-2 font-mono ${mutedClass}`}>
            Please wait ({loadingSecondsLeft}s)
          </p>
        </div>
      )}

      {/* STEP 5: PAGE TYPE (Business or Creator) */}
      {step === 'type' && (
        <div className="flex-1 flex flex-col">
          <h2 className="text-[22px] font-extrabold tracking-tight leading-snug">
            Finish setting up {pageName.trim()}
          </h2>
          <p className={`text-[13.5px] mt-1.5 leading-snug ${mutedClass}`}>
            Choose what best describes how you will use this Page.
          </p>

          <div className="space-y-3 mt-5">
            <button
              id="fb_page_type_business"
              type="button"
              onClick={() => handleSelectPageType('Business')}
              className={`w-full p-4 rounded-2xl border text-left flex items-start gap-3.5 transition active:scale-[0.99] cursor-pointer ${
                isDark
                  ? 'bg-[#242526] border-[#3E4042] hover:border-[#1877F2]'
                  : 'bg-white border-[#CCD0D5] hover:border-[#1877F2]'
              }`}
            >
              <div className="w-11 h-11 rounded-full bg-[#1877F2]/15 text-[#1877F2] flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[15px] font-bold">Business</p>
                <p className={`text-[12.5px] mt-0.5 leading-snug ${mutedClass}`}>
                  Promote products or services, grow your brand, and connect with customers.
                </p>
              </div>
            </button>

            <button
              id="fb_page_type_creator"
              type="button"
              onClick={() => handleSelectPageType('Creator')}
              className={`w-full p-4 rounded-2xl border text-left flex items-start gap-3.5 transition active:scale-[0.99] cursor-pointer ${
                isDark
                  ? 'bg-[#242526] border-[#3E4042] hover:border-[#1877F2]'
                  : 'bg-white border-[#CCD0D5] hover:border-[#1877F2]'
              }`}
            >
              <div className="w-11 h-11 rounded-full bg-purple-500/15 text-purple-500 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[15px] font-bold">Creator</p>
                <p className={`text-[12.5px] mt-0.5 leading-snug ${mutedClass}`}>
                  Build an audience, share content, Reels, and interact directly with followers.
                </p>
              </div>
            </button>
          </div>

          {errorMsg && <p className="text-xs text-rose-500 font-medium mt-3">{errorMsg}</p>}
        </div>
      )}

      {/* STEP 6: CREATED CONFIRMATION + CUSTOMIZE PAGE (Matching Screenshot 9) */}
      {step === 'created' && createdPage && (
        <div className="flex-1 flex flex-col">
          <div className="flex items-center gap-2 text-emerald-500 mb-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="text-[13px] font-bold">
              {createdPage.name} has been created!
            </span>
          </div>
          <h2 className="text-[21px] font-extrabold tracking-tight">Customize your Page</h2>
          <p className={`text-[13px] mt-1 ${mutedClass}`}>
            Your profile picture is one of the first things people see. A confirmation email has also been sent to your Gmail.
          </p>

          {/* Cover & Overlapping Avatar Card */}
          <div className="mt-5 relative">
            <div
              onClick={() => coverInputRef.current?.click()}
              className={`h-32 rounded-xl overflow-hidden relative flex items-center justify-center cursor-pointer ${
                isDark ? 'bg-[#3A3B3C]' : 'bg-[#D8DADF]'
              }`}
            >
              {coverPreview ? (
                <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" />
              ) : (
                <span className={`text-xs font-semibold ${mutedClass}`}>Tap to add cover photo</span>
              )}
              <span className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </span>
            </div>

            <div className="-mt-12 flex justify-center relative z-10">
              <div
                onClick={() => avatarInputRef.current?.click()}
                className={`w-24 h-24 rounded-full ring-4 overflow-hidden relative flex items-center justify-center cursor-pointer ${
                  isDark ? 'ring-[#18191A] bg-zinc-700' : 'ring-white bg-[#BCC0C4]'
                }`}
              >
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-black text-white">
                    {createdPage.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <span className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-[#E4E6EB] text-black flex items-center justify-center shadow">
                  <Camera className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleUploadPageAvatar(e.target.files?.[0])}
            />
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleUploadPageCover(e.target.files?.[0])}
            />
          </div>

          <div className="text-center mt-3">
            <p className="text-[18px] font-extrabold">{createdPage.name}</p>
            <p className={`text-[12px] ${mutedClass}`}>
              {createdPage.pageType} · {createdPage.category}
            </p>
          </div>

          <textarea
            rows={2}
            value={pageBio}
            onChange={(e) => setPageBio(e.target.value)}
            placeholder="Add a short bio for your Page (optional)..."
            className={`w-full mt-4 p-3 rounded-xl border text-[13.5px] focus:outline-none focus:border-[#1877F2] resize-none ${inputBg}`}
          />

          <button
            type="button"
            onClick={handleFinishCustomize}
            className="w-full min-h-[46px] mt-auto rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] cursor-pointer"
          >
            Go to Your Page
          </button>
        </div>
      )}
    </div>
  );
};
