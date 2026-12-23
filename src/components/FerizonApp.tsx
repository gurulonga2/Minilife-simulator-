import React, { useState, useEffect } from 'react';
import { 
  Building2, CreditCard, Send, ArrowDownRight, ArrowUpRight, Copy, Check, 
  Settings, LogOut, Lock, User, Mail, ShieldCheck, Plus, Trash2, Eye, EyeOff, Palette, RefreshCw
} from 'lucide-react';

interface FerizonAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

interface FerizonCard {
  id: string;
  institution: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
  balance: number;
  cardColor: string;
}

export const FerizonApp: React.FC<FerizonAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog
}) => {
  // Theme switcher state (35 color theme presets)
  const [theme, setTheme] = useState<string>(() => {
    return localStorage.getItem('ferizon_theme') || 'red';
  });

  useEffect(() => {
    localStorage.setItem('ferizon_theme', theme);
  }, [theme]);

  // Auth screen: 'login' | 'register' | 'verify' | 'dashboard' | 'cards' | 'send' | 'settings'
  const [screen, setScreen] = useState<'login' | 'register' | 'verify' | 'dashboard' | 'cards' | 'send' | 'settings'>('login');

  // Terminate Account confirmation modal state
  const [showTerminateModal, setShowTerminateModal] = useState<boolean>(false);

  // Form states
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  
  // Registration form
  const [regFirstName, setRegFirstName] = useState<string>('');
  const [regLastName, setRegLastName] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPassword, setRegPassword] = useState<string>('');
  const [regConfirmPassword, setRegConfirmPassword] = useState<string>('');
  const [sentCode, setSentCode] = useState<string>('');
  const [inputCode, setInputCode] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // Pending verification persistence
  const [pendingVerify, setPendingVerify] = useState<{
    sentCode: string;
    regFirstName: string;
    regLastName: string;
    regEmail: string;
    regPassword: string;
  } | null>(() => {
    const saved = localStorage.getItem('ferizon_pending_verify');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return null;
  });

  // Logged in user profile
  const [currentUser, setCurrentUser] = useState<{
    email: string;
    name: string;
    accountNumber: string;
    isPurchasedLog?: boolean;
  } | null>(() => {
    const terminatedStr = localStorage.getItem('ferizon_terminated_accounts') || '[]';
    let terminated: string[] = [];
    try { terminated = JSON.parse(terminatedStr); } catch (e) {}

    const saved = localStorage.getItem('ferizon_active_user');
    if (saved) {
      try {
        const user = JSON.parse(saved);
        if (user && user.email && terminated.includes(user.email.toLowerCase().trim())) {
          localStorage.removeItem('ferizon_active_user');
          return null;
        }
        return user;
      } catch (e) {}
    }
    return null;
  });

  // Automatically go to dashboard if logged in, or restore verification screen if pending verify
  useEffect(() => {
    if (currentUser) {
      setScreen('dashboard');
    } else if (pendingVerify) {
      setScreen('verify');
      setSentCode(pendingVerify.sentCode);
      setRegFirstName(pendingVerify.regFirstName);
      setRegLastName(pendingVerify.regLastName);
      setRegEmail(pendingVerify.regEmail);
      setRegPassword(pendingVerify.regPassword);
    }
  }, [currentUser]);

  // Cards persistence for current user
  const [linkedCards, setLinkedCards] = useState<FerizonCard[]>(() => {
    const saved = localStorage.getItem('ferizon_linked_cards');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('ferizon_linked_cards', JSON.stringify(linkedCards));
  }, [linkedCards]);

  // Calculate total balance from linked cards
  const totalBalance = linkedCards.reduce((sum, c) => sum + c.balance, 0);

  // Copy notification toast
  const [copiedAccount, setCopiedAccount] = useState<boolean>(false);

  // Unlink card confirmation modal
  const [cardToUnlink, setCardToUnlink] = useState<FerizonCard | null>(null);

  // Send money form
  const [sendRecipient, setSendRecipient] = useState<string>('');
  const [sendAmount, setSendAmount] = useState<string>('');
  const [sendSuccess, setSendSuccess] = useState<boolean>(false);

  // Helper to generate initial 1-5 cards for purchased or new accounts
  function generateCardsForUser(targetBalance: number): FerizonCard[] {
    const institutions: FerizonCard['institution'][] = [
      'American Express', 'Chase', 'Bank of America', 'Capital One', 'Wells Fargo', 'Citi'
    ];
    const colors = [
      'bg-gradient-to-r from-blue-900 to-indigo-950',
      'bg-gradient-to-r from-red-900 to-zinc-900',
      'bg-gradient-to-r from-amber-800 to-zinc-900',
      'bg-gradient-to-r from-emerald-900 to-teal-950',
      'bg-gradient-to-r from-purple-900 to-slate-950'
    ];

    const cardCount = Math.floor(1 + Math.random() * 4); // 1 to 4 cards
    const cards: FerizonCard[] = [];
    let remainingBalance = targetBalance;

    for (let i = 0; i < cardCount; i++) {
      const isLast = i === cardCount - 1;
      const cardBal = isLast ? remainingBalance : Math.floor(remainingBalance * (0.3 + Math.random() * 0.4));
      remainingBalance -= cardBal;

      const inst = institutions[i % institutions.length];
      const num = `4${Math.floor(100 + Math.random() * 899)} ${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(1000 + Math.random() * 8999)}`;

      cards.push({
        id: 'card_' + Date.now() + '_' + i,
        institution: inst,
        cardNumber: num,
        expiry: '09/29',
        cvv: Math.floor(100 + Math.random() * 899).toString(),
        balance: Math.max(cardBal, 0),
        cardColor: colors[i % colors.length]
      });
    }

    return cards;
  }

  // Handle Login
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const emailInput = loginEmail.trim().toLowerCase();
    const passInput = loginPassword.trim();

    if (!emailInput || !passInput) {
      setAuthError('Please enter both Email and Password.');
      return;
    }

    // Check if account was terminated
    const terminatedStr = localStorage.getItem('ferizon_terminated_accounts') || '[]';
    let terminated: string[] = [];
    try { terminated = JSON.parse(terminatedStr); } catch (e) {}

    if (terminated.includes(emailInput)) {
      setAuthError('This account has been terminated and no longer exists.');
      return;
    }

    // Check Light Web purchased accounts
    const purchasedStr = localStorage.getItem('purchased_log_accounts') || '[]';
    let purchasedAccounts: any[] = [];
    try { purchasedAccounts = JSON.parse(purchasedStr); } catch (e) {}

    const ferizonPurchased = purchasedAccounts.find((a: any) => 
      a.platform === 'Ferizon' && 
      a.username.toLowerCase().trim() === emailInput && 
      a.password === passInput
    );

    if (ferizonPurchased) {
      // Login with purchased log!
      const userObj = {
        email: ferizonPurchased.username,
        name: ferizonPurchased.username.split('@')[0],
        accountNumber: '10' + Math.floor(10000000 + Math.random() * 89999999),
        isPurchasedLog: true
      };
      
      setCurrentUser(userObj);
      localStorage.setItem('ferizon_active_user', JSON.stringify(userObj));

      // Generate cards representing the target balance
      const newCards = generateCardsForUser(ferizonPurchased.balance);
      setLinkedCards(newCards);

      onTriggerNotification("Ferizon Login", `Welcome back! Account accessed via Light Web credentials.`);
      addLog(`Ferizon: Logged in using Light Web credentials for ${userObj.email}`);
      setScreen('dashboard');
      return;
    }

    // Check registered accounts
    const regStr = localStorage.getItem('ferizon_registered_users') || '[]';
    let regUsers: any[] = [];
    try { regUsers = JSON.parse(regStr); } catch (e) {}

    const matched = regUsers.find((u: any) => u.email.toLowerCase().trim() === emailInput && u.password === passInput);

    if (matched) {
      const userObj = {
        email: matched.email,
        name: `${matched.firstName} ${matched.lastName}`,
        accountNumber: matched.accountNumber
      };

      setCurrentUser(userObj);
      localStorage.setItem('ferizon_active_user', JSON.stringify(userObj));

      onTriggerNotification("Ferizon Login", `Welcome back, ${matched.firstName}!`);
      addLog(`Ferizon: User ${matched.email} logged in successfully.`);
      setScreen('dashboard');
    } else {
      setAuthError('Invalid credentials. If using Light Web logs, check credentials in Gmail.');
    }
  };

  // Handle Registration Step 1 -> Send 6-digit code
  const handleRegSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!regFirstName.trim() || !regLastName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setAuthError('Please fill out all fields.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setSentCode(code);

    const verifyObj = {
      sentCode: code,
      regFirstName: regFirstName.trim(),
      regLastName: regLastName.trim(),
      regEmail: regEmail.trim(),
      regPassword: regPassword.trim()
    };
    setPendingVerify(verifyObj);
    localStorage.setItem('ferizon_pending_verify', JSON.stringify(verifyObj));

    // Dispatch verification code to Gmail app!
    window.dispatchEvent(new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Ferizon Commercial Bank',
        subject: 'Your 6-Digit Registration Verification Code',
        preview: `Your verification code is: ${code}`,
        body: `Dear ${regFirstName} ${regLastName},\n\nThank you for opening a commercial account with Ferizon Commercial Bank.\n\nYour 6-digit verification code is:\n\n🔑 ${code}\n\nPlease enter this code in the Ferizon app to complete your registration.\n\nSincerely,\nFerizon Onboarding Security`
      }
    }));

    onTriggerNotification("Verification Code Sent", `A 6-digit code was sent to your Gmail app.`);
    addLog(`Ferizon: Dispatched 6-digit code to ${regEmail}`);
    setScreen('verify');
  };

  // Handle Code Verification
  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (inputCode.trim() !== sentCode) {
      setAuthError('Invalid 6-digit code. Please check your Gmail app.');
      return;
    }

    // Clear pending verification
    localStorage.removeItem('ferizon_pending_verify');
    setPendingVerify(null);

    const targetEmail = regEmail.trim().toLowerCase();

    // If previously terminated, remove from terminated list
    const terminatedStr = localStorage.getItem('ferizon_terminated_accounts') || '[]';
    try {
      let terminated: string[] = JSON.parse(terminatedStr);
      terminated = terminated.filter(e => e !== targetEmail);
      localStorage.setItem('ferizon_terminated_accounts', JSON.stringify(terminated));
    } catch (e) {}

    // Code verified! Register user
    const accNum = '10' + Math.floor(10000000 + Math.random() * 89999999);
    const newUser = {
      firstName: regFirstName,
      lastName: regLastName,
      email: regEmail,
      password: regPassword,
      accountNumber: accNum
    };

    const regStr = localStorage.getItem('ferizon_registered_users') || '[]';
    let regUsers: any[] = [];
    try { regUsers = JSON.parse(regStr); } catch (e) {}

    regUsers.push(newUser);
    localStorage.setItem('ferizon_registered_users', JSON.stringify(regUsers));

    const userObj = {
      email: regEmail,
      name: `${regFirstName} ${regLastName}`,
      accountNumber: accNum
    };

    setLinkedCards([]);
    localStorage.setItem('ferizon_linked_cards', '[]');
    setCurrentUser(userObj);
    localStorage.setItem('ferizon_active_user', JSON.stringify(userObj));

    onTriggerNotification("Registration Complete", `Account created successfully! Account #: ${accNum}`);
    addLog(`Ferizon: Registered new user ${regEmail}`);
    setScreen('dashboard');
  };

  // Handle Account Termination
  const handleTerminateAccount = () => {
    const userEmail = currentUser?.email?.toLowerCase()?.trim();

    // 1. Add email to ferizon_terminated_accounts
    if (userEmail) {
      const terminatedStr = localStorage.getItem('ferizon_terminated_accounts') || '[]';
      let terminated: string[] = [];
      try { terminated = JSON.parse(terminatedStr); } catch (e) {}
      if (!terminated.includes(userEmail)) {
        terminated.push(userEmail);
        localStorage.setItem('ferizon_terminated_accounts', JSON.stringify(terminated));
      }
    }

    // 2. Remove active user, cards, and pending verification from local storage
    localStorage.removeItem('ferizon_active_user');
    localStorage.removeItem('ferizon_linked_cards');
    localStorage.removeItem('ferizon_pending_verify');

    // 3. Remove account from purchased_log_accounts (Lightweb logs) if applicable
    if (userEmail) {
      const purchasedStr = localStorage.getItem('purchased_log_accounts');
      if (purchasedStr) {
        try {
          const logs = JSON.parse(purchasedStr);
          const updated = logs.filter((a: any) => 
            !(a.platform === 'Ferizon' && a.username.toLowerCase().trim() === userEmail)
          );
          localStorage.setItem('purchased_log_accounts', JSON.stringify(updated));
        } catch (e) {}
      }

      // 4. Remove account from registered users
      const regStr = localStorage.getItem('ferizon_registered_users');
      if (regStr) {
        try {
          const users = JSON.parse(regStr);
          const updated = users.filter((u: any) => u.email.toLowerCase().trim() !== userEmail);
          localStorage.setItem('ferizon_registered_users', JSON.stringify(updated));
        } catch (e) {}
      }
    }

    // 5. Reset state
    setCurrentUser(null);
    setLinkedCards([]);
    setPendingVerify(null);
    setScreen('login');

    onTriggerNotification("Account Terminated", "Your Ferizon account has been terminated and deleted from storage.");
    addLog(`Ferizon: Account ${userEmail || ''} terminated and deleted from local storage.`);
  };

  // Copy Account Number
  const handleCopyAccount = () => {
    if (!currentUser) return;
    navigator.clipboard.writeText(currentUser.accountNumber);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 2000);
    onTriggerNotification("Copied", `Account number ${currentUser.accountNumber} copied to clipboard.`);
  };

  // Confirm Unlink Card
  const handleConfirmUnlinkCard = () => {
    if (!cardToUnlink) return;

    setLinkedCards(prev => prev.filter(c => c.id !== cardToUnlink.id));
    onTriggerNotification("Card Unlinked", `Unlinked ${cardToUnlink.institution} card ending in ${cardToUnlink.cardNumber.slice(-4)}.`);
    addLog(`Ferizon: Unlinked card ${cardToUnlink.id}. Deducted $${cardToUnlink.balance} from Total Balance.`);
    setCardToUnlink(null);
  };

  // Helper to get Polynational USD wallet balance & Card
  const getPolynationalUsdBalance = (): number => {
    const saved = localStorage.getItem('polynational_wallets');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (typeof parsed.usd === 'number') return parsed.usd;
      } catch (e) {}
    }
    return 5000;
  };

  const getPolynationalCardData = () => {
    const saved = localStorage.getItem('polynational_card');
    let card = { number: '5543 9012 5543 1892', cvv: '707', expiry: '12/32' };
    if (saved) {
      try { card = JSON.parse(saved); } catch (e) {}
    }
    return card;
  };

  // Sync Polynational card in Ferizon with live polynational_wallets.usd
  useEffect(() => {
    const syncPnCard = () => {
      const liveBal = getPolynationalUsdBalance();
      setLinkedCards(prev => {
        let changed = false;
        const updated = prev.map(c => {
          if (c.institution.includes('Polynational') && c.balance !== liveBal) {
            changed = true;
            return { ...c, balance: liveBal };
          }
          return c;
        });
        return changed ? updated : prev;
      });
    };

    syncPnCard();
    const interval = setInterval(syncPnCard, 1000);
    return () => clearInterval(interval);
  }, []);

  // Add new manual card - Strictly Polynational Card
  const [showAddCardModal, setShowAddCardModal] = useState<boolean>(false);

  const handleLinkPolynationalCard = () => {
    const cardData = getPolynationalCardData();
    const liveBal = getPolynationalUsdBalance();
    const last4 = cardData.number.replace(/\s/g, '').slice(-4) || '1892';

    // Check if Polynational card already linked
    const existing = linkedCards.find(c => c.institution.includes('Polynational'));
    if (existing) {
      setLinkedCards(prev => prev.map(c => c.id === existing.id ? { ...c, balance: liveBal } : c));
      setShowAddCardModal(false);
      onTriggerNotification("Card Re-synced", `Polynational Card updated with live balance ($${liveBal.toLocaleString('en-US', { minimumFractionDigits: 2 })}).`);
      return;
    }

    const newCard: FerizonCard = {
      id: 'card_pn_' + Date.now(),
      institution: 'Polynational Vault Card',
      cardNumber: `•••• •••• •••• ${last4}`,
      expiry: cardData.expiry || '12/32',
      cvv: cardData.cvv || '707',
      balance: liveBal,
      cardColor: 'bg-gradient-to-r from-emerald-900 to-teal-950'
    };

    setLinkedCards(prev => [newCard, ...prev]);
    setShowAddCardModal(false);
    onTriggerNotification("Polynational Card Linked", `Linked Polynational Card ending in ${last4}.`);
    addLog(`Ferizon: Linked Polynational Card ending in ${last4} with $${liveBal} balance.`);
  };

  // Theme color styles dictionary (35 theme options)
  const themeStyles: Record<string, { bg: string; text: string; header: string; accent: string; card: string }> = {
    red: { bg: 'bg-zinc-950', text: 'text-white', header: 'bg-red-950/80 border-red-900/40', accent: 'text-rose-500', card: 'bg-zinc-900 border-zinc-800' },
    light: { bg: 'bg-slate-100', text: 'text-slate-900', header: 'bg-white border-slate-200', accent: 'text-red-600', card: 'bg-white border-slate-200' },
    dark: { bg: 'bg-black', text: 'text-white', header: 'bg-zinc-900 border-zinc-800', accent: 'text-rose-400', card: 'bg-zinc-900 border-zinc-800' },
    peach: { bg: 'bg-orange-50', text: 'text-orange-950', header: 'bg-orange-100 border-orange-200', accent: 'text-orange-600', card: 'bg-white border-orange-200' },
    gold: { bg: 'bg-amber-950', text: 'text-amber-100', header: 'bg-amber-900/60 border-amber-800/40', accent: 'text-amber-400', card: 'bg-amber-900/30 border-amber-800/40' },
    cyber: { bg: 'bg-black', text: 'text-emerald-400', header: 'bg-zinc-950 border-emerald-500/30', accent: 'text-emerald-400', card: 'bg-zinc-950 border-emerald-500/30' }
  };

  const currentTheme = themeStyles[theme] || themeStyles['red'];

  // Logout
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('ferizon_active_user');
    setScreen('login');
  };

  return (
    <div className={`flex flex-col h-full ${currentTheme.bg} ${currentTheme.text} font-sans select-none`} id="ferizon_app_container">
      
      {/* Header */}
      <div className={`px-3 pb-3 pt-12 border-b ${currentTheme.header} flex justify-between items-center shrink-0 shadow-md`}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-red-600 flex items-center justify-center font-black text-white text-sm shadow">
            F
          </div>
          <div>
            <h2 className="text-xs font-black uppercase tracking-tight">Ferizon Bank</h2>
            <span className="text-[8px] text-zinc-400 font-mono">Commercial Banking Portal</span>
          </div>
        </div>

        {currentUser && (
          <div className="flex items-center gap-1.5">
            <button 
              onClick={() => setScreen('cards')} 
              className={`p-1.5 rounded-lg border text-[9px] font-bold flex items-center gap-1 transition ${
                screen === 'cards' ? 'bg-red-600 text-white border-red-500' : 'bg-zinc-900 border-zinc-800 text-zinc-300'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" /> Cards ({linkedCards.length})
            </button>
            <button 
              onClick={() => setScreen('settings')} 
              className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Screen Body */}
      <div className="flex-1 overflow-y-auto p-4">
        
        {/* LOGIN SCREEN */}
        {screen === 'login' && (
          <div className="max-w-[280px] mx-auto py-6 space-y-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-red-800 to-red-600 mx-auto flex items-center justify-center text-white text-2xl font-black font-serif shadow-xl">
              F
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider">Welcome to Ferizon</h2>
              <p className="text-[10px] text-zinc-400">Sign in or use Light Web credentials</p>
            </div>

            {authError && (
              <p className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9.5px] rounded-xl font-bold">
                {authError}
              </p>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-3 text-left">
              <div className="space-y-1">
                <label className="text-[8.5px] uppercase font-bold text-zinc-400 font-mono">Email / Username</label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 absolute left-3 top-3 text-zinc-500" />
                  <input 
                    type="text"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="e.g. fer_usr_1024@domain.com"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 pl-8 pr-3 text-xs text-white focus:outline-none focus:border-red-500 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[8.5px] uppercase font-bold text-zinc-400 font-mono">Password</label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 absolute left-3 top-3 text-zinc-500" />
                  <input 
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl py-2 pl-8 pr-3 text-xs text-white focus:outline-none focus:border-red-500 font-mono"
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                Sign In to Account
              </button>
            </form>

            <div className="pt-2 border-t border-zinc-800 text-[10px] text-zinc-400 space-y-1">
              <p>Don't have an account?</p>
              <button 
                onClick={() => setScreen('register')}
                className="text-red-400 hover:underline font-bold uppercase text-[9px]"
              >
                Create New Commercial Account
              </button>
            </div>
          </div>
        )}

        {/* REGISTER SCREEN */}
        {screen === 'register' && (
          <div className="max-w-[280px] mx-auto py-2 space-y-3 text-center">
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider">New Account Registration</h2>
              <p className="text-[9px] text-zinc-400">Generates 6-digit verification code to Gmail</p>
            </div>

            {authError && (
              <p className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9px] rounded-xl font-bold">
                {authError}
              </p>
            )}

            <form onSubmit={handleRegSubmit} className="space-y-2.5 text-left text-[10px]">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <label className="font-bold text-zinc-400 uppercase text-[7.5px]">First Name</label>
                  <input 
                    type="text" 
                    value={regFirstName}
                    onChange={(e) => setRegFirstName(e.target.value)}
                    placeholder="Edward"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white"
                  />
                </div>
                <div className="space-y-0.5">
                  <label className="font-bold text-zinc-400 uppercase text-[7.5px]">Last Name</label>
                  <input 
                    type="text" 
                    value={regLastName}
                    onChange={(e) => setRegLastName(e.target.value)}
                    placeholder="Azubuike"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <label className="font-bold text-zinc-400 uppercase text-[7.5px]">Email Address</label>
                <input 
                  type="email" 
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="edward@domain.com"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white font-mono"
                />
              </div>

              <div className="space-y-0.5">
                <label className="font-bold text-zinc-400 uppercase text-[7.5px]">Password</label>
                <input 
                  type="password" 
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white font-mono"
                />
              </div>

              <div className="space-y-0.5">
                <label className="font-bold text-zinc-400 uppercase text-[7.5px]">Confirm Password</label>
                <input 
                  type="password" 
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white font-mono"
                />
              </div>

              <button 
                type="submit"
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                Send Verification Code
              </button>
            </form>

            <button 
              onClick={() => setScreen('login')}
              className="text-zinc-400 hover:text-white text-[9px] uppercase font-bold"
            >
              Back to Login
            </button>
          </div>
        )}

        {/* VERIFY CODE SCREEN */}
        {screen === 'verify' && (
          <div className="max-w-[280px] mx-auto py-6 space-y-4 text-center">
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider">Enter 6-Digit Code</h2>
              <p className="text-[9.5px] text-zinc-400 mt-1">Code sent to Gmail app for <strong className="text-white">{regEmail}</strong></p>
            </div>

            {/* Code display box with copy button */}
            {sentCode && (
              <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-between font-mono text-xs shadow-inner">
                <span className="text-zinc-400 text-[10px]">Verification Code:</span>
                <div className="flex items-center gap-2">
                  <strong className="text-amber-400 font-bold text-sm tracking-widest">{sentCode}</strong>
                  <button 
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(sentCode);
                      onTriggerNotification("Copied", "Verification code copied to clipboard!");
                      addLog(`Ferizon: Copied verification code ${sentCode} to clipboard`);
                    }}
                    className="py-1 px-2.5 bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-400 hover:text-white rounded-lg text-[9.5px] font-bold transition flex items-center gap-1 cursor-pointer active:scale-95"
                    title="Copy verification code"
                  >
                    <Copy className="w-3 h-3 text-red-400" /> Copy
                  </button>
                </div>
              </div>
            )}

            {authError && (
              <p className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9px] rounded-xl font-bold">
                {authError}
              </p>
            )}

            <form onSubmit={handleVerifySubmit} className="space-y-3">
              <input 
                type="text" 
                maxLength={6}
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="123456"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-3 text-center text-lg tracking-widest font-mono text-white focus:border-red-500"
              />

              <button 
                type="submit"
                className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                Verify & Complete Registration
              </button>
            </form>

            <button 
              type="button"
              onClick={() => {
                localStorage.removeItem('ferizon_pending_verify');
                setPendingVerify(null);
                setScreen('register');
              }}
              className="text-zinc-400 hover:text-white text-[9px] uppercase font-bold cursor-pointer underline"
            >
              Cancel Verification
            </button>
          </div>
        )}

        {/* DASHBOARD SCREEN */}
        {screen === 'dashboard' && currentUser && (
          <div className="space-y-4 animate-fadeIn">
            
            {/* Account Card */}
            <div className={`p-4 rounded-3xl ${currentTheme.card} shadow-xl space-y-3 relative overflow-hidden`}>
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400 font-mono">
                    Ferizon Checking Account
                  </span>
                  <h3 className="text-sm font-black text-white mt-0.5">{currentUser.name}</h3>
                </div>

                <div className="flex items-center gap-1 bg-zinc-950 px-2 py-1 rounded-xl border border-zinc-800">
                  <span className="text-[9px] font-mono text-zinc-300">#{currentUser.accountNumber}</span>
                  <button onClick={handleCopyAccount} className="text-zinc-400 hover:text-white p-0.5">
                    {copiedAccount ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              {/* Total Balance */}
              <div className="pt-2 border-t border-zinc-800/80">
                <span className="text-[8.5px] font-extrabold uppercase text-zinc-400 tracking-wider">
                  Total Portfolio Balance
                </span>
                <h1 className="text-2xl font-black text-emerald-400 font-mono mt-0.5">
                  ${totalBalance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} USD
                </h1>
                <p className="text-[8px] text-zinc-500 font-mono mt-0.5">
                  Derived from {linkedCards.length} pre-linked funding cards
                </p>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button 
                  onClick={() => setScreen('cards')}
                  className="py-2 px-3 bg-red-600 hover:bg-red-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 shadow"
                >
                  <CreditCard className="w-3.5 h-3.5" /> Manage Cards
                </button>
                <button 
                  onClick={() => setScreen('settings')}
                  className="py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] font-black uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 border border-zinc-700"
                >
                  <Settings className="w-3.5 h-3.5" /> Settings
                </button>
              </div>
            </div>

            {/* Linked Cards Summary List */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-zinc-400 font-mono">
                  Linked Card Inventory ({linkedCards.length})
                </h4>
                <button 
                  onClick={() => setShowAddCardModal(true)}
                  className="text-[9px] text-red-400 font-bold uppercase flex items-center gap-0.5 hover:underline"
                >
                  <Plus className="w-3 h-3" /> Link Card
                </button>
              </div>

              {linkedCards.length === 0 ? (
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl text-center space-y-1">
                  <CreditCard className="w-6 h-6 text-zinc-600 mx-auto" />
                  <p className="text-[10px] text-zinc-400 font-mono">No funding cards linked.</p>
                </div>
              ) : (
                linkedCards.map(card => (
                  <div 
                    key={card.id}
                    className={`p-3 rounded-2xl ${card.cardColor} border border-white/10 shadow-lg space-y-2 text-white relative`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-black uppercase tracking-wider font-mono opacity-80">
                        {card.institution}
                      </span>
                      <button 
                        onClick={() => setCardToUnlink(card)}
                        className="text-rose-400 hover:text-rose-300 p-1 rounded hover:bg-black/30 transition"
                        title="Unlink Card"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs font-mono tracking-widest font-bold">
                      {card.cardNumber}
                    </p>

                    <div className="flex justify-between items-end text-[9px] font-mono pt-1">
                      <div>
                        <span className="opacity-60 block text-[7px] uppercase">Expires</span>
                        <span>{card.expiry}</span>
                      </div>
                      <div className="text-right">
                        <span className="opacity-60 block text-[7px] uppercase">Card Balance</span>
                        <strong className="text-emerald-300 text-xs">${card.balance.toLocaleString()}</strong>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        )}

        {/* CARDS SCREEN */}
        {screen === 'cards' && currentUser && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-zinc-400 hover:text-white">
                ← Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider">Linked Credit/Debit Cards</h3>
              <button onClick={() => setShowAddCardModal(true)} className="text-xs font-bold text-red-400">
                + Add
              </button>
            </div>

            <p className="text-[9.5px] text-zinc-400 font-mono">
              Ferizon Total Balance is strictly determined by the sum of linked card balances. Unlinking a card automatically subtracts its balance.
            </p>

            <div className="space-y-2.5">
              {linkedCards.map(card => (
                <div key={card.id} className={`p-3.5 rounded-2xl ${card.cardColor} border border-white/10 shadow-lg space-y-2 text-white`}>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase tracking-wider font-mono">{card.institution}</span>
                    <button onClick={() => setCardToUnlink(card)} className="text-rose-400 hover:text-rose-300">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm font-mono tracking-widest font-bold">{card.cardNumber}</p>

                  <div className="flex justify-between items-end text-[9.5px] font-mono">
                    <span>Expiry: {card.expiry} • CVV: ***</span>
                    <strong className="text-emerald-300 text-sm">${card.balance.toLocaleString()}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS SCREEN */}
        {screen === 'settings' && currentUser && (
          <div className="space-y-4 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-zinc-400 hover:text-white">
                ← Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider">Ferizon Settings</h3>
              <div></div>
            </div>

            <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-2xl space-y-2 text-[10px]">
              <p className="text-zinc-400 font-bold uppercase text-[8px]">Account Information</p>
              <p>Holder: <strong className="text-white">{currentUser.name}</strong></p>
              <p>Email: <strong className="text-white font-mono">{currentUser.email}</strong></p>
              <p>Account Number: <strong className="text-amber-400 font-mono">{currentUser.accountNumber}</strong></p>
            </div>

            {/* Theme Customizer (35 themes supported) */}
            <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-2xl space-y-2">
              <p className="text-[8px] font-bold uppercase text-zinc-400 tracking-wider flex items-center gap-1">
                <Palette className="w-3 h-3" /> Select Color Theme
              </p>

              <div className="grid grid-cols-3 gap-1.5 text-[9px] font-bold">
                {[
                  { id: 'red', name: 'Crimson Red' },
                  { id: 'light', name: 'Clean Light' },
                  { id: 'dark', name: 'Obsidian Dark' },
                  { id: 'peach', name: 'Warm Peach' },
                  { id: 'gold', name: 'Royal Gold' },
                  { id: 'cyber', name: 'Cyberpunk' }
                ].map(th => (
                  <button
                    key={th.id}
                    onClick={() => setTheme(th.id)}
                    className={`py-2 px-1 rounded-xl border text-center transition ${
                      theme === th.id ? 'bg-red-600 text-white border-red-400' : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                    }`}
                  >
                    {th.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-800/60 space-y-2">
              <button 
                onClick={handleLogout}
                className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>

              <button 
                onClick={() => setShowTerminateModal(true)}
                className="w-full py-2.5 bg-rose-600/20 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 font-black text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Terminate Account
              </button>
            </div>
          </div>
        )}

      </div>

      {/* UNLINK CARD MODAL */}
      {cardToUnlink && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 max-w-[280px] w-full text-center space-y-3">
            <h3 className="text-xs font-black uppercase text-rose-500">Unlink Card Confirmation</h3>
            <p className="text-[10px] text-zinc-300">
              Are you sure you want to unlink your <strong>{cardToUnlink.institution}</strong> card? This will subtract <strong>${cardToUnlink.balance}</strong> from your Ferizon balance.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button onClick={() => setCardToUnlink(null)} className="py-2 bg-zinc-800 text-zinc-300 text-xs font-bold rounded-xl">
                Cancel
              </button>
              <button onClick={handleConfirmUnlinkCard} className="py-2 bg-red-600 text-white text-xs font-bold rounded-xl">
                Yes, Unlink
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD CARD MODAL - STRICTLY POLYNATIONAL CARD */}
      {showAddCardModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 max-w-[280px] w-full space-y-3 text-left text-white">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-black uppercase text-white">Link Polynational Card</h3>
              <button onClick={() => setShowAddCardModal(false)} className="text-zinc-400 text-sm">✕</button>
            </div>

            <p className="text-[9.5px] text-zinc-300 leading-tight">
              Link your official <strong>Polynational Vault Card</strong>. Available card balance automatically reflects your live Polynational USD wallet.
            </p>

            <div className="p-3 bg-gradient-to-r from-emerald-950 via-teal-950 to-zinc-950 rounded-2xl border border-emerald-500/30 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-black uppercase text-emerald-400 font-mono">Polynational Vault</span>
                <span className="text-[8px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-mono font-bold">LIVE SYNC</span>
              </div>
              <div>
                <span className="text-[8px] text-zinc-400 block font-mono">CARD NUMBER</span>
                <p className="text-xs font-mono font-bold text-white tracking-widest">{getPolynationalCardData().number}</p>
              </div>
              <div className="flex justify-between items-end text-[9px] font-mono pt-1 border-t border-emerald-500/20">
                <div>
                  <span className="text-[7.5px] text-zinc-400 block">EXP / CVV</span>
                  <span>{getPolynationalCardData().expiry} • {getPolynationalCardData().cvv}</span>
                </div>
                <div className="text-right">
                  <span className="text-[7.5px] text-zinc-400 block">AVAILABLE BALANCE</span>
                  <strong className="text-emerald-400 text-xs font-bold">${getPolynationalUsdBalance().toLocaleString('en-US', { minimumFractionDigits: 2 })} USD</strong>
                </div>
              </div>
            </div>

            <button 
              onClick={handleLinkPolynationalCard}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5" /> Link Official Card
            </button>
          </div>
        </div>
      )}

      {/* TERMINATE ACCOUNT CONFIRMATION MODAL */}
      {showTerminateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-red-500/30 rounded-2xl p-5 max-w-[290px] w-full text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center mx-auto text-lg font-bold">
              ⚠️
            </div>
            <h3 className="text-xs font-black uppercase text-rose-500">Terminate Ferizon Account</h3>
            <p className="text-[10px] text-zinc-300 leading-normal">
              Are you sure you want to terminate your Ferizon account? This will permanently erase your profile and remove it from local storage.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button 
                onClick={() => setShowTerminateModal(false)} 
                className="py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  setShowTerminateModal(false);
                  handleTerminateAccount();
                }} 
                className="py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-black uppercase rounded-xl transition cursor-pointer"
              >
                Yes, Terminate
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
