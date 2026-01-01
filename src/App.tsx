import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { DatabaseProvider } from './context/DatabaseContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import LoginForm from './components/LoginForm';
import MainLayout from './components/Layout/MainLayout';
import Dashboard from './pages/Dashboard';
import AddTransaction from './pages/AddTransaction';
import Transactions from './pages/Transactions';
import Accounts from './pages/Accounts';
import FixedDeposits from './pages/FixedDeposits';
import Subscriptions from './pages/Subscriptions';
import Categories from './pages/Categories';
import PropertyManagement from './pages/PropertyManagement';
import WealthManagement from './pages/WealthManagement';
import IncomeTaxCalculator from './pages/IncomeTaxCalculator';
import EventCalendar from './pages/EventCalendar';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

const AppContent: React.FC = () => {
  const { isAuthenticated, isInitialized } = useAuth();

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginForm />;
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="add-transaction" element={<AddTransaction />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="accounts" element={<Accounts />} />
          <Route path="fixed-deposits" element={<FixedDeposits />} />
          <Route path="subscriptions" element={<Subscriptions />} />
          <Route path="categories" element={<Categories />} />
          <Route path="property-management" element={<PropertyManagement />} />
          <Route path="wealth-management" element={<WealthManagement />} />
          <Route path="income-tax-calculator" element={<IncomeTaxCalculator />} />
          <Route path="event-calendar" element={<EventCalendar />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <DatabaseProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </DatabaseProvider>
    </ThemeProvider>
  );
};

export default App;