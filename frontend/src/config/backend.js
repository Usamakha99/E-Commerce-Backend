// Centralized backend base URL for API + static uploads.
// Override with VITE_API_URL for the deployed API.
export const BACKEND_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5051").replace(/\/$/, "");

export const productUploadUrl = (filename) => {
  if (!filename) return "";
  return `${BACKEND_BASE}/uploads/products/${encodeURIComponent(filename)}`;
};


