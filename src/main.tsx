import {StrictMode, useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {installLocalStorageQuotaGuard} from './lib/storageGuard';
import {requestDevicePersistentStorage} from './lib/permanentPhotoVault';
import App from './App.tsx';
import {AdminPortalPage} from './components/AdminPortalPage';
import './index.css';

installLocalStorageQuotaGuard();
requestDevicePersistentStorage();

function checkIsAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.replace(/^#/, '').replace(/\/+$/, '');
  return path === '/admin' || hash === '/admin';
}

function RootRouter() {
  const [isAdmin, setIsAdmin] = useState<boolean>(checkIsAdminRoute);

  useEffect(() => {
    const sync = () => setIsAdmin(checkIsAdminRoute());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  return isAdmin ? <AdminPortalPage /> : <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootRouter />
  </StrictMode>,
);
