import React, { useState, useEffect } from 'react';
import { 
  Plus, Edit, Trash2, MapPin, Calendar, AlertCircle, Building, 
  Zap, Droplets, Flame, PaintBucket, Grid, List, Eye, Info
} from 'lucide-react';
import { format, differenceInDays, addYears } from 'date-fns';
import DatePicker from '../components/ui/DatePicker';
import { useDatabase } from '../context/DatabaseContext';
import { Property, PropertyBillHistory } from '../types';

const PropertyManagement: React.FC = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [billHistory, setBillHistory] = useState<PropertyBillHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [showBillForm, setShowBillForm] = useState(false);
  const [selectedPropertyForBill, setSelectedPropertyForBill] = useState<string>('');
  
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    registered_to_name: '',
    property_tax_date: '',
    water_tax_date: '',
    sewage_tax_date: '',
    eb_date: '',
    eb_registered_to_name: '',
    eb_number: '',
    gas_connection_number: '',
    gas_registered_to_name: '',
    last_painted_date: '',
    next_painting_date: '',
    notes: ''
  });

  const [billFormData, setBillFormData] = useState({
    property_id: '',
    bill_type: 'property_tax' as 'property_tax' | 'water_tax' | 'sewage_tax' | 'electricity' | 'gas',
    invoice_number: '',
    amount: '',
    paid_date: new Date().toISOString().split('T')[0],
    payment_mode: '',
    notes: ''
  });

  const { executeQuery, executeTransaction } = useDatabase();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [propertiesData, billHistoryData] = await Promise.all([
        executeQuery('SELECT * FROM properties ORDER BY name'),
        executeQuery(`
          SELECT bh.*, p.name as property_name 
          FROM property_bill_history bh 
          LEFT JOIN properties p ON bh.property_id = p.id 
          ORDER BY bh.paid_date DESC
        `)
      ]);

      setProperties(propertiesData);
      setBillHistory(billHistoryData);
    } catch (error) {
      console.error('Error loading property data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.address || !formData.registered_to_name) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const now = new Date().toISOString();

      if (editingProperty) {
        await executeTransaction([
          {
            sql: `UPDATE properties SET 
                  name = ?, address = ?, registered_to_name = ?, property_tax_date = ?,
                  water_tax_date = ?, sewage_tax_date = ?, eb_date = ?, eb_registered_to_name = ?,
                  eb_number = ?, gas_connection_number = ?, gas_registered_to_name = ?,
                  last_painted_date = ?, next_painting_date = ?, notes = ?, updated_at = ?
                  WHERE id = ?`,
            params: [
              formData.name,
              formData.address,
              formData.registered_to_name,
              formData.property_tax_date || null,
              formData.water_tax_date || null,
              formData.sewage_tax_date || null,
              formData.eb_date || null,
              formData.eb_registered_to_name || null,
              formData.eb_number || null,
              formData.gas_connection_number || null,
              formData.gas_registered_to_name || null,
              formData.last_painted_date || null,
              formData.next_painting_date || null,
              formData.notes || null,
              now,
              editingProperty.id
            ]
          }
        ]);
      } else {
        const id = crypto.randomUUID();
        await executeTransaction([
          {
            sql: `INSERT INTO properties 
                  (id, name, address, registered_to_name, property_tax_date, water_tax_date,
                   sewage_tax_date, eb_date, eb_registered_to_name, eb_number, gas_connection_number,
                   gas_registered_to_name, last_painted_date, next_painting_date, notes, created_at, updated_at)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            params: [
              id,
              formData.name,
              formData.address,
              formData.registered_to_name,
              formData.property_tax_date || null,
              formData.water_tax_date || null,
              formData.sewage_tax_date || null,
              formData.eb_date || null,
              formData.eb_registered_to_name || null,
              formData.eb_number || null,
              formData.gas_connection_number || null,
              formData.gas_registered_to_name || null,
              formData.last_painted_date || null,
              formData.next_painting_date || null,
              formData.notes || null,
              now,
              now
            ]
          }
        ]);
      }

      await loadData();
      resetForm();
    } catch (error) {
      console.error('Error saving property:', error);
      alert('Error saving property. Please try again.');
    }
  };

  const handleBillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!billFormData.property_id || !billFormData.invoice_number || !billFormData.amount || !billFormData.payment_mode) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      const amount = parseFloat(billFormData.amount);

      await executeTransaction([
        {
          sql: `INSERT INTO property_bill_history 
                (id, property_id, bill_type, invoice_number, amount, paid_date, payment_mode, notes, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          params: [
            id,
            billFormData.property_id,
            billFormData.bill_type,
            billFormData.invoice_number,
            amount,
            billFormData.paid_date,
            billFormData.payment_mode,
            billFormData.notes || null,
            now,
            now
          ]
        }
      ]);

      await loadData();
      resetBillForm();
    } catch (error) {
      console.error('Error saving bill:', error);
      alert('Error saving bill. Please try again.');
    }
  };

  const deleteProperty = async (id: string) => {
    if (!confirm('Are you sure you want to delete this property? This will also delete all associated bill history.')) {
      return;
    }

    try {
      await executeTransaction([
        { sql: 'DELETE FROM property_bill_history WHERE property_id = ?', params: [id] },
        { sql: 'DELETE FROM properties WHERE id = ?', params: [id] }
      ]);
      await loadData();
    } catch (error) {
      console.error('Error deleting property:', error);
    }
  };

  const deleteBill = async (id: string) => {
    if (!confirm('Are you sure you want to delete this bill record?')) {
      return;
    }

    try {
      await executeTransaction([
        { sql: 'DELETE FROM property_bill_history WHERE id = ?', params: [id] }
      ]);
      await loadData();
    } catch (error) {
      console.error('Error deleting bill:', error);
    }
  };

  const editProperty = (property: Property) => {
    setEditingProperty(property);
    setFormData({
      name: property.name,
      address: property.address,
      registered_to_name: property.registered_to_name,
      property_tax_date: property.property_tax_date || '',
      water_tax_date: property.water_tax_date || '',
      sewage_tax_date: property.sewage_tax_date || '',
      eb_date: property.eb_date || '',
      eb_registered_to_name: property.eb_registered_to_name || '',
      eb_number: property.eb_number || '',
      gas_connection_number: property.gas_connection_number || '',
      gas_registered_to_name: property.gas_registered_to_name || '',
      last_painted_date: property.last_painted_date || '',
      next_painting_date: property.next_painting_date || '',
      notes: property.notes || ''
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      registered_to_name: '',
      property_tax_date: '',
      water_tax_date: '',
      sewage_tax_date: '',
      eb_date: '',
      eb_registered_to_name: '',
      eb_number: '',
      gas_connection_number: '',
      gas_registered_to_name: '',
      last_painted_date: '',
      next_painting_date: '',
      notes: ''
    });
    setEditingProperty(null);
    setShowAddForm(false);
  };

  const resetBillForm = () => {
    setBillFormData({
      property_id: '',
      bill_type: 'property_tax',
      invoice_number: '',
      amount: '',
      paid_date: new Date().toISOString().split('T')[0],
      payment_mode: '',
      notes: ''
    });
    setSelectedPropertyForBill('');
    setShowBillForm(false);
  };

  const getDaysUntilDate = (dateString: string) => {
    if (!dateString) return null;
    return differenceInDays(new Date(dateString), new Date());
  };

  const getDateStatus = (dateString: string, label: string) => {
    if (!dateString) return null;
    
    const daysUntil = getDaysUntilDate(dateString);
    if (daysUntil === null) return null;
    
    if (daysUntil < 0) {
      return { status: `${label} Overdue`, color: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400', urgent: true };
    } else if (daysUntil === 0) {
      return { status: `${label} Due Today`, color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400', urgent: true };
    } else if (daysUntil <= 30) {
      return { status: `${label} Due Soon`, color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400', urgent: false };
    } else {
      return { status: `${label} OK`, color: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400', urgent: false };
    }
  };

  const getBillTypeIcon = (billType: string) => {
    switch (billType) {
      case 'property_tax':
        return Building;
      case 'water_tax':
        return Droplets;
      case 'sewage_tax':
        return Droplets;
      case 'electricity':
        return Zap;
      case 'gas':
        return Flame;
      default:
        return Building;
    }
  };

  const getBillTypeColor = (billType: string) => {
    switch (billType) {
      case 'property_tax':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400';
      case 'water_tax':
        return 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-800 dark:text-cyan-400';
      case 'sewage_tax':
        return 'bg-teal-100 dark:bg-teal-900/30 text-teal-800 dark:text-teal-400';
      case 'electricity':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400';
      case 'gas':
        return 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400';
      default:
        return 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-400';
    }
  };

  const getPropertyStats = () => {
    const totalProperties = properties.length;
    const upcomingDues = properties.reduce((count, property) => {
      const dates = [
        property.property_tax_date,
        property.water_tax_date,
        property.sewage_tax_date,
        property.eb_date
      ];
      
      return count + dates.filter(date => {
        if (!date) return false;
        const daysUntil = getDaysUntilDate(date);
        return daysUntil !== null && daysUntil <= 30 && daysUntil >= 0;
      }).length;
    }, 0);

    const overdueDates = properties.reduce((count, property) => {
      const dates = [
        property.property_tax_date,
        property.water_tax_date,
        property.sewage_tax_date,
        property.eb_date
      ];
      
      return count + dates.filter(date => {
        if (!date) return false;
        const daysUntil = getDaysUntilDate(date);
        return daysUntil !== null && daysUntil < 0;
      }).length;
    }, 0);

    const totalBillsThisYear = billHistory.filter(bill => {
      const billYear = new Date(bill.paid_date).getFullYear();
      const currentYear = new Date().getFullYear();
      return billYear === currentYear;
    }).length;

    return {
      totalProperties,
      upcomingDues,
      overdueDates,
      totalBillsThisYear
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const stats = getPropertyStats();

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="p-6 space-y-6">
        {/* Information Banner */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
          <div className="flex items-center space-x-3">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-medium text-blue-800 dark:text-blue-300">Information Only</h3>
              <p className="text-sm text-blue-600 dark:text-blue-400">
                This page is for information tracking only. There is no financial integration with the main expense tracking system.
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        {properties.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Properties</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalProperties}</p>
                </div>
                <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                  <Building className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Upcoming Dues</p>
                  <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.upcomingDues}</p>
                </div>
                <div className="p-3 bg-orange-50 dark:bg-orange-900/30 rounded-lg">
                  <Calendar className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Overdue Items</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.overdueDates}</p>
                </div>
                <div className="p-3 bg-red-50 dark:bg-red-900/30 rounded-lg">
                  <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Bills This Year</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.totalBillsThisYear}</p>
                </div>
                <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                  <MapPin className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons and View Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          {/* View Toggle */}
          <div className="flex items-center space-x-2 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={() => setViewMode('card')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md transition-all duration-200 ${
                viewMode === 'card'
                  ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span className="text-sm font-medium">Cards</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md transition-all duration-200 ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <List className="w-4 h-4" />
              <span className="text-sm font-medium">Table</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3">
            <button
              onClick={() => setShowBillForm(true)}
              className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Bill
            </button>
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Property
            </button>
          </div>
        </div>

        {/* Add/Edit Property Form */}
        {showAddForm && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {editingProperty ? 'Edit Property' : 'Add New Property'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Property Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="e.g., Main Residence"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Registered To *
                  </label>
                  <input
                    type="text"
                    value={formData.registered_to_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, registered_to_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="Owner's name"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Address *
                  </label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    rows={2}
                    placeholder="Complete property address"
                    required
                  />
                </div>

                {/* Tax Dates */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Property Tax Due Date
                  </label>
                  <DatePicker
                    value={formData.property_tax_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, property_tax_date: date }))}
                    placeholder="Select property tax due date"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Water Tax Due Date
                  </label>
                  <DatePicker
                    value={formData.water_tax_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, water_tax_date: date }))}
                    placeholder="Select water tax due date"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Sewage Tax Due Date
                  </label>
                  <DatePicker
                    value={formData.sewage_tax_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, sewage_tax_date: date }))}
                    placeholder="Select sewage tax due date"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Electricity Bill Due Date
                  </label>
                  <DatePicker
                    value={formData.eb_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, eb_date: date }))}
                    placeholder="Select EB due date"
                  />
                </div>

                {/* Utility Details */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    EB Registered To
                  </label>
                  <input
                    type="text"
                    value={formData.eb_registered_to_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, eb_registered_to_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="EB account holder name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    EB Number
                  </label>
                  <input
                    type="text"
                    value={formData.eb_number}
                    onChange={(e) => setFormData(prev => ({ ...prev, eb_number: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="Electricity connection number"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Gas Connection Number
                  </label>
                  <input
                    type="text"
                    value={formData.gas_connection_number}
                    onChange={(e) => setFormData(prev => ({ ...prev, gas_connection_number: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="Gas connection number"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Gas Registered To
                  </label>
                  <input
                    type="text"
                    value={formData.gas_registered_to_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, gas_registered_to_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="Gas account holder name"
                  />
                </div>

                {/* Painting Dates */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Last Painted Date
                  </label>
                  <DatePicker
                    value={formData.last_painted_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, last_painted_date: date }))}
                    placeholder="Select last painted date"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Next Painting Date
                  </label>
                  <DatePicker
                    value={formData.next_painting_date}
                    onChange={(date) => setFormData(prev => ({ ...prev, next_painting_date: date }))}
                    placeholder="Select next painting date"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Notes
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    rows={2}
                    placeholder="Additional notes about this property"
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  {editingProperty ? 'Update Property' : 'Add Property'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Add Bill Form */}
        {showBillForm && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Add Bill Payment</h3>
            
            <form onSubmit={handleBillSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Property *
                  </label>
                  <select
                    value={billFormData.property_id}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, property_id: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  >
                    <option value="">Select a property</option>
                    {properties.map((property) => (
                      <option key={property.id} value={property.id}>
                        {property.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Bill Type *
                  </label>
                  <select
                    value={billFormData.bill_type}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, bill_type: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  >
                    <option value="property_tax">Property Tax</option>
                    <option value="water_tax">Water Tax</option>
                    <option value="sewage_tax">Sewage Tax</option>
                    <option value="electricity">Electricity Bill</option>
                    <option value="gas">Gas Bill</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Invoice Number *
                  </label>
                  <input
                    type="text"
                    value={billFormData.invoice_number}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, invoice_number: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="Invoice/Receipt number"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={billFormData.amount}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, amount: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="0.00"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Paid Date *
                  </label>
                  <DatePicker
                    value={billFormData.paid_date}
                    onChange={(date) => setBillFormData(prev => ({ ...prev, paid_date: date }))}
                    placeholder="Select payment date"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Payment Mode *
                  </label>
                  <select
                    value={billFormData.payment_mode}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, payment_mode: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  >
                    <option value="">Select payment mode</option>
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Net Banking">Net Banking</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Notes
                  </label>
                  <textarea
                    value={billFormData.notes}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    rows={2}
                    placeholder="Additional notes about this payment"
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Add Bill Payment
                </button>
                <button
                  type="button"
                  onClick={resetBillForm}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Properties List */}
        {properties.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
            <MapPin className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-4">No properties added yet</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Add Your First Property
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {properties.map((property) => {
              const propertyTaxStatus = getDateStatus(property.property_tax_date, 'Property Tax');
              const waterTaxStatus = getDateStatus(property.water_tax_date, 'Water Tax');
              const sewageTaxStatus = getDateStatus(property.sewage_tax_date, 'Sewage Tax');
              const ebStatus = getDateStatus(property.eb_date, 'EB Bill');
              const paintingStatus = getDateStatus(property.next_painting_date, 'Painting');

              const allStatuses = [propertyTaxStatus, waterTaxStatus, sewageTaxStatus, ebStatus, paintingStatus].filter(Boolean);
              const urgentItems = allStatuses.filter(status => status?.urgent).length;

              return (
                <div key={property.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-all duration-200">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                        <Building className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">{property.name}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{property.registered_to_name}</p>
                      </div>
                    </div>
                    
                    <div className="flex space-x-1">
                      <button
                        onClick={() => editProperty(property)}
                        className="p-1 text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteProperty(property.id)}
                        className="p-1 text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Address */}
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Address</p>
                    <p className="text-sm text-gray-900 dark:text-white">{property.address}</p>
                  </div>

                  {/* Status Indicators */}
                  {urgentItems > 0 && (
                    <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                        <span className="text-sm font-medium text-red-800 dark:text-red-300">
                          {urgentItems} urgent item{urgentItems > 1 ? 's' : ''} need attention
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Due Dates */}
                  <div className="space-y-2 mb-4">
                    {propertyTaxStatus && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Property Tax:</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${propertyTaxStatus.color}`}>
                          {format(new Date(property.property_tax_date), 'MMM d')}
                        </span>
                      </div>
                    )}
                    
                    {waterTaxStatus && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Water Tax:</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${waterTaxStatus.color}`}>
                          {format(new Date(property.water_tax_date), 'MMM d')}
                        </span>
                      </div>
                    )}
                    
                    {sewageTaxStatus && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Sewage Tax:</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${sewageTaxStatus.color}`}>
                          {format(new Date(property.sewage_tax_date), 'MMM d')}
                        </span>
                      </div>
                    )}
                    
                    {ebStatus && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">EB Bill:</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${ebStatus.color}`}>
                          {format(new Date(property.eb_date), 'MMM d')}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Utility Info */}
                  <div className="space-y-1 text-xs text-gray-500 dark:text-gray-400 mb-4">
                    {property.eb_number && (
                      <div>EB: {property.eb_number}</div>
                    )}
                    {property.gas_connection_number && (
                      <div>Gas: {property.gas_connection_number}</div>
                    )}
                  </div>

                  {/* Painting Info */}
                  {paintingStatus && (
                    <div className="border-t dark:border-gray-600 pt-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Next Painting:</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${paintingStatus.color}`}>
                          {format(new Date(property.next_painting_date), 'MMM d, yyyy')}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Notes */}
                  {property.notes && (
                    <div className="border-t dark:border-gray-600 pt-3 mt-3">
                      <p className="text-xs text-gray-500 dark:text-gray-400">{property.notes}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Bill History Section */}
        {billHistory.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Bill Payments</h3>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Property & Bill Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Invoice Number
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Paid Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Payment Mode
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {billHistory.slice(0, 10).map((bill) => {
                    const BillIcon = getBillTypeIcon(bill.bill_type);
                    return (
                      <tr key={bill.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center space-x-3">
                            <div className={`p-2 rounded-lg ${getBillTypeColor(bill.bill_type)}`}>
                              <BillIcon className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {bill.property_name}
                              </div>
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                {bill.bill_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {bill.invoice_number}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                          ₹{bill.amount.toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {format(new Date(bill.paid_date), 'MMM d, yyyy')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {bill.payment_mode}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button
                            onClick={() => deleteBill(bill.id)}
                            className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertyManagement;