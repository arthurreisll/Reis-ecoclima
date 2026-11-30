window.REIS_CONFIG = {
  apiBase: window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : "https://reis-nature-api.onrender.com"
};
