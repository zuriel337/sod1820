import './replay.js';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App2029 from '../../../../src/App2029.jsx';
import './skin.css';

document.documentElement.dataset.royal337 = '';
try { document.documentElement.dataset.alt337 = localStorage.getItem('alt337') || 'a'; } catch { document.documentElement.dataset.alt337 = 'a'; }
// Gold-leaf paint for the canonical symbols in the illuminated alternative (paint only, the paths are the product's).
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><linearGradient id="leaf337" gradientUnits="userSpaceOnUse" x1="4" y1="2" x2="18" y2="22"><stop offset="0" stop-color="#fff6d2"/><stop offset=".45" stop-color="#ffd77d"/><stop offset=".7" stop-color="#d99a35"/><stop offset="1" stop-color="#ffe7a8"/></linearGradient></defs></svg>');
// The product router owns the address; open it on the calculator with a sample word.
const q = new URLSearchParams(location.search).get('q') ?? 'משיח';
if (location.pathname !== '/gematria') history.replaceState(null, '', '/gematria?q=' + encodeURIComponent(q));
createRoot(document.getElementById('root')).render(<StrictMode><App2029 /></StrictMode>);
