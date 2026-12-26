import 'virtual:shell-css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './fonts.css';
import './cross.css';

createRoot(document.getElementById('root')).render(<App />);
