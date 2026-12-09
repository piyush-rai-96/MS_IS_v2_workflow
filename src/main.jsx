import React from 'react';
import ReactDOM from 'react-dom/client';
import 'impact-ui/dist/styles/style.css';
import './proto.css';
import './app.css';
import App from './App.jsx';
import { AppProvider } from './store.jsx';
import { checkDemoData } from './demoData.js';

/* while hardcoding data, this says what does not reconcile */
if (import.meta.env.DEV) {
  const issues = checkDemoData();
  if (issues.length) console.warn('[demoData] fix these before demoing:\n- ' + issues.join('\n- '));
  else console.info('[demoData] consistent');
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>
);
