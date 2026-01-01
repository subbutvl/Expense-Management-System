import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import CryptoJS from 'crypto-js';
import { useDatabase } from './DatabaseContext';
import { AuthContextType } from '../types';

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const { db, isInitialized: dbInitialized, executeQuery, executeTransaction } = useDatabase();

  const hashPassword = (password: string): string => {
    return CryptoJS.SHA256(password).toString();
  };

  const checkExistingUser = async (): Promise<boolean> => {
    if (!db) return false;
    
    try {
      const users = await executeQuery('SELECT id FROM users LIMIT 1');
      return users.length > 0;
    } catch (error) {
      console.error('Error checking existing user:', error);
      return false;
    }
  };

  const createDefaultUser = async (password: string): Promise<void> => {
    const id = crypto.randomUUID();
    const passwordHash = hashPassword(password);
    const now = new Date().toISOString();

    await executeTransaction([
      {
        sql: 'INSERT INTO users (id, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)',
        params: [id, passwordHash, now, now]
      }
    ]);
  };

  const login = async (password: string): Promise<boolean> => {
    if (!db) return false;

    try {
      const hasUser = await checkExistingUser();
      
      if (!hasUser) {
        // First time setup - create user with provided password
        await createDefaultUser(password);
        setIsAuthenticated(true);
        return true;
      }

      // Verify password
      const users = await executeQuery('SELECT password_hash FROM users LIMIT 1');
      if (users.length === 0) return false;

      const storedHash = users[0].password_hash;
      const providedHash = hashPassword(password);

      if (storedHash === providedHash) {
        setIsAuthenticated(true);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const changePassword = async (oldPassword: string, newPassword: string): Promise<boolean> => {
    if (!db || !isAuthenticated) return false;

    try {
      const users = await executeQuery('SELECT password_hash FROM users LIMIT 1');
      if (users.length === 0) return false;

      const storedHash = users[0].password_hash;
      const oldPasswordHash = hashPassword(oldPassword);

      if (storedHash !== oldPasswordHash) {
        return false;
      }

      const newPasswordHash = hashPassword(newPassword);
      const now = new Date().toISOString();

      await executeTransaction([
        {
          sql: 'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = (SELECT id FROM users LIMIT 1)',
          params: [newPasswordHash, now]
        }
      ]);

      return true;
    } catch (error) {
      console.error('Change password error:', error);
      return false;
    }
  };

  useEffect(() => {
    if (dbInitialized) {
      setIsInitialized(true);
    }
  }, [dbInitialized]);

  const value: AuthContextType = {
    isAuthenticated,
    login,
    logout,
    changePassword,
    isInitialized
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};