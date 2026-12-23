import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {installLocalStorageQuotaGuard} from './lib/storageGuard';
import {requestDevicePersistentStorage} from './lib/permanentPhotoVault';
import App from './App.tsx';
import './index.css';

installLocalStorageQuotaGuard();
requestDevicePersistentStorage();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
