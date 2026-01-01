import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

const MainLayout: React.FC = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const location = useLocation();

  // Handle responsive behavior
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileSidebarOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  const toggleMobileSidebar = () => {
    setIsMobileSidebarOpen(!isMobileSidebarOpen);
  };

  // Get page title and subtitle based on current route
  const getPageInfo = () => {
    switch (location.pathname) {
      case '/':
        return { title: 'Dashboard', subtitle: 'Welcome to your personal expense tracker' };
      case '/add-transaction':
        return { title: 'Add Transaction', subtitle: 'Record your income or expense with beautiful interface' };
      case '/transactions':
        return { title: 'Transactions', subtitle: 'View and manage all your transactions' };
      case '/accounts':
        return { title: 'Accounts', subtitle: 'Manage your bank accounts and financial accounts' };
      case '/fixed-deposits':
        return { title: 'Fixed Deposits', subtitle: 'Manage your fixed deposits and track returns' };
      case '/subscriptions':
        return { title: 'Subscriptions', subtitle: 'Manage your recurring subscriptions and payments' };
      case '/categories':
        return { title: 'Categories', subtitle: 'Manage your income and expense categories with beautiful icons' };
      case '/property-management':
        return { title: 'Property Management', subtitle: 'Manage your properties and track important dates' };
      case '/wealth-management':
        return { title: 'Wealth Management', subtitle: 'Track your investments in stocks, mutual funds, and commodities' };
      case '/income-tax-calculator':
        return { title: 'Income Tax Calculator', subtitle: 'Calculate your income tax for both old and new regime' };
      case '/event-calendar':
        return { title: 'Event Calendar', subtitle: 'Manage your events and appointments with recurring options' };
      case '/reports':
        return { title: 'Reports & Analytics', subtitle: 'Analyze your financial patterns and trends' };
      case '/settings':
        return { title: 'Settings', subtitle: 'Manage your account and application preferences' };
      default:
        return { title: '', subtitle: '' };
    }
  };

  const { title, subtitle } = getPageInfo();

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar 
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        onToggle={toggleSidebar}
        onMobileToggle={toggleMobileSidebar}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          title={title}
          subtitle={subtitle}
          onMenuClick={toggleMobileSidebar}
          onSidebarToggle={toggleSidebar}
          isSidebarCollapsed={isSidebarCollapsed}
        />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 dark:bg-gray-900">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;