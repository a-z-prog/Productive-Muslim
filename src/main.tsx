import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// /preview/ শুধু টেস্টের জন্য। মূল সাইটের service worker এখানে পেজ আটকে দেয়,
// তাই প্রিভিউতে service worker চালু না করে পুরনোটা সরিয়ে দেওয়া হয়।
const isPreview = window.location.pathname.includes('/preview/');

if (isPreview) {
  const sw = navigator.serviceWorker;
  if (sw) {
    const hadController = !!sw.controller;
    sw.getRegistrations()
      .then(async (regs) => {
        await Promise.all(regs.map((r) => r.unregister()));
        let alreadyReloaded = false;
        try {
          alreadyReloaded = sessionStorage.getItem('pm-preview-reloaded') === '1';
          sessionStorage.setItem('pm-preview-reloaded', '1');
        } catch {
          // storage না থাকলেও চলবে
        }
        if (hadController && !alreadyReloaded) {
          window.location.reload();
        }
      })
      .catch(() => {});
  }
} else {
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(<App />);
