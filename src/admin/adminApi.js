const API_BASE = '/api';
const TOKEN_KEY = 'sakaytime_token';

export async function adminApiRequest(endpoint, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY);

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers
        }
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || result.success === false) {
        throw new Error(result.message || 'The request could not be completed.');
    }

    return result;
}