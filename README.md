# Personal Expense Tracker

A comprehensive, feature-rich personal finance management application built with React, TypeScript, and SQLite. Track your expenses, manage accounts, monitor fixed deposits, handle subscriptions, manage properties, track investments, calculate income tax, organize events, and generate detailed financial reports - all while keeping your data completely private and secure.

![Personal Expense Tracker](https://images.pexels.com/photos/4386431/pexels-photo-4386431.jpeg?auto=compress&cs=tinysrgb&w=1200&h=400&fit=crop)

## 🌟 Features

### 💰 **Core Financial Management**
- **Multi-Account Support**: Track savings, current, credit card, and loan accounts
- **Transaction Management**: Record income and expenses with detailed categorization
- **Fixed Deposits**: Manage FDs with flexible return frequencies (monthly, quarterly, yearly, maturity)
- **Subscription Tracking**: Monitor recurring payments with automatic billing reminders
- **Category Management**: Customize income and expense categories with icons and colors

### 🏠 **Property Management**
- **Property Portfolio**: Track multiple properties with detailed information
- **Tax & Bill Management**: Monitor property tax, water tax, sewage tax, and utility bills
- **Due Date Tracking**: Get alerts for upcoming and overdue payments
- **Maintenance Records**: Track painting schedules and maintenance activities
- **Bill History**: Maintain complete payment history for all property-related expenses

### 💼 **Wealth Management**
- **Stock Investments**: Track equity investments, IPOs, rights issues, and bonus shares
- **Portfolio Analytics**: Monitor stock performance, gains/losses, and sector allocation
- **Mutual Funds**: Manage SIP and lumpsum investments with NAV tracking
- **Commodity Investments**: Track gold, silver, and other commodity investments
- **Investment History**: Complete transaction history for all investment activities

### 🧮 **Income Tax Calculator**
- **Dual Regime Support**: Calculate tax for both old and new tax regimes
- **Comprehensive Deductions**: Support for all major tax deductions (80C, 80D, 80G, etc.)
- **Age-Based Calculations**: Different tax slabs for different age groups
- **Regime Comparison**: Side-by-side comparison to choose the better option
- **Tax Planning**: Optimize your tax savings with detailed breakdowns

### 📅 **Event Calendar**
- **Event Management**: Create and manage personal, work, and financial events
- **Recurring Events**: Support for daily, weekly, monthly, and yearly recurring events
- **Category System**: Organize events with customizable categories and colors
- **Reminder System**: Set custom reminders for important events
- **Calendar Views**: Multiple view options (month, week, day, agenda)

### 📊 **Analytics & Reporting**
- **Interactive Dashboard**: Real-time overview of your complete financial health
- **Expense Breakdown**: Visual pie charts and category analysis
- **Monthly Trends**: 12-month trend analysis with income/expense patterns
- **Custom Reports**: Generate reports for any date range across all modules
- **Data Export**: Export transactions and reports to CSV format

### 🔒 **Security & Privacy**
- **Password Protection**: Secure access with encrypted password storage
- **Local Storage**: All data stored locally in your browser (no cloud dependency)
- **Data Encryption**: Passwords hashed using SHA-256
- **Backup & Restore**: Complete data backup and restore functionality

### 🎨 **User Experience**
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **Modern UI**: Clean, intuitive interface with smooth animations
- **Dark/Light Theme**: Automatic theme adaptation with manual toggle
- **Real-time Updates**: Instant balance updates and transaction processing
- **Smart Alerts**: Proactive notifications for due dates, maturities, and important events

## 🚀 Quick Start

### Prerequisites

- **Node.js** (version 18 or higher)
- **npm** or **yarn** package manager
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Local Development Setup

1. **Clone the Repository**
   ```bash
   git clone <repository-url>
   cd personal-expense-tracker
   ```

2. **Install Dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Start Development Server**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

4. **Access the Application**
   - Open your browser and navigate to `http://localhost:5173`
   - On first visit, enter any password to set up your account
   - Start managing your complete financial life!

### Production Build

```bash
# Build for production
npm run build

# Preview production build locally
npm run preview
```

## 🌐 Deployment Options

### Option 1: Static Hosting (Recommended)

**Suitable for**: Netlify, Vercel, GitHub Pages, Firebase Hosting

1. **Build the Application**
   ```bash
   npm run build
   ```

2. **Deploy the `dist` folder** to your hosting provider

3. **Configure Routing** (if needed)
   - For single-page applications, ensure your hosting provider redirects all routes to `index.html`
   - Example Netlify `_redirects` file:
     ```
     /*    /index.html   200
     ```

### Option 2: Shared Hosting (cPanel/FTP)

1. **Build the Application**
   ```bash
   npm run build
   ```

2. **Upload Files**
   - Compress the `dist` folder contents
   - Upload to your hosting provider's public_html directory via FTP or file manager
   - Ensure all files maintain their directory structure

3. **Configure .htaccess** (for Apache servers)
   ```apache
   RewriteEngine On
   RewriteBase /
   RewriteRule ^index\.html$ - [L]
   RewriteCond %{REQUEST_FILENAME} !-f
   RewriteCond %{REQUEST_FILENAME} !-d
   RewriteRule . /index.html [L]
   ```

### Option 3: Docker Deployment

1. **Create Dockerfile**
   ```dockerfile
   FROM nginx:alpine
   COPY dist /usr/share/nginx/html
   COPY nginx.conf /etc/nginx/nginx.conf
   EXPOSE 80
   CMD ["nginx", "-g", "daemon off;"]
   ```

2. **Build and Run**
   ```bash
   docker build -t expense-tracker .
   docker run -p 80:80 expense-tracker
   ```

## 💾 Data Management

### Backup Your Data

#### Method 1: Built-in Export (Recommended)
1. Navigate to **Settings** → **Data Management**
2. Click **Export Backup**
3. Save the generated JSON file securely
4. Store multiple copies in different locations

#### Method 2: Browser Storage Export
```javascript
// Run in browser console
const data = localStorage.getItem('expenseTrackerDB');
const blob = new Blob([data], { type: 'application/json' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'expense-tracker-backup.json';
a.click();
```

### Restore Data

#### Method 1: Built-in Import
1. Navigate to **Settings** → **Data Management**
2. Click **Import Backup**
3. Select your backup JSON file
4. Confirm the import (this will replace existing data)

#### Method 2: Manual Browser Storage Restore
```javascript
// Run in browser console
// Replace 'your-backup-data' with actual backup content
localStorage.setItem('expenseTrackerDB', 'your-backup-data');
location.reload();
```

### Export Specific Data

#### Export Transactions
1. Go to **Transactions** page
2. Apply desired filters (date range, category, etc.)
3. Click **Export CSV**
4. Save the CSV file for external analysis

#### Export Reports
1. Navigate to **Reports & Analytics**
2. Select desired time period
3. Click **Export Report**
4. Choose format (CSV recommended)

### Data Migration

#### Moving to New Device
1. **Export** data from old device using built-in backup
2. **Install** application on new device
3. **Import** backup file on new device
4. **Verify** all data transferred correctly

#### Switching Browsers
1. Export data from current browser
2. Open application in new browser
3. Import the backup file
4. Delete data from old browser if desired

## 🔐 Security Best Practices

### Password Security
- **Use Strong Passwords**: Minimum 12 characters with mixed case, numbers, and symbols
- **Regular Updates**: Change password every 3-6 months
- **Unique Password**: Don't reuse passwords from other accounts
- **Password Manager**: Consider using a password manager for generation and storage

### Data Protection
- **Regular Backups**: Create weekly backups and store them securely
- **Multiple Locations**: Store backups in different physical/cloud locations
- **Encryption**: Consider encrypting backup files before cloud storage
- **Access Control**: Limit who has access to your device and backup files

### Browser Security
- **Keep Updated**: Always use the latest browser version
- **Private Browsing**: Consider using private/incognito mode for sensitive sessions
- **Clear Data**: Regularly clear browser cache and cookies
- **Secure Networks**: Avoid using public Wi-Fi for financial data entry

## 📱 Application Modules

### 1. **Dashboard**
- **Comprehensive Overview**: Real-time view of all financial aspects
- **Smart Alerts**: Tax filing reminders, due dates, and maturity notifications
- **Quick Actions**: Fast access to common tasks
- **Navigation Hub**: Direct links to all modules

### 2. **Transaction Management**
- **Add Transactions**: Beautiful interface for recording income and expenses
- **Transaction History**: Searchable and filterable transaction list
- **Category Assignment**: Automatic and manual categorization
- **Payment Methods**: Track various payment modes

### 3. **Account Management**
- **Multiple Account Types**: Savings, current, credit cards, loans
- **Balance Tracking**: Real-time balance updates
- **Account Details**: Bank information and account numbers
- **Account Analytics**: Performance and usage statistics

### 4. **Fixed Deposits**
- **FD Portfolio**: Complete fixed deposit management
- **Return Tracking**: Monitor interest payments and maturity
- **Maturity Alerts**: Notifications for upcoming maturities
- **Bank Comparison**: Track FDs across multiple banks

### 5. **Subscription Management**
- **Recurring Payments**: Track all subscription services
- **Billing Alerts**: Reminders for upcoming payments
- **Cost Analysis**: Monthly and yearly subscription costs
- **Subscription History**: Complete payment tracking

### 6. **Property Management** *(Information Only)*
- **Property Portfolio**: Manage multiple properties
- **Tax Tracking**: Property, water, sewage tax management
- **Utility Bills**: Electricity and gas bill tracking
- **Maintenance Schedules**: Painting and upkeep reminders
- **Payment History**: Complete bill payment records

### 7. **Wealth Management** *(Information Only)*
- **Stock Investments**: Equity portfolio tracking
- **Mutual Funds**: SIP and lumpsum investment monitoring
- **Commodities**: Gold, silver, and other commodity investments
- **Portfolio Analytics**: Performance tracking and analysis
- **Investment History**: Complete transaction records

### 8. **Income Tax Calculator** *(Information Only)*
- **Dual Regime Calculator**: Old vs New tax regime comparison
- **Comprehensive Deductions**: All major tax-saving options
- **Age-Based Calculations**: Senior citizen and super senior citizen rates
- **Tax Planning**: Optimization suggestions and comparisons

### 9. **Event Calendar** *(Information Only)*
- **Event Management**: Personal, work, and financial events
- **Recurring Events**: Daily, weekly, monthly, yearly patterns
- **Category System**: Customizable event categories with colors
- **Reminder System**: Configurable event reminders
- **Multiple Views**: Month, week, day, and agenda views

### 10. **Categories**
- **Custom Categories**: Create personalized income and expense categories
- **Icon Library**: Beautiful icons for visual categorization
- **Color Coding**: Custom colors for easy identification
- **Category Analytics**: Usage statistics and insights

### 11. **Reports & Analytics**
- **Financial Reports**: Comprehensive income and expense analysis
- **Trend Analysis**: 12-month financial trends
- **Category Breakdown**: Detailed spending patterns
- **Custom Periods**: Flexible date range reporting
- **Export Options**: CSV export for external analysis

### 12. **Settings**
- **Profile Management**: User profile and avatar settings
- **Security Settings**: Password management and security options
- **Theme Preferences**: Light/dark mode selection
- **Data Management**: Backup, restore, and data export options
- **Application Info**: Version and system information

## 🛠️ Development

### Project Structure
```
src/
├── components/          # Reusable UI components
│   ├── Dashboard/      # Dashboard-specific components
│   ├── Layout/         # Layout components (Header, Sidebar)
│   └── ui/             # Common UI components
├── context/            # React Context providers
├── pages/              # Main application pages
├── types/              # TypeScript type definitions
└── utils/              # Utility functions

public/                 # Static assets
dist/                   # Production build output
```

### Available Scripts

```bash
# Development
npm run dev             # Start development server
npm run build           # Build for production
npm run preview         # Preview production build
npm run lint            # Run ESLint

# Testing (if implemented)
npm run test            # Run tests
npm run test:coverage   # Run tests with coverage
```

### Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Database**: SQLite (via sql.js)
- **Charts**: Recharts
- **Calendar**: React Big Calendar
- **Icons**: Lucide React
- **Date Handling**: date-fns, moment
- **Routing**: React Router DOM
- **Build Tool**: Vite
- **Encryption**: CryptoJS

### Adding New Features

1. **Create Feature Branch**
   ```bash
   git checkout -b feature/new-feature-name
   ```

2. **Follow Component Structure**
   - Create components in appropriate directories
   - Add TypeScript types in `src/types/`
   - Update database schema if needed

3. **Test Thoroughly**
   - Test on different screen sizes
   - Verify data persistence
   - Check security implications

4. **Update Documentation**
   - Update README if needed
   - Add inline code comments
   - Document any new APIs

## 🐛 Troubleshooting

### Common Issues

#### Application Won't Load
- **Check Browser Compatibility**: Ensure you're using a modern browser
- **Clear Cache**: Clear browser cache and reload
- **Check Console**: Open browser developer tools for error messages

#### Data Not Saving
- **Storage Quota**: Check if browser storage quota is exceeded
- **Private Mode**: Some browsers restrict storage in private mode
- **Extensions**: Disable browser extensions that might interfere

#### Performance Issues
- **Large Dataset**: Consider archiving old transactions
- **Browser Memory**: Close other tabs and restart browser
- **Device Storage**: Ensure sufficient device storage space

#### Import/Export Problems
- **File Format**: Ensure backup files are valid JSON
- **File Size**: Large files might cause browser memory issues
- **Permissions**: Check file access permissions

### Getting Help

1. **Check Browser Console**: Look for error messages
2. **Verify Data Integrity**: Use built-in data validation
3. **Try Safe Mode**: Disable browser extensions
4. **Create Issue**: Report bugs with detailed information

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support, feature requests, or bug reports:
- Create an issue in the repository
- Include detailed information about your environment
- Provide steps to reproduce any issues

## 🔄 Version History

### v2.0.0 (Current)
- **New Features**:
  - Property Management with tax and bill tracking
  - Comprehensive Wealth Management (Stocks, Mutual Funds, Commodities)
  - Income Tax Calculator with dual regime support
  - Event Calendar with recurring events
  - Enhanced Dashboard with comprehensive overview
- **Improvements**:
  - Better navigation and user experience
  - Smart alerts and reminders
  - Enhanced reporting capabilities
  - Improved mobile responsiveness

### v1.0.0
- Initial release
- Core financial tracking features
- Fixed deposits with flexible returns
- Subscription management
- Basic reporting
- Data backup/restore functionality

## 🎯 Roadmap

### Upcoming Features
- **Investment Analytics**: Advanced portfolio analysis and performance metrics
- **Budget Planning**: Monthly and yearly budget creation and tracking
- **Goal Setting**: Financial goal tracking and progress monitoring
- **Advanced Reporting**: More detailed analytics and insights
- **Data Synchronization**: Optional cloud sync capabilities
- **Mobile App**: Native mobile application development

### Long-term Vision
- **AI-Powered Insights**: Intelligent financial recommendations
- **Integration Options**: Optional integrations with banks and financial institutions
- **Advanced Tax Planning**: Year-round tax optimization suggestions
- **Investment Recommendations**: Personalized investment advice
- **Financial Health Score**: Comprehensive financial wellness tracking

---

**⚠️ Important Security Notice**: This application stores all data locally in your browser. Always create regular backups and ensure your device is secure. Never share your password or backup files with unauthorized individuals.

**💡 Pro Tip**: Set up automated reminders to create weekly backups and review your financial data monthly for the best experience. Use the comprehensive dashboard to get a quick overview of all your financial activities!

**📊 Information Modules**: Property Management, Wealth Management, Income Tax Calculator, and Event Calendar are information-only modules without financial integration. They help you track and organize important financial information manually.