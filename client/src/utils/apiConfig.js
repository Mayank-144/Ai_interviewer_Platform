// Centralized API and Socket configuration
const getBaseUrl = () => {
    let url = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    // Remove trailing slashes
    url = url.replace(/\/+$/, '');
    // If the user appended /api at the end, strip it so we have a clean server root
    url = url.replace(/\/api$/, '');
    return url;
};

export const SERVER_URL = getBaseUrl();
export const API_BASE_URL = `${SERVER_URL}/api`;
export const SOCKET_URL = SERVER_URL;
