// API base URL. Defaults to the production backend; set VITE_API_URL
// (e.g. in .env.local) to point a local build at another backend.
export const BaseUrl = import.meta.env.VITE_API_URL || 'https://order-craft-backend-1.onrender.com'
//export const BaseUrl = 'http://localhost:3123'
//export const BaseUrl = 'https://api.order-craft.net'
