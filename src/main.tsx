import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {installLocalStorageQuotaGuard} from './lib/storageGuard';
import {requestDevicePersistentStorage} from './lib/permanentPhotoVault';
import App from './App.tsx';
import {AdminPortalPage} from './components/AdminPortalPage';
import './index.css';

installLocalStorageQuotaGuard();
requestDevicePersistentStorage();

const isAdminRoute =
  typeof window !== 'undefined' &&
  window.location.pathname.replace(/\/+$/, '') === '/admin';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdminRoute ? <AdminPortalPage /> : <App />}
  </StrictMode>,
);
