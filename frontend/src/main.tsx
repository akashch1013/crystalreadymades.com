import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

// The service worker caches the app for speed. With autoUpdate, registerSW
// reloads the page as soon as a newly deployed version has been installed,
// so visitors never stay on an old copy of the site. It checks hourly, and
// whenever the tab comes back to the foreground (phones keep tabs open for
// days, so that's when an old copy would otherwise linger).
registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    if (!registration) return;
    let lastCheck = Date.now();
    const check = () => {
      if (Date.now() - lastCheck < 30 * 1000) return;
      lastCheck = Date.now();
      registration.update().catch(() => {});
    };
    setInterval(check, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check();
    });
    window.addEventListener('focus', check);
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
