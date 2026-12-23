import React, { useState, useEffect } from 'react';
import { 
  Search, ShoppingCart, Gift, ShieldAlert, CreditCard, Check, Copy,
  Layers, User, Bell, AlertTriangle, Mail, Settings, LogOut, Plus, Trash2, Palette, Lock, ShieldCheck
} from 'lucide-react';

interface ShopWithScripAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

export interface GiftCardItem {
  id: string;
  brand: string;
  category: string;
  logo: string;
  color: string;
  featured?: boolean;
}

export interface DeliveredECode {
  id: string;
  brand: string;
  amount: number;
  code: string;
  pin: string;
  deliveredTime: string;
  accountEmail?: string;
}

export interface ScripLinkedCard {
  id: string;
  institution: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
  balance: number;
  cardColor: string;
}

export const ShopWithScripApp: React.FC<ShopWithScripAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog
}) => {
  // Theme state: 'dark' | 'light'
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('shopwithscrip_theme') as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('shopwithscrip_theme', theme);
  }, [theme]);

  // Screen state: 'auth' | 'app' | 'settings'
  const [currentScreen, setCurrentScreen] = useState<'auth' | 'app' | 'settings'>(() => {
    const isLoggedOut = localStorage.getItem('shopwithscrip_is_logged_out');
    if (isLoggedOut === 'true') return 'auth';
    const activeUser = localStorage.getItem('shopwithscrip_active_user');
    if (activeUser) return 'app';
    return 'auth';
  });
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');

  // Auth Inputs
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [regFirstName, setRegFirstName] = useState<string>('');
  const [regLastName, setRegLastName] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // Active User Profile
  const [currentUser, setCurrentUser] = useState<{
    email: string;
    name: string;
    balance: number;
    isLightWebLog?: boolean;
  } | null>(() => {
    const isLoggedOut = localStorage.getItem('shopwithscrip_is_logged_out');
    if (isLoggedOut === 'true') return null;

    const terminatedStr = localStorage.getItem('shopwithscrip_terminated_accounts') || '[]';
    let terminated: string[] = [];
    try { terminated = JSON.parse(terminatedStr); } catch (e) {}

    const saved = localStorage.getItem('shopwithscrip_active_user');
    if (saved) {
      try {
        const user = JSON.parse(saved);
        if (user && user.email && !terminated.includes(user.email.toLowerCase().trim())) {
          return user;
        }
      } catch (e) {}
    }
    // Check if a non-terminated purchased log account exists for ShopWithScrip
    const purchasedStr = localStorage.getItem('purchased_log_accounts');
    if (purchasedStr) {
      try {
        const logs = JSON.parse(purchasedStr);
        const scripLog = logs.find((l: any) => 
          l.platform === 'ShopWithScrip' && !terminated.includes(l.username.toLowerCase().trim())
        );
        if (scripLog) {
          return {
            email: scripLog.username,
            name: scripLog.username.split('@')[0],
            balance: scripLog.balance,
            isLightWebLog: true
          };
        }
      } catch (e) {}
    }

    // Default account if not terminated
    if (!terminated.includes('j.carter88@gmail.com')) {
      return {
        email: 'j.carter88@gmail.com',
        name: 'James Carter',
        balance: 1850.00,
        isLightWebLog: false
      };
    }

    return null;
  });

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('shopwithscrip_active_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('shopwithscrip_active_user');
    }
  }, [currentUser]);

  // Linked Cards Persistence (Max 5 cards)
  const [linkedCards, setLinkedCards] = useState<ScripLinkedCard[]>(() => {
    const saved = localStorage.getItem('shopwithscrip_linked_cards');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [
      {
        id: 'scrip_card_1',
        institution: 'Chase Bank',
        cardNumber: '•••• •••• •••• 4921',
        expiry: '09/28',
        cvv: '382',
        balance: 1200.00,
        cardColor: 'from-blue-900 to-indigo-950'
      },
      {
        id: 'scrip_card_2',
        institution: 'American Express',
        cardNumber: '•••• •••• •••• 1084',
        expiry: '11/27',
        cvv: '811',
        balance: 650.00,
        cardColor: 'from-amber-800 to-zinc-900'
      }
    ];
  });

  useEffect(() => {
    localStorage.setItem('shopwithscrip_linked_cards', JSON.stringify(linkedCards));
  }, [linkedCards]);

  // Navigation tabs: 'home' | 'cards' | 'cart' | 'orders'
  const [activeTab, setActiveTab] = useState<'home' | 'cards' | 'cart' | 'orders'>('home');

  // Search & Categories
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Calculate Total Available Balance (Account Balance + Linked Cards Balance)
  const cardsTotalBalance = linkedCards.reduce((sum, c) => sum + c.balance, 0);
  const accountBalance = currentUser ? currentUser.balance : 0;
  const totalAvailableBalance = accountBalance + cardsTotalBalance;

  // Add Card Modal
  const [isAddCardOpen, setIsAddCardOpen] = useState<boolean>(false);
  const [cardBank, setCardBank] = useState<string>('Chase Bank');
  const [cardNumberInput, setCardNumberInput] = useState<string>('');
  const [cardExpiryInput, setCardExpiryInput] = useState<string>('');
  const [cardCvvInput, setCardCvvInput] = useState<string>('');
  const [cardBalanceInput, setCardBalanceInput] = useState<string>('500');
  const [cardAddError, setCardAddError] = useState<string>('');

  // Overspend protection modal state
  const [isInsufficientBalanceModal, setIsInsufficientBalanceModal] = useState<boolean>(false);

  // Anti-fraud suspension modal state
  const [isAccountSuspended, setIsAccountSuspended] = useState<boolean>(false);

  // Gift Card Brands Dataset
  const brandsList: GiftCardItem[] = [
    { id: 'b_amazon', brand: 'Amazon', category: 'Electronics', logo: '📦', color: 'from-amber-500 to-amber-700', featured: true },
    { id: 'b_apple', brand: 'Apple', category: 'Electronics', logo: '', color: 'from-zinc-700 to-zinc-950', featured: true },
    { id: 'b_google', brand: 'Google Play', category: 'Gaming', logo: '▶', color: 'from-emerald-500 to-teal-700', featured: true },
    { id: 'b_steam', brand: 'Steam', category: 'Gaming', logo: '🎮', color: 'from-blue-600 to-indigo-900', featured: true },
    { id: 'b_xbox', brand: 'Xbox', category: 'Gaming', logo: '✖', color: 'from-emerald-600 to-green-800', featured: true },
    { id: 'b_psn', brand: 'PlayStation', category: 'Gaming', logo: '🎮', color: 'from-blue-700 to-sky-900', featured: true },
    { id: 'b_roblox', brand: 'Roblox', category: 'Gaming', logo: '🟥', color: 'from-rose-600 to-red-800' },
    { id: 'b_target', brand: 'Target', category: 'Retail', logo: '🎯', color: 'from-red-600 to-rose-800', featured: true },
    { id: 'b_walmart', brand: 'Walmart', category: 'Retail', logo: '✳️', color: 'from-sky-500 to-blue-700' },
    { id: 'b_sephora', brand: 'Sephora', category: 'Beauty', logo: '💄', color: 'from-purple-600 to-pink-800' },
    { id: 'b_nike', brand: 'Nike', category: 'Clothing', logo: '👟', color: 'from-zinc-800 to-black' },
    { id: 'b_starbucks', brand: 'Starbucks', category: 'Restaurants', logo: '☕', color: 'from-emerald-700 to-green-950' },
    { id: 'b_netflix', brand: 'Netflix', category: 'Entertainment', logo: '🍿', color: 'from-red-700 to-black' },
    { id: 'b_bestbuy', brand: 'Best Buy', category: 'Electronics', logo: '🏷️', color: 'from-yellow-500 to-blue-900' }
  ];

  // Cart State
  const [cartItems, setCartItems] = useState<{
    brand: GiftCardItem;
    amount: number;
    qty: number;
  }[]>([]);

  // Selected Brand for Quick Purchase Modal
  const [activeBrandModal, setActiveBrandModal] = useState<GiftCardItem | null>(null);
  const [selectedAmount, setSelectedAmount] = useState<number>(50);
  const [copiedCodeVal, setCopiedCodeVal] = useState<string | null>(null);
  const [showTerminateModal, setShowTerminateModal] = useState<boolean>(false);

  // Delivered e-codes persistence for Card Cosmic to verify!
  const [deliveredECodes, setDeliveredECodes] = useState<DeliveredECode[]>(() => {
    const saved = localStorage.getItem('shopwithscrip_delivered_ecodes');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('shopwithscrip_delivered_ecodes', JSON.stringify(deliveredECodes));
  }, [deliveredECodes]);

  // Auth Submit Handlers
  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const emailInput = authEmail.trim().toLowerCase();
    const passInput = authPassword.trim();

    if (!emailInput || !passInput) {
      setAuthError('Please enter your email and password.');
      return;
    }

    // Check if account was terminated
    const terminatedStr = localStorage.getItem('shopwithscrip_terminated_accounts') || '[]';
    let terminated: string[] = [];
    try { terminated = JSON.parse(terminatedStr); } catch (e) {}

    if (terminated.includes(emailInput)) {
      setAuthError('This account has been terminated and no longer exists.');
      return;
    }

    // Check purchased logs from lightweb.log.com
    const purchasedStr = localStorage.getItem('purchased_log_accounts');
    if (purchasedStr) {
      try {
        const logs = JSON.parse(purchasedStr);
        const matchedLog = logs.find((l: any) => 
          l.platform === 'ShopWithScrip' && 
          l.username.toLowerCase().trim() === emailInput
        );

        if (matchedLog) {
          const userObj = {
            email: matchedLog.username,
            name: matchedLog.username.split('@')[0],
            balance: matchedLog.balance,
            isLightWebLog: true
          };
          localStorage.removeItem('shopwithscrip_is_logged_out');
          setCurrentUser(userObj);
          setCurrentScreen('app');
          onTriggerNotification("Lightweb Log Signed In", `Loaded $${matchedLog.balance.toLocaleString()} balance.`);
          addLog(`ShopWithScrip: Signed in via Lightweb purchased log (${matchedLog.username})`);
          return;
        }
      } catch (e) {}
    }

    // Check registered users
    const regStr = localStorage.getItem('shopwithscrip_registered_users') || '[]';
    let regUsers: any[] = [];
    try { regUsers = JSON.parse(regStr); } catch (e) {}
    const matchedReg = regUsers.find((u: any) => u.email.toLowerCase().trim() === emailInput && u.password === passInput);

    if (matchedReg) {
      const userObj = {
        email: matchedReg.email,
        name: `${matchedReg.firstName} ${matchedReg.lastName}`.trim() || matchedReg.email.split('@')[0],
        balance: 10.00,
        isLightWebLog: false
      };
      localStorage.removeItem('shopwithscrip_is_logged_out');
      setCurrentUser(userObj);
      setCurrentScreen('app');
      onTriggerNotification("Signed In", `Welcome back, ${userObj.name}!`);
      addLog(`ShopWithScrip: Signed in as ${userObj.email}`);
      return;
    }

    // Check default account if matches and not terminated
    if (emailInput === 'j.carter88@gmail.com') {
      const userObj = {
        email: 'j.carter88@gmail.com',
        name: 'James Carter',
        balance: 1850.00,
        isLightWebLog: false
      };
      localStorage.removeItem('shopwithscrip_is_logged_out');
      setCurrentUser(userObj);
      setCurrentScreen('app');
      onTriggerNotification("Signed In", "Welcome back, James Carter!");
      addLog(`ShopWithScrip: Signed in as default user j.carter88@gmail.com`);
      return;
    }

    setAuthError('Invalid credentials. Account does not exist or has been terminated.');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const targetEmail = authEmail.trim().toLowerCase();

    if (!targetEmail || !authPassword.trim() || !regFirstName.trim()) {
      setAuthError('Please complete all required fields.');
      return;
    }

    // Remove from terminated list if previously terminated
    const terminatedStr = localStorage.getItem('shopwithscrip_terminated_accounts') || '[]';
    try {
      let terminated: string[] = JSON.parse(terminatedStr);
      terminated = terminated.filter(e => e !== targetEmail);
      localStorage.setItem('shopwithscrip_terminated_accounts', JSON.stringify(terminated));
    } catch (e) {}

    const regStr = localStorage.getItem('shopwithscrip_registered_users') || '[]';
    let regUsers: any[] = [];
    try { regUsers = JSON.parse(regStr); } catch (e) {}
    regUsers.push({
      email: targetEmail,
      password: authPassword.trim(),
      firstName: regFirstName.trim(),
      lastName: regLastName.trim()
    });
    localStorage.setItem('shopwithscrip_registered_users', JSON.stringify(regUsers));

    const userObj = {
      email: targetEmail,
      name: `${regFirstName.trim()} ${regLastName.trim()}`,
      balance: 10.00, // Welcome signup bonus
      isLightWebLog: false
    };
    localStorage.setItem('shopwithscrip_active_user', JSON.stringify(userObj));
    localStorage.removeItem('shopwithscrip_is_logged_out');
    setCurrentUser(userObj);
    setCurrentScreen('app');
    onTriggerNotification("Account Created", "Welcome to ShopWithScrip! $10 balance credited.");
    addLog(`ShopWithScrip: Registered new account ${userObj.email}`);
  };

  const handleLogOut = () => {
    setCurrentUser(null);
    localStorage.removeItem('shopwithscrip_active_user');
    localStorage.setItem('shopwithscrip_is_logged_out', 'true');
    setCurrentScreen('auth');
    setAuthMode('signin');
    onTriggerNotification("Logged Out", "You have been signed out of ShopWithScrip.");
    addLog("ShopWithScrip: User logged out.");
  };

  const handleTerminateAccount = () => {
    const userEmail = currentUser?.email?.toLowerCase()?.trim();

    // 1. Add email to shopwithscrip_terminated_accounts
    if (userEmail) {
      const terminatedStr = localStorage.getItem('shopwithscrip_terminated_accounts') || '[]';
      let terminated: string[] = [];
      try { terminated = JSON.parse(terminatedStr); } catch (e) {}
      if (!terminated.includes(userEmail)) {
        terminated.push(userEmail);
        localStorage.setItem('shopwithscrip_terminated_accounts', JSON.stringify(terminated));
      }
    }

    // 2. Remove active user, linked cards, and set logged out
    localStorage.removeItem('shopwithscrip_active_user');
    localStorage.removeItem('shopwithscrip_linked_cards');
    localStorage.setItem('shopwithscrip_is_logged_out', 'true');

    // 3. Remove user's ecodes from shopwithscrip_delivered_ecodes
    if (userEmail) {
      const deliveredStr = localStorage.getItem('shopwithscrip_delivered_ecodes');
      if (deliveredStr) {
        try {
          const ecodes = JSON.parse(deliveredStr);
          const updated = ecodes.filter((ec: any) => ec.accountEmail?.toLowerCase()?.trim() !== userEmail);
          localStorage.setItem('shopwithscrip_delivered_ecodes', JSON.stringify(updated));
          setDeliveredECodes(updated);
        } catch (e) {}
      }
    }

    // 4. Remove account from purchased_log_accounts (Lightweb logs) if applicable
    if (userEmail) {
      const purchasedStr = localStorage.getItem('purchased_log_accounts');
      if (purchasedStr) {
        try {
          const logs = JSON.parse(purchasedStr);
          const updated = logs.filter((a: any) => 
            !(a.platform === 'ShopWithScrip' && a.username.toLowerCase().trim() === userEmail)
          );
          localStorage.setItem('purchased_log_accounts', JSON.stringify(updated));
        } catch (e) {}
      }

      // 5. Remove account from registered users
      const regStr = localStorage.getItem('shopwithscrip_registered_users');
      if (regStr) {
        try {
          const users = JSON.parse(regStr);
          const updated = users.filter((u: any) => u.email.toLowerCase().trim() !== userEmail);
          localStorage.setItem('shopwithscrip_registered_users', JSON.stringify(updated));
        } catch (e) {}
      }
    }

    // 6. Reset state
    setCurrentUser(null);
    setLinkedCards([]);
    setCurrentScreen('auth');
    setAuthMode('signin');

    onTriggerNotification("Account Terminated", "Your ShopWithScrip account has been terminated and deleted from storage.");
    addLog(`ShopWithScrip: Account ${userEmail || ''} terminated and erased from local storage.`);
  };

  // Helper to read Polynational USD wallet balance and card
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

  // Live sync Polynational Card balance with polynational_wallets
  useEffect(() => {
    const syncPolynationalCard = () => {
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

    syncPolynationalCard();
    const interval = setInterval(syncPolynationalCard, 1000);
    return () => clearInterval(interval);
  }, []);

  // Handle Link Polynational Card
  const handleLinkPolynationalCard = () => {
    setCardAddError('');
    if (linkedCards.length >= 5) {
      setCardAddError('Maximum limit of 5 linked cards reached.');
      return;
    }

    const cardData = getPolynationalCardData();
    const liveBal = getPolynationalUsdBalance();
    const last4 = cardData.number.replace(/\s/g, '').slice(-4) || '1892';

    // Check if Polynational card is already linked
    const existing = linkedCards.find(c => c.institution.includes('Polynational'));
    if (existing) {
      setLinkedCards(prev => prev.map(c => c.id === existing.id ? { ...c, balance: liveBal } : c));
      setIsAddCardOpen(false);
      onTriggerNotification("Card Re-synced", `Polynational Card updated with live balance ($${liveBal.toLocaleString('en-US', { minimumFractionDigits: 2 })}).`);
      return;
    }

    const newCard: ScripLinkedCard = {
      id: 'scrip_pn_card_' + Date.now(),
      institution: 'Polynational Vault Card',
      cardNumber: `•••• •••• •••• ${last4}`,
      expiry: cardData.expiry || '12/32',
      cvv: cardData.cvv || '707',
      balance: liveBal,
      cardColor: 'from-emerald-900 to-teal-950'
    };

    setLinkedCards(prev => [newCard, ...prev]);
    setIsAddCardOpen(false);
    onTriggerNotification("Polynational Card Linked", `Successfully linked Polynational card ending in ${last4}.`);
    addLog(`ShopWithScrip: Linked Polynational card ending in ${last4} with $${liveBal} balance.`);
  };

  // Remove Card
  const handleRemoveCard = (cardId: string) => {
    setLinkedCards(prev => prev.filter(c => c.id !== cardId));
    onTriggerNotification("Card Removed", "Linked card removed from ShopWithScrip.");
  };

  // Add item to cart
  const handleAddToCart = (brand: GiftCardItem, amt: number) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.brand.id === brand.id && i.amount === amt);
      if (existing) {
        return prev.map(i => i.brand.id === brand.id && i.amount === amt ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { brand, amount: amt, qty: 1 }];
    });
    
    onTriggerNotification("Cart Updated", `Added $${amt} ${brand.brand} Gift Card to cart.`);
    setActiveBrandModal(null);
  };

  // Remove item from cart
  const handleRemoveFromCart = (indexToRemove: number) => {
    setCartItems(prev => prev.filter((_, idx) => idx !== indexToRemove));
    onTriggerNotification("Item Removed", "Removed order item from shopping cart.");
  };

  // Calculate cart total
  const cartTotal = cartItems.reduce((sum, item) => sum + (item.amount * item.qty), 0);

  // Checkout Handler with OVERSPEND PROTECTION & Anti-Fraud Security Rule!
  const handleCheckout = () => {
    if (cartItems.length === 0) return;

    // OVERSPEND PROTECTION CHECK:
    // If cart total exceeds total available balance, decline transaction immediately!
    if (cartTotal > totalAvailableBalance) {
      setIsInsufficientBalanceModal(true);
      addLog(`ShopWithScrip: Transaction declined! Cart total ($${cartTotal}) exceeds available balance ($${totalAvailableBalance}).`);
      onTriggerNotification("TRANSACTION DECLINED", "Insufficient ShopWithScrip Balance.");
      return;
    }

    // ANTI-FRAUD RULE CHECK for Lightweb purchased logs > $2000
    if (currentUser?.isLightWebLog && cartTotal > 2000) {
      setIsAccountSuspended(true);
      addLog(`ShopWithScrip Anti-Fraud: Flagged account attempted $${cartTotal} checkout (> $2,000 limit). Suspended account!`);
      onTriggerNotification("ACCOUNT SUSPENDED", "Suspicious transaction detected exceeding $2,000 limit.");
      return;
    }

    // Deduct cost from Available Balance!
    let remainingToDeduct = cartTotal;

    // Deduct from primary user balance first
    if (currentUser) {
      const userDeduct = Math.min(currentUser.balance, remainingToDeduct);
      const newAccBal = currentUser.balance - userDeduct;
      remainingToDeduct -= userDeduct;
      setCurrentUser(prev => prev ? { ...prev, balance: newAccBal } : null);

      // Sync updated balance to purchased_log_accounts in localStorage if Lightweb Log
      const purchasedStr = localStorage.getItem('purchased_log_accounts');
      if (purchasedStr) {
        try {
          let logs = JSON.parse(purchasedStr);
          let changed = false;
          logs = logs.map((l: any) => {
            if (l.platform === 'ShopWithScrip' && l.username.toLowerCase() === currentUser.email.toLowerCase()) {
              changed = true;
              return { ...l, balance: newAccBal };
            }
            return l;
          });
          if (changed) {
            localStorage.setItem('purchased_log_accounts', JSON.stringify(logs));
          }
        } catch (e) {}
      }
    }

    // Deduct remainder from linked cards if needed
    if (remainingToDeduct > 0 && linkedCards.length > 0) {
      setLinkedCards(prevCards => {
        let rem = remainingToDeduct;
        return prevCards.map(card => {
          if (rem <= 0) return card;
          const cardDeduct = Math.min(card.balance, rem);
          rem -= cardDeduct;
          return { ...card, balance: card.balance - cardDeduct };
        });
      });
    }

    // Process e-code delivery (16-digit e-codes: 4 blocks of 4 digits)
    const timeStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newECodes: DeliveredECode[] = [];

    const generate16DigitEcode = () => {
      let digits = '';
      for (let i = 0; i < 16; i++) {
        digits += Math.floor(Math.random() * 10).toString();
      }
      return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8, 12)}-${digits.slice(12, 16)}`;
    };

    cartItems.forEach(item => {
      for (let i = 0; i < item.qty; i++) {
        const code = generate16DigitEcode();
        const pin = Math.floor(1000 + Math.random() * 9000).toString();

        const ecode: DeliveredECode = {
          id: 'ecode_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
          brand: item.brand.brand,
          amount: item.amount,
          code,
          pin,
          deliveredTime: timeStr,
          accountEmail: currentUser?.email?.toLowerCase().trim()
        };

        newECodes.push(ecode);

        // Dispatch e-code delivery email to Gmail app!
        window.dispatchEvent(new CustomEvent('send_virtual_mail', {
          detail: {
            sender: 'ShopWithScrip E-Codes Delivery',
            subject: `Digital Gift Card Delivered — ${item.brand.brand} ($${item.amount})`,
            preview: `Your ${item.brand.brand} $${item.amount} digital gift card e-code is ready!`,
            body: `Dear Valued Customer,\n\nThank you for purchasing on ShopWithScrip E-Commerce Marketplace.\n\nYour Digital E-Code Details:\n- Brand: ${item.brand.brand}\n- Face Value: $${item.amount} USD\n- E-Code: ${code}\n- Security PIN: ${pin}\n- Delivery Timestamp: ${timeStr}\n\nYou can redeem this card directly or sell it on Card Cosmic for instant Nigerian Naira (₦) payout!\n\nThank you for choosing ShopWithScrip.`
          }
        }));
      }
    });

    setDeliveredECodes(prev => [...newECodes, ...prev]);
    setCartItems([]);
    
    onTriggerNotification("Purchase Complete", `Checked out ${newECodes.length} gift cards totaling $${cartTotal}. E-codes sent to Mail app!`);
    addLog(`ShopWithScrip: Successfully checked out $${cartTotal}. Generated ${newECodes.length} e-codes.`);
    setActiveTab('orders');
  };

  const isDark = theme === 'dark';

  return (
    <div className={`flex flex-col h-full font-sans select-none ${
      isDark ? 'bg-zinc-950 text-white' : 'bg-slate-50 text-slate-900'
    }`} id="shopwithscrip_app_container">
      
      {/* Top Header */}
      <div className={`px-3 pb-3 pt-12 border-b flex justify-between items-center shrink-0 shadow-md ${
        isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
      }`}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white text-base font-bold shadow">
            🎁
          </div>
          <div>
            <h2 className="text-xs font-black uppercase tracking-tight">ShopWithScrip</h2>
            <span className="text-[8px] text-emerald-500 font-mono font-bold">Digital Marketplace</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setCurrentScreen(currentScreen === 'settings' ? 'app' : 'settings')}
            className={`p-2 rounded-xl border text-xs transition ${
              isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white' : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
            title="Settings & Profile"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button 
            onClick={() => {
              setCurrentScreen('app');
              setActiveTab('cart');
            }}
            className={`relative p-2 rounded-xl border text-xs transition ${
              isDark ? 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white' : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            {cartItems.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 text-white text-[8px] font-black rounded-full flex items-center justify-center">
                {cartItems.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* AUTHENTICATION SCREEN */}
      {currentScreen === 'auth' ? (
        <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-center max-w-[320px] mx-auto w-full space-y-4 animate-fadeIn">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center text-2xl mx-auto shadow-lg">
              🎁
            </div>
            <h2 className="text-base font-black uppercase tracking-tight">ShopWithScrip Portal</h2>
            <p className="text-[10px] text-emerald-500 font-mono">Sign in or register to manage balance & cards</p>
          </div>

          <div className={`p-4 rounded-3xl border shadow-xl space-y-3 ${
            isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
          }`}>
            <div className="flex rounded-xl bg-zinc-950/20 p-1 border border-zinc-800/30 text-xs font-bold font-mono">
              <button 
                onClick={() => setAuthMode('signin')}
                className={`flex-1 py-1.5 rounded-lg transition ${authMode === 'signin' ? 'bg-emerald-600 text-white shadow' : 'text-zinc-400'}`}
              >
                Sign In
              </button>
              <button 
                onClick={() => setAuthMode('register')}
                className={`flex-1 py-1.5 rounded-lg transition ${authMode === 'register' ? 'bg-emerald-600 text-white shadow' : 'text-zinc-400'}`}
              >
                Register
              </button>
            </div>

            {authError && <p className="text-[9px] text-rose-500 font-bold text-center">{authError}</p>}

            {authMode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-2.5 text-xs">
                <div>
                  <label className="text-[8px] uppercase font-bold text-zinc-400 font-mono block mb-1">Email / Username</label>
                  <input 
                    type="text" 
                    placeholder="j.carter88@gmail.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none focus:border-emerald-500 font-mono ${
                      isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-[8px] uppercase font-bold text-zinc-400 font-mono block mb-1">Password</label>
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none focus:border-emerald-500 font-mono ${
                      isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <p className="text-[8px] text-emerald-500 italic">
                  💡 Tip: Protect your account. Never share your portal credentials or 2FA codes with anyone.
                </p>

                <button 
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md"
                >
                  Sign In to Scrip Wallet
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[8px] uppercase font-bold text-zinc-400 font-mono block mb-1">First Name</label>
                    <input 
                      type="text" 
                      placeholder="James"
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      className={`w-full p-2 rounded-xl border focus:outline-none font-mono ${
                        isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="text-[8px] uppercase font-bold text-zinc-400 font-mono block mb-1">Last Name</label>
                    <input 
                      type="text" 
                      placeholder="Carter"
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      className={`w-full p-2 rounded-xl border focus:outline-none font-mono ${
                        isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[8px] uppercase font-bold text-zinc-400 font-mono block mb-1">Email Address</label>
                  <input 
                    type="email" 
                    placeholder="user@gmail.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className={`w-full p-2 rounded-xl border focus:outline-none font-mono ${
                      isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-[8px] uppercase font-bold text-zinc-400 font-mono block mb-1">Password</label>
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className={`w-full p-2 rounded-xl border focus:outline-none font-mono ${
                      isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md mt-1"
                >
                  Create Scrip Account
                </button>
              </form>
            )}
          </div>
        </div>
      ) : currentScreen === 'settings' ? (
        /* SETTINGS SCREEN */
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <h3 className="text-xs font-black uppercase tracking-wider font-mono">App & Account Settings</h3>
            <button 
              onClick={() => setCurrentScreen('app')}
              className="text-xs font-bold text-emerald-500 hover:underline"
            >
              Done
            </button>
          </div>

          {/* User Profile Card */}
          <div className={`p-3.5 rounded-2xl border space-y-2 ${
            isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-500 flex items-center justify-center font-black text-base">
                {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-black truncate">{currentUser?.name || 'Scrip User'}</h4>
                <p className="text-[9.5px] text-zinc-500 font-mono truncate">{currentUser?.email || 'Guest'}</p>
              </div>
              {currentUser?.isLightWebLog && (
                <span className="text-[8px] font-black uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded font-mono">
                  Lightweb Log
                </span>
              )}
            </div>
          </div>

          {/* Theme Settings */}
          <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
            isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
          }`}>
            <h4 className="text-[10px] font-black uppercase tracking-wider text-zinc-400 font-mono flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-emerald-500" /> Interface Theme
            </h4>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                onClick={() => setTheme('dark')}
                className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 transition ${
                  theme === 'dark' 
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow' 
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                }`}
              >
                🌙 Dark Mode
              </button>
              <button
                onClick={() => setTheme('light')}
                className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 transition ${
                  theme === 'light' 
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow' 
                    : 'bg-slate-100 text-slate-700 border-slate-300'
                }`}
              >
                ☀️ Light Mode
              </button>
            </div>
          </div>

          {/* Log Out & Terminate Account Buttons */}
          <div className="space-y-2 pt-2 border-t border-zinc-800">
            <button
              onClick={handleLogOut}
              className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 font-bold text-xs uppercase tracking-wider rounded-2xl transition cursor-pointer flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Sign Out of ShopWithScrip
            </button>

            <button
              onClick={() => setShowTerminateModal(true)}
              className="w-full py-2.5 bg-rose-600/20 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 font-black text-xs uppercase tracking-wider rounded-2xl transition cursor-pointer flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" /> Terminate Account
            </button>
          </div>
        </div>
      ) : (
        /* MAIN DASHBOARD CONTENT */
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
          
          {/* DASHBOARD TOP AVAILABLE BALANCE BANNER */}
          <div className="p-4 bg-gradient-to-r from-emerald-950 via-teal-950 to-zinc-900 rounded-3xl border border-emerald-500/40 shadow-xl space-y-1.5 relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[8px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30 font-mono">
                  TOTAL AVAILABLE BALANCE
                </span>
                <h1 className="text-2xl font-black text-white font-mono mt-1 tracking-tight">
                  ${totalAvailableBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs text-emerald-400">USD</span>
                </h1>
              </div>

              {currentUser?.isLightWebLog && (
                <span className="text-[8px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 font-mono">
                  Verified Log
                </span>
              )}
            </div>

            <div className="pt-2 border-t border-emerald-500/20 flex justify-between items-center text-[9px] font-mono text-zinc-300">
              <span>Account: <strong>${accountBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></span>
              <span>Linked Cards ({linkedCards.length}): <strong>${cardsTotalBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong></span>
            </div>
          </div>

          {/* Search Bar */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-zinc-500" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Amazon, Apple, Steam, Roblox..."
                className={`w-full border rounded-2xl py-2 pl-8.5 pr-3 text-xs focus:outline-none focus:border-emerald-500 font-mono ${
                  isDark ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto text-[9px] font-bold font-mono">
              {['All', 'Electronics', 'Gaming', 'Retail', 'Clothing', 'Beauty', 'Restaurants'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-xl whitespace-nowrap transition ${
                    selectedCategory === cat 
                      ? 'bg-emerald-600 text-white shadow' 
                      : isDark ? 'bg-zinc-900 text-zinc-400 border border-zinc-800' : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* HOME TAB: Featured Brands */}
          {activeTab === 'home' && (
            <div className="space-y-3.5 animate-fadeIn">
              
              {/* Promo banner */}
              <div className="p-3 bg-gradient-to-r from-emerald-900/40 to-teal-900/40 rounded-2xl border border-emerald-500/30 flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-black text-white">Instant E-Code Delivery</h3>
                  <p className="text-[9px] text-emerald-400 font-mono">Sent directly to Gmail & sellable on Card Cosmic</p>
                </div>
                <button 
                  onClick={() => setActiveTab('cards')}
                  className="px-2.5 py-1 bg-emerald-600 text-white rounded-xl text-[9px] font-bold"
                >
                  Manage Cards
                </button>
              </div>

              {/* Featured Grid */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-zinc-400 font-mono">
                  Popular E-Code Brands
                </h4>

                <div className="grid grid-cols-2 gap-2.5">
                  {brandsList
                    .filter(b => 
                      (selectedCategory === 'All' || b.category === selectedCategory) &&
                      b.brand.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map(brand => (
                      <div 
                        key={brand.id}
                        onClick={() => setActiveBrandModal(brand)}
                        className={`p-3 rounded-2xl bg-gradient-to-br ${brand.color} border border-white/10 shadow-lg space-y-2 cursor-pointer hover:scale-102 transition text-white`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-xl">{brand.logo}</span>
                          <span className="text-[8px] font-bold bg-black/40 px-1.5 py-0.5 rounded text-zinc-300 font-mono">
                            Digital
                          </span>
                        </div>
                        <div>
                          <h4 className="text-xs font-black">{brand.brand}</h4>
                          <span className="text-[8px] opacity-80 font-mono">{brand.category}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

            </div>
          )}

          {/* LINKED CARDS TAB */}
          {activeTab === 'cards' && (
            <div className="space-y-3 animate-fadeIn">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400 font-mono">
                  Linked Bank Cards ({linkedCards.length}/5)
                </h3>
                {linkedCards.length < 5 && (
                  <button 
                    onClick={() => setIsAddCardOpen(true)}
                    className="px-2.5 py-1 bg-emerald-600 text-white rounded-xl text-[9.5px] font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Link Card
                  </button>
                )}
              </div>

              {linkedCards.length === 0 ? (
                <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl text-center space-y-1">
                  <CreditCard className="w-8 h-8 text-zinc-600 mx-auto" />
                  <p className="text-[10px] text-zinc-400 font-mono">No bank cards linked yet.</p>
                </div>
              ) : (
                linkedCards.map(card => (
                  <div 
                    key={card.id}
                    className={`p-3.5 rounded-2xl bg-gradient-to-r ${card.cardColor} border border-white/10 shadow-xl space-y-2 text-white relative`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-wider text-zinc-300">{card.institution}</span>
                        <h4 className="text-xs font-mono font-bold">{card.cardNumber}</h4>
                      </div>
                      <button 
                        onClick={() => handleRemoveCard(card.id)}
                        className="text-rose-400 hover:text-rose-300 p-1"
                        title="Unlink card"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex justify-between items-end pt-1 border-t border-white/10 font-mono text-[9px]">
                      <div>
                        <span className="opacity-70 text-[8px] block">EXP / CVV</span>
                        <span>{card.expiry} • CVV {card.cvv}</span>
                      </div>
                      <div className="text-right">
                        <span className="opacity-70 text-[8px] block">CARD BALANCE</span>
                        <strong className="text-emerald-400 font-bold">${card.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ORDERS TAB: Delivered E-Codes */}
          {activeTab === 'orders' && (() => {
            const userECodes = deliveredECodes.filter(code => {
              if (!currentUser?.email) return false;
              const curEmail = currentUser.email.toLowerCase().trim();
              if (!code.accountEmail) return false;
              return code.accountEmail.toLowerCase().trim() === curEmail;
            });

            return (
              <div className="space-y-3 animate-fadeIn">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400 font-mono">
                  Delivered E-Codes History ({userECodes.length})
                </h3>

                {userECodes.length === 0 ? (
                  <div className={`p-6 border rounded-2xl text-center space-y-1 ${
                    isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
                  }`}>
                    <Gift className="w-8 h-8 text-zinc-600 mx-auto" />
                    <p className="text-[10px] text-zinc-400 font-mono">No gift cards purchased yet.</p>
                  </div>
                ) : (
                  userECodes.map(code => (
                    <div key={code.id} className={`p-3 border rounded-2xl space-y-2 ${
                      isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
                    }`}>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-black">{code.brand} Gift Card</span>
                        <strong className="text-emerald-500 font-mono text-sm">${code.amount} USD</strong>
                      </div>

                      <div className={`p-2.5 rounded-xl border font-mono text-[10px] space-y-1.5 ${
                        isDark ? 'bg-zinc-950 border-zinc-850 text-zinc-300' : 'bg-slate-100 border-slate-200 text-slate-800'
                      }`}>
                        <div className="flex justify-between items-center gap-2">
                          <span>E-Code: <strong className="text-amber-500 font-bold">{code.code}</strong></span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(code.code);
                              setCopiedCodeVal(code.code);
                              setTimeout(() => setCopiedCodeVal(null), 2000);
                            }}
                            className={`px-2 py-0.5 text-[8.5px] font-mono font-bold rounded flex items-center gap-1 transition border cursor-pointer ${
                              copiedCodeVal === code.code
                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                                : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/40'
                            }`}
                          >
                            {copiedCodeVal === code.code ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                            <span>{copiedCodeVal === code.code ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>

                        <div className="flex justify-between items-center gap-2">
                          <span>PIN: <strong className="text-sky-500 font-bold">{code.pin}</strong></span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(code.pin);
                              setCopiedCodeVal(code.pin);
                              setTimeout(() => setCopiedCodeVal(null), 2000);
                            }}
                            className={`px-2 py-0.5 text-[8.5px] font-mono font-bold rounded flex items-center gap-1 transition border cursor-pointer ${
                              copiedCodeVal === code.pin
                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                                : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border-sky-500/40'
                            }`}
                          >
                            {copiedCodeVal === code.pin ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                            <span>{copiedCodeVal === code.pin ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>

                        {(() => {
                          const usedStr = localStorage.getItem('cardcosmic_used_ecodes') || '[]';
                          let usedList: string[] = [];
                          try { usedList = JSON.parse(usedStr); } catch (e) {}
                          const cleanCompare = (s: string) => String(s || '').replace(/[\s-]/g, '').toUpperCase();
                          const isRedeemed = usedList.map(c => cleanCompare(c)).includes(cleanCompare(code.code));

                          return (
                            <div className="flex justify-between items-center pt-1 border-t border-zinc-800/60 text-[8px]">
                              <p className="text-zinc-500">Time: {code.deliveredTime}</p>
                              {isRedeemed ? (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-extrabold uppercase border border-rose-500/30">
                                  🔴 Used (CardCosmic)
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-extrabold uppercase border border-emerald-500/30">
                                  🟢 Active / Valid
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })()}

          {/* CART TAB */}
          {activeTab === 'cart' && (
            <div className="space-y-3 animate-fadeIn">
              <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400 font-mono">
                Shopping Cart ({cartItems.length})
              </h3>

              {cartItems.length === 0 ? (
                <div className={`p-6 border rounded-2xl text-center space-y-1 ${
                  isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
                }`}>
                  <ShoppingCart className="w-8 h-8 text-zinc-600 mx-auto" />
                  <p className="text-[10px] text-zinc-400 font-mono">Your shopping cart is empty.</p>
                </div>
              ) : (
                <>
                  {cartItems.map((item, idx) => (
                    <div key={idx} className={`p-3 border rounded-2xl flex justify-between items-center ${
                      isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
                    }`}>
                      <div>
                        <h4 className="text-xs font-black">{item.brand.brand} Gift Card</h4>
                        <p className="text-[9.5px] text-emerald-500 font-mono">${item.amount} USD x {item.qty}</p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <strong className="text-sm font-black font-mono">
                          ${item.amount * item.qty}
                        </strong>
                        <button
                          onClick={() => handleRemoveFromCart(idx)}
                          className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition cursor-pointer active:scale-95"
                          title="Remove from cart"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="pt-3 border-t border-zinc-800 flex justify-between items-center">
                    <span className="text-xs font-bold text-zinc-400 uppercase font-mono">Total Price:</span>
                    <strong className="text-lg font-black text-emerald-500 font-mono">${cartTotal} USD</strong>
                  </div>

                  <button
                    onClick={handleCheckout}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition shadow-lg cursor-pointer active:scale-95"
                  >
                    Confirm & Checkout E-Codes
                  </button>
                </>
              )}
            </div>
          )}

        </div>
      )}

      {/* Bottom Nav Bar */}
      {currentScreen === 'app' && (
        <div className={`p-2 border-t flex justify-around items-center shrink-0 text-[9px] font-mono font-bold ${
          isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'
        }`}>
          <button 
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center gap-0.5 ${activeTab === 'home' ? 'text-emerald-500' : 'text-zinc-500'}`}
          >
            <Gift className="w-4 h-4" /> Home
          </button>
          <button 
            onClick={() => setActiveTab('cards')}
            className={`flex flex-col items-center gap-0.5 ${activeTab === 'cards' ? 'text-emerald-500' : 'text-zinc-500'}`}
          >
            <CreditCard className="w-4 h-4" /> Cards ({linkedCards.length})
          </button>
          <button 
            onClick={() => setActiveTab('orders')}
            className={`flex flex-col items-center gap-0.5 ${activeTab === 'orders' ? 'text-emerald-500' : 'text-zinc-500'}`}
          >
            <Layers className="w-4 h-4" /> E-Codes
          </button>
          <button 
            onClick={() => setActiveTab('cart')}
            className={`flex flex-col items-center gap-0.5 ${activeTab === 'cart' ? 'text-emerald-500' : 'text-zinc-500'}`}
          >
            <ShoppingCart className="w-4 h-4" /> Cart ({cartItems.length})
          </button>
        </div>
      )}

      {/* BUY DENOMINATION MODAL */}
      {activeBrandModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 max-w-[280px] w-full space-y-3 text-left text-white">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <h3 className="text-xs font-black uppercase">{activeBrandModal.brand} Gift Card</h3>
              <button onClick={() => setActiveBrandModal(null)} className="text-zinc-400 text-sm font-bold">✕</button>
            </div>

            <div className="space-y-1.5">
              <label className="text-[8.5px] uppercase font-bold text-zinc-400 font-mono">Select Denomination ($)</label>
              <div className="grid grid-cols-3 gap-1.5 text-xs font-mono font-bold">
                {[10, 25, 50, 100, 200, 500].map(val => (
                  <button
                    key={val}
                    onClick={() => setSelectedAmount(val)}
                    className={`py-2 rounded-xl border transition ${
                      selectedAmount === val 
                        ? 'bg-emerald-600 text-white border-emerald-400' 
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                    }`}
                  >
                    ${val}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => handleAddToCart(activeBrandModal, selectedAmount)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
            >
              Add ${selectedAmount} Card to Cart
            </button>
          </div>
        </div>
      )}

      {/* ADD CARD MODAL - STRICTLY POLYNATIONAL CARD */}
      {isAddCardOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 max-w-[300px] w-full space-y-3 text-left text-white">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <h3 className="text-xs font-black uppercase text-emerald-400">Link Polynational Card</h3>
              <button onClick={() => setIsAddCardOpen(false)} className="text-zinc-400 text-sm font-bold">✕</button>
            </div>

            <p className="text-[9.5px] text-zinc-300 leading-tight">
              Link your official <strong>Polynational Vault Card</strong>. Available card balance automatically reflects your live Polynational USD wallet.
            </p>

            {cardAddError && <p className="text-[9px] text-rose-500 font-bold">{cardAddError}</p>}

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
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md mt-1 active:scale-95 flex items-center justify-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5" /> Link Official Polynational Card
            </button>
          </div>
        </div>
      )}

      {/* OVERSPEND PROTECTION MODAL */}
      {isInsufficientBalanceModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-rose-500/50 rounded-3xl p-5 max-w-[300px] w-full text-center space-y-3 shadow-2xl animate-scaleIn text-white">
            <div className="w-12 h-12 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-500 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-black text-rose-500 uppercase tracking-wider">
                Transaction Declined
              </h3>
              <p className="text-[10.5px] font-bold text-white">
                Insufficient ShopWithScrip Balance.
              </p>
              <p className="text-[9.5px] text-zinc-400 font-mono pt-1">
                Cart Total (${cartTotal}) exceeds your Available Balance (${totalAvailableBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}).
              </p>
            </div>

            <button
              onClick={() => setIsInsufficientBalanceModal(false)}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold rounded-xl"
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}

      {/* ACCOUNT SUSPENDED ANTI-FRAUD MODAL */}
      {isAccountSuspended && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-rose-500/50 rounded-3xl p-5 max-w-[300px] w-full text-center space-y-3 shadow-2xl animate-scaleIn text-white">
            <div className="w-14 h-14 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-500 mx-auto flex items-center justify-center">
              <ShieldAlert className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-black text-rose-500 uppercase tracking-wider">
                Account Suspended
              </h3>
              <p className="text-[10px] text-zinc-300 font-mono">
                Suspicious Transaction Detected: Single order exceeds maximum limit of $2,000 USD for flagged credential profile.
              </p>
            </div>

            <button
              onClick={() => setIsAccountSuspended(false)}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold rounded-xl"
            >
              Acknowledge Suspension
            </button>
          </div>
        </div>
      )}

      {/* TERMINATE ACCOUNT CONFIRMATION MODAL */}
      {showTerminateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-rose-500/30 rounded-2xl p-5 max-w-[290px] w-full text-center space-y-3 text-white">
            <div className="w-10 h-10 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center mx-auto text-lg font-bold">
              ⚠️
            </div>
            <h3 className="text-xs font-black uppercase text-rose-500">Terminate ShopWithScrip Account</h3>
            <p className="text-[10px] text-zinc-300 leading-normal">
              Are you sure you want to terminate your ShopWithScrip account? This will permanently erase your profile, linked cards, and remove access from local storage.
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
