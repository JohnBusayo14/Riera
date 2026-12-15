import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Ensure this path correctly points to the apiClient.js we just updated
import apiClient, { setOnSignedOut } from '../services/apiClient';
import { clearToken, getToken, saveToken } from '../services/tokenStore';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load storage on startup
  useEffect(() => {
    const loadAuthData = async () => {
      try {
        const savedToken = await getToken();
        const savedUser = await AsyncStorage.getItem('agro_user');
        
        if (savedToken && savedUser) {
          setToken(savedToken);
          setCurrentUser(JSON.parse(savedUser));
        }
      } catch (e) {
        console.error("Auth loading error:", e);
      } finally {
        setIsLoading(false);
      }
    };
    loadAuthData();

    // A sign-in lasts 7 days. When the server stops accepting it, go back to the sign-in page.
    setOnSignedOut(() => {
      setToken(null);
      setCurrentUser(null);
    });
    return () => setOnSignedOut(null);
  }, []);

  /**
   * Fetches latest profile from backend and updates local state + storage
   * Useful for updating "isVerified" status or wallet balances
   */
  const refreshUser = async () => {
    try {
      const response = await apiClient.get('/auth/profile');
      
      // Handle standard API response wrappers (e.g., response.data.data)
      const updatedUser = response.data.data || response.data;
      
      if (updatedUser) {
        setCurrentUser(updatedUser);
        await AsyncStorage.setItem('agro_user', JSON.stringify(updatedUser));
        return updatedUser;
      }
    } catch (e) {
      console.error("Failed to refresh user profile:", e.message);
      
      // If the profile fetch fails because the token is invalid (401), log out
      if (e.response?.status === 401) {
        await logout();
      }
      return null;
    }
  };

  const login = async (userData, userToken) => {
    try {
      // Saved before the screens change: requests read the token from storage
      await saveToken(userToken);
      await AsyncStorage.setItem('agro_user', JSON.stringify(userData));
    } catch (e) {
      console.error("Error saving login data:", e);
    }
    setToken(userToken);
    setCurrentUser(userData);
  };

const logout = async () => {
    try {
      // 1. Attempt backend cleanup while token still exists
      const tokenExists = await getToken();
      if (tokenExists) {
        // Takes a driver offline, and stops alerts for this person on this phone
        const results = await Promise.allSettled([
          apiClient.post('/driver/logout-cleanup', {}, { timeout: 3000 }),
          apiClient.post('/auth/logout', {}, { timeout: 3000 }),
        ]);
        results.filter((r) => r.status === 'rejected')
          .forEach((r) => console.log("Backend cleanup skipped or failed:", r.reason?.message));
      }

      // 2. Clear Local State (Crucial: do this AFTER the API call)
      setToken(null);
      setCurrentUser(null);
      
      // 3. Clear storage
      await clearToken();
      await AsyncStorage.removeItem('agro_user');
      
    } catch (e) {
      console.error("Error during logout:", e);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      currentUser, 
      token, 
      isLoading, 
      login, 
      logout, 
      setCurrentUser,
      refreshUser 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);