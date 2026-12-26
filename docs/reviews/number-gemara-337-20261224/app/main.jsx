import 'virtual:shell-css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import '../../number-page-live-337-20261224/app/fonts.css';
import '../../number-crossings-337-20261224/app/cross.css';
import './gemara.css';

createRoot(document.getElementById('root')).render(<MemoryRouter><App /></MemoryRouter>);
