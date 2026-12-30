import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

registerSW({
  immediate: true,
  onRegisterError() {
    // Ignore registration issues on restricted iframes or preview environments
  },
});

createRoot(document.getElementById('root')!).render(<App />);
