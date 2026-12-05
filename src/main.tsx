import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';
import './components/navigation-layout.css';
import './components/menu-controls.css';
import './components/profile-banner.css';
import './components/menu-header.css';
import { registerServiceWorker } from './lib/pwa';
import { startGamepadInput } from './lib/gamepad-input';
import { startGamepadMenus } from './lib/gamepad-menu';
import { startTelemetry } from './lib/telemetry';
import { bootAccount, startAccountSync } from './lib/account';

// Signed out this resolves at once. Signed in, the account's save is brought
// in before anything reads local storage (src/lib/account.ts).
void bootAccount().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode><App /></React.StrictMode>,
  );
  startAccountSync();
});

// A controller walks the menus and plays the rounds; nothing is polled until one is connected.
startGamepadInput(); startGamepadMenus();

// Anonymous counts of what gets played and for how long; off in development.
startTelemetry();

// Caches the build so an installed blockplaySG opens without a network.
registerServiceWorker();
