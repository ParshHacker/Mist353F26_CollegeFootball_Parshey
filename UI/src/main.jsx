import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { Toaster } from 'sonner';
// Shared styles load first, so each component's own CSS can override them
import './styles/tokens.css';
import './styles/global.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
    {/* One Toaster for the whole app; call toast() from anywhere */}
    <Toaster position="bottom-right" theme="light" closeButton />
  </StrictMode>,
);
