import 'virtual:shell-css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import './fonts.css';
import './layout.css';

createRoot(document.getElementById('root')).render(<MemoryRouter><App /></MemoryRouter>);
