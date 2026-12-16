import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { installTestKeys } from './ui/testkeys';
import './styles.css';
import './a11y.css';

installTestKeys();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
