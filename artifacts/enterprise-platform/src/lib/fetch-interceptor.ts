// Intercept all fetch calls to automatically attach the JWT token
const originalFetch = window.fetch;

window.fetch = async (...args) => {
  const [resource, config] = args;
  
  const token = localStorage.getItem('token');
  if (token) {
    const newConfig = { ...config } || {};
    newConfig.headers = {
      ...newConfig.headers,
      Authorization: `Bearer ${token}`
    };
    return originalFetch(resource, newConfig as RequestInit);
  }
  
  return originalFetch(...args);
};

export {};
