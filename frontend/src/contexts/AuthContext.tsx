  import React, { createContext, useState, useContext, useEffect } from 'react';
  import axios from 'axios';
  import { User } from '../types';
import { API_BASE, apiErrorMessage } from '../config';

/** Message for a failed login/register call: the server's own words, or a clear fallback. */
function authErrorMessage(error: any, fallback: string): string {
  if (!error?.response) {
    return "Couldn't reach the server. It may be waking up; please try again in a minute.";
  }
  if (error.response.status >= 500) {
    const detail = error.response.data?.detail;
    return typeof detail === 'string' && detail.trim() ? detail : 'Something went wrong on our side. Please try again.';
  }
  return apiErrorMessage(error, fallback);
}

  interface AuthContextType {
    user: User | null;
    setUser: (user: User | null) => void; // <-- Add this line
    isAuthenticated: boolean;
    isAdmin: boolean;
    /** Resolves true on success; throws an Error whose message is safe to show the user. */
    login: (phone: string, password: string) => Promise<boolean>;
    /**
     * Resolves { verificationRequired: true } when an OTP was emailed, or { verificationRequired: false }
     * when the account was created and the user is already logged in. Throws an Error whose message is safe to show the user.
     */
    register: (name: string, phone: string, password: string, email?: string) => Promise<{ verificationRequired: boolean }>;
    verifyOtp: (email: string, otp: string) => Promise<boolean>;
    logout: () => void;
    refreshUser: () => Promise<void>;
    loading: boolean;
  }


  const AuthContext = createContext<AuthContextType>({
    user: null,
    setUser: () => {},
    isAuthenticated: false,
    isAdmin: false,
    login: async () => false,
    register: async () => ({ verificationRequired: true }),
    verifyOtp: async () => false,
    logout: () => {},
    refreshUser: async () => {},
    loading: true,
  });

  export const useAuth = () => useContext(AuthContext);

  export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      // Get the token and user data from localStorage
      const storedUser = localStorage.getItem('user');
      const storedToken = localStorage.getItem('token');
      if (storedUser && storedToken) {
        try {
          // Verify token is valid by checking if it's a valid JWT
          const parts = storedToken.split('.');
          if (parts.length === 3) {
            setUser(JSON.parse(storedUser));
            // Attach the token to axios default headers
            axios.defaults.headers.common = axios.defaults.headers.common || {};
            axios.defaults.headers.common.Authorization = `Bearer ${storedToken}`;
          } else {
            // Invalid token format, clear it
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            console.warn('Invalid token format, cleared localStorage');
          }
        } catch (error) {
          // Error parsing token, clear it
          localStorage.removeItem('user');
          localStorage.removeItem('token');
          console.warn('Error validating token, cleared localStorage');
        }
      }
      setLoading(false);
    }, []);

    const login = async (phone: string, password: string): Promise<boolean> => {
      try {
        setLoading(true);
        const apiUrl = API_BASE;
        const response = await axios.post(`${apiUrl}/api/auth/login`, { phone, password });
        const { user: loggedInUser, token } = response.data;
        // crystal-readymade-production.up.railway.app
        // Save user and token to localStorage
        setUser(loggedInUser);
        localStorage.setItem('user', JSON.stringify(loggedInUser));
        localStorage.setItem('token', token);

        // Set the token in the Axios default headers for future requests
        axios.defaults.headers.common = axios.defaults.headers.common || {};
        axios.defaults.headers.common.Authorization = `Bearer ${token}`;

        return true;
      } catch (error: any) {
        console.error('Login failed:', error);
        throw new Error(authErrorMessage(error, 'Invalid phone number or password.'));
      } finally {
        setLoading(false);
      }
    };

    const register = async (
      name: string,
      phone: string,
      password: string,
      email?: string,
    ): Promise<{ verificationRequired: boolean }> => {
      try {
        setLoading(true);
        const apiUrl = API_BASE;
        const response = await axios.post(`${apiUrl}/api/auth/register`, { name, phone, password, email });
        const data = response.data || {};

        // The account was created straight away (no email verification): log in now.
        if (data.email_verification_required === false && data.token && data.user) {
          setUser(data.user);
          localStorage.setItem('user', JSON.stringify(data.user));
          localStorage.setItem('token', data.token);

          axios.defaults.headers.common = axios.defaults.headers.common || {};
          axios.defaults.headers.common.Authorization = `Bearer ${data.token}`;

          return { verificationRequired: false };
        }

        // Otherwise an OTP was emailed; login happens after verification.
        return { verificationRequired: true };
      } catch (error: any) {
        console.error('Registration failed:', error);
        throw new Error(authErrorMessage(error, 'Could not create your account. Please check your details.'));
      } finally {
        setLoading(false);
      }
    };

    const verifyOtp = async (email: string, otp: string): Promise<boolean> => {
      try {
        setLoading(true);
        const apiUrl = API_BASE;
        const response = await axios.post(`${apiUrl}/api/auth/verify-email`, { email, otp });
        const { user: newUser, token } = response.data;

        setUser(newUser);
        localStorage.setItem('user', JSON.stringify(newUser));
        localStorage.setItem('token', token);

        axios.defaults.headers.common = axios.defaults.headers.common || {};
        axios.defaults.headers.common.Authorization = `Bearer ${token}`;

        return true;
      } catch (error: any) {
        console.error('OTP Verification failed:', error);
        throw error;
      } finally {
        setLoading(false);
      }
    };

    const logout = () => {
      setUser(null);
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      if (axios.defaults.headers.common) {
        delete axios.defaults.headers.common.Authorization;
      }
    };

    const refreshUser = async (): Promise<void> => {
      try {
        const apiUrl = API_BASE;
        const res = await axios.get(`${apiUrl}/api/user/me`);
        const updatedUser: User = res.data.user || res.data;
    
        // Sanity check: Ensure addresses is always an array
        updatedUser.addresses = updatedUser.addresses || [];
    
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
      } catch (error) {
        console.error('Failed to refresh user:', error);
      }
    };
    
    
    const isAuthenticated = !!user;
    const isAdmin = user?.role === 'admin';

    return (
      <AuthContext.Provider
        value={{
          user,
          setUser, // <-- Add this here
          isAuthenticated,
          isAdmin,
          login,
          register,
          verifyOtp,
          logout,
          refreshUser,
          loading,
        }}
      >
        {children}
      </AuthContext.Provider>
    );
  };
