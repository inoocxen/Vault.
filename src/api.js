const API_PORT = process.env.VITE_API_PORT || 3000;
export const API_BASE_URL = `http://127.0.0.1:${API_PORT}/api`;

export const apiFetch = async (endpoint, options = {}, retries = 3) => {
  const url = `${API_BASE_URL}${endpoint}`;
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    
    const text = await response.text();
    const data = text ? JSON.parse(text) : {};

    if (!response.ok) {
      throw new Error(data.error || data.message || `HTTP error! status: ${response.status}`);
    }

    if (data && data.status === 'success' && data.data !== undefined) {
      return data.data;
    }
    return data;
  } catch (error) {
    if (retries > 0) {
      await new Promise(res => setTimeout(res, 500));
      return apiFetch(endpoint, options, retries - 1);
    }
    console.error('API Request Failed:', error);
    throw new Error('Cannot connect to the server. Please ensure the backend is running.');
  }
};
