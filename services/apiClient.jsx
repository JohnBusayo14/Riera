import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '@env'; 
import { clearToken, getToken } from './tokenStore';

// Set by AuthContext. Called when the server no longer accepts the saved sign-in, so the app shows the sign-in page.
let onSignedOut = null;
export const setOnSignedOut = (handler) => { onSignedOut = handler; };

const apiClient = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
  timeout: 15000, // Added timeout to prevent hanging requests
});

// Request Interceptor: Attach Token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      
      if (!config._silent) {
        if (__DEV__) console.log(`➡️  [API REQUEST] ${config.method?.toUpperCase()} -> ${config.url}`);
      }
    } catch (err) {
      console.error('❌ Token read error:', err);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Success & Global Errors
apiClient.interceptors.response.use(
  (response) => {
    if (!response.config._silent) {
      if (__DEV__) console.log(`✅ [API SUCCESS] ${response.status} <- ${response.config.url}`);
    }
    return response;
  },
  async (error) => {
    const status = error.response?.status;
    const url = error.config?.url || 'unknown';
    const message = error.response?.data?.message || error.message;

    // Log the error for debugging
    if (!error.config?._silent) {
      // A 4xx is an answer that the screen shows to the person. console.error would cover it with a red page in development.
      const log = status >= 400 && status < 500 ? console.log : console.error;
      log(`❌ [API ERROR] ${status || 'Network'} | URL: ${url} | Msg: ${message}`);
    }

    // ─── 401 UNAUTHORIZED LOGIC ───────────────────────────────────────────
    // The server also answers 401 when a driver opens an order that is not theirs ("Access Denied ..."). That is not a sign-out.
    if (status === 401 && !/^access denied/i.test(String(message || ''))) {
      // 1. Don't auto-logout if we are ALREADY trying to log out
      if (url.includes('logout-cleanup') || url.includes('auth/logout')) {
        return Promise.reject(error);
      }

      // 2. Optional: Add a check to see if the token is actually missing 
      // from storage before wiping everything.
      const localToken = await getToken();
      
      if (localToken) {
        console.warn("Unauthorized request detected with valid local token. Potential token expiration.");
        
        // 3. Clear storage and trigger a re-route
        // Use multiRemove to clear user data
        await clearToken();
        await AsyncStorage.removeItem('agro_user');
        onSignedOut?.();
      }
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;