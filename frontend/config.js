// URL of the backend API.
// Local dev: http://localhost:3000
// After deploying to Render, change this to your Render URL, e.g. https://askbot-backend.onrender.com
window.API_URL =
  location.hostname === "localhost" || location.hostname === "127.0.0.1"
    ? "http://localhost:3000"
    : "https://askbot-backend.onrender.com";
