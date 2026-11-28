import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/stix-two-text/400.css';
import '@fontsource/stix-two-text/600.css';
import '@fontsource/stix-two-text/700.css';
import '@fontsource/stix-two-math/400.css';
import './styles.css';
import './theme-oled.css';
import './classwiz.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
