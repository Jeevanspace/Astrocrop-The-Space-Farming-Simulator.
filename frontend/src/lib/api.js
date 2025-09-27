const API = import.meta.env.VITE_API || 'http://localhost:8000'
export const fetchJSON = (url, opts={}) => fetch(API+url, {headers:{'Content-Type':'application/json'}, ...opts}).then(r=>{ if(!r.ok) throw new Error('Network response not ok'); return r.json() })
export const fetchRaw = (url) => fetch((import.meta.env.VITE_API || 'http://localhost:8000')+url).then(r=>{ if(!r.ok) throw new Error('Network response not ok'); return r.text() })
