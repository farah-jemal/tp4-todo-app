// En local (localhost), garde '' pour utiliser proxy.config.json vers http://localhost:3000.
// En ligne (GitHub Pages / Vercel), pointe vers votre backend Render en production.
export const API_BASE_URL =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? ''
    : 'https://tp4-todo-api.onrender.com';
