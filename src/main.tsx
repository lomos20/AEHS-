import {createRoot} from 'react-dom/client';
import {Capacitor} from '@capacitor/core';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary';
import {I18nProvider} from './contexts/I18nContext';
import {resolveInitialLanguage} from './utils/i18n';
import {installGlobalErrorHandlers} from './utils/clientErrorReporter';
import {initNativeAndroid} from './utils/nativeAndroid';
import './index.css';

initNativeAndroid();
installGlobalErrorHandlers();

if (typeof window !== 'undefined' && 'caches' in window) {
  window.caches
    .delete('aehs-local-images')
    .catch(() => {});
}

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.DEV || Capacitor.isNativePlatform()) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((r) => r.unregister()))
      .catch(() => {});
  } else {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((r) => r.update().catch(() => {})))
      .catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(
  <I18nProvider initialLanguage={resolveInitialLanguage()}>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </I18nProvider>
);
