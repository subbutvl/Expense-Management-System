import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Tag, Palette, TrendingUp, TrendingDown, Home, Car, ShoppingCart, UtensilsCrossed, Gamepad2, ShoppingBag, Heart, GraduationCap, Plane, CreditCard, Zap, Building, Briefcase, Gift, MoreHorizontal, Wallet, RefreshCw, Coffee, Music, Camera, Book, Dumbbell, Smartphone, Laptop } from 'lucide-react';
import { useDatabase } from '../context/DatabaseContext';
import { Category } from '../types';

const Categories: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'expense' as 'income' | 'expense',
    icon: 'Tag',
    color: '#3B82F6'
  });

  const { executeQuery, executeTransaction } = useDatabase();

  const availableIcons = [
    'Tag', 'Home', 'Car', 'ShoppingCart', 'UtensilsCrossed', 'Gamepad2',
    'ShoppingBag', 'Heart', 'GraduationCap', 'Plane', 'CreditCard',
    'Zap', 'Building', 'Briefcase', 'TrendingUp', 'Gift', 'Plus',
    'MoreHorizontal', 'Wallet', 'RefreshCw', 'Coffee', 'Music',
    'Camera', 'Book', 'Dumbbell', 'Smartphone', 'Laptop'
  ];

  const availableColors = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1',
    '#14B8A6', '#F472B6', '#A855F7', '#22C55E', '#EAB308',
    '#DC2626', '#7C3AED', '#059669', '#D97706', '#B91C1C'
  ];

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await executeQuery('SELECT * FROM categories ORDER BY type, name');
      setCategories(data);
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert('Please enter a category name');
      return;
    }

    try {
      const now = new Date().toISOString();

      if (editingCategory) {
        await executeTransaction([
          {
            sql: `UPDATE categories SET 
                  name = ?, type = ?, icon = ?, color = ?, updated_at = ?
                  WHERE id = ?`,
            params: [
              formData.name.trim(),
              formData.type,
              formData.icon,
              formData.color,
              now,
              editingCategory.id
            ]
          }
        ]);
      } else {
        const id = crypto.randomUUID();
        await executeTransaction([
          {
            sql: `INSERT INTO categories 
                  (id, name, type, icon, color, is_default, created_at, updated_at)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            params: [
              id,
              formData.name.trim(),
              formData.type,
              formData.icon,
              formData.color,
              false,
              now,
              now
            ]
          }
        ]);
      }

      await loadCategories();
      resetForm();
    } catch (error) {
      console.error('Error saving category:', error);
      alert('Error saving category. Please try again.');
    }
  };

  const deleteCategory = async (id: string, isDefault: boolean) => {
    if (isDefault) {
      alert('Cannot delete default categories');
      return;
    }

    if (!confirm('Are you sure you want to delete this category? This action cannot be undone.')) {
      return;
    }

    try {
      await executeTransaction([
        { sql: 'DELETE FROM categories WHERE id = ?', params: [id] }
      ]);
      await loadCategories();
    } catch (error) {
      console.error('Error deleting category:', error);
      alert('Error deleting category. Please try again.');
    }
  };

  const editCategory = (category: Category) => {
    if (category.is_default) {
      alert('Cannot edit default categories');
      return;
    }

    setEditingCategory(category);
    setFormData({
      name: category.name,
      type: category.type,
      icon: category.icon,
      color: category.color
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'expense',
      icon: 'Tag',
      color: '#3B82F6'
    });
    setEditingCategory(null);
    setShowAddForm(false);
  };

  const getIconComponent = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      'Tag': Tag,
      'Home': Home,
      'Car': Car,
      'ShoppingCart': ShoppingCart,
      'UtensilsCrossed': UtensilsCrossed,
      'Gamepad2': Gamepad2,
      'ShoppingBag': ShoppingBag,
      'Heart': Heart,
      'GraduationCap': GraduationCap,
      'Plane': Plane,
      'CreditCard': CreditCard,
      'Zap': Zap,
      'Building': Building,
      'Briefcase': Briefcase,
      'TrendingUp': TrendingUp,
      'Gift': Gift,
      'Plus': Plus,
      'MoreHorizontal': MoreHorizontal,
      'Wallet': Wallet,
      'RefreshCw': RefreshCw,
      'Coffee': Coffee,
      'Music': Music,
      'Camera': Camera,
      'Book': Book,
      'Dumbbell': Dumbbell,
      'Smartphone': Smartphone,
      'Laptop': Laptop
    };
    return iconMap[iconName] || Tag;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const incomeCategories = categories.filter(cat => cat.type === 'income');
  const expenseCategories = categories.filter(cat => cat.type === 'expense');

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="p-6 space-y-8">
        {/* Add Category Button */}
        <div className="flex justify-end">
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 py-3 rounded-xl flex items-center transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Category
          </button>
        </div>

        {/* Add/Edit Category Form */}
        {showAddForm && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-8">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
              {editingCategory ? 'Edit Category' : 'Add New Category'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="e.g., Streaming Services"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Category Type *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, type: 'expense' }))}
                      className={`p-3 rounded-lg border-2 transition-all duration-200 flex items-center justify-center space-x-2 ${
                        formData.type === 'expense'
                          ? 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <TrendingDown className="w-5 h-5" />
                      <span>Expense</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, type: 'income' }))}
                      className={`p-3 rounded-lg border-2 transition-all duration-200 flex items-center justify-center space-x-2 ${
                        formData.type === 'income'
                          ? 'border-green-500 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400'
                          : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      }`}
                    >
                      <TrendingUp className="w-5 h-5" />
                      <span>Income</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Icon Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Choose Icon
                </label>
                <div className="grid grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3 max-h-48 overflow-y-auto border border-gray-200 dark:border-gray-600 rounded-lg p-4 bg-gray-50 dark:bg-gray-700">
                  {availableIcons.map(iconName => {
                    const IconComponent = getIconComponent(iconName);
                    return (
                      <button
                        key={iconName}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, icon: iconName }))}
                        className={`p-3 rounded-lg border-2 transition-all duration-200 flex items-center justify-center ${
                          formData.icon === iconName
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 scale-110'
                            : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-600'
                        }`}
                      >
                        <IconComponent className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Choose Color
                </label>
                <div className="flex items-center space-x-4">
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                    className="w-12 h-12 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer"
                  />
                  <div className="grid grid-cols-10 gap-2">
                    {availableColors.map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, color }))}
                        className={`w-8 h-8 rounded-lg border-2 transition-all duration-200 ${
                          formData.color === color ? 'border-gray-400 dark:border-gray-300 scale-110' : 'border-gray-200 dark:border-gray-600'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Preview */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Preview</h4>
                <div className="flex items-center justify-center">
                  <div 
                    className="p-4 rounded-xl border-2 transition-all duration-200"
                    style={{ 
                      backgroundColor: formData.color + '20', 
                      borderColor: formData.color,
                      color: formData.color 
                    }}
                  >
                    <div className="flex flex-col items-center space-y-2">
                      {React.createElement(getIconComponent(formData.icon), { className: "w-8 h-8" })}
                      <span className="font-medium">{formData.name || 'Category Name'}</span>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        formData.type === 'income' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400'
                      }`}>
                        {formData.type}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex space-x-4">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
                >
                  {editingCategory ? 'Update Category' : 'Add Category'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 bg-gray-500 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Categories Sections */}
        <div className="space-y-8">
          {/* Income Categories Section */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
                  <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Income Categories</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{incomeCategories.length} categories available</p>
                </div>
              </div>
              <span className="px-3 py-1 text-sm font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 rounded-full">
                {incomeCategories.length}
              </span>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {incomeCategories.map((category) => {
                const IconComponent = getIconComponent(category.icon);
                return (
                  <div
                    key={category.id}
                    className="group relative bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl p-6 hover:shadow-lg transition-all duration-200 hover:scale-105 max-w-[200px] max-h-[200px]"
                    style={{ borderColor: category.color + '40' }}
                  >
                    {/* Action Buttons */}
                    {!category.is_default && (
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex space-x-1">
                        <button
                          onClick={() => editCategory(category)}
                          className="p-1 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => deleteCategory(category.id, category.is_default)}
                          className="p-1 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* Category Content */}
                    <div className="flex flex-col items-center space-y-3 text-center">
                      <div 
                        className="p-4 rounded-xl"
                        style={{ backgroundColor: category.color + '20', color: category.color }}
                      >
                        <IconComponent className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white text-sm">{category.name}</p>
                        {category.is_default && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Default</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {incomeCategories.length === 0 && (
              <div className="text-center py-12">
                <TrendingUp className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No income categories yet</p>
                <button
                  onClick={() => {
                    setFormData(prev => ({ ...prev, type: 'income' }));
                    setShowAddForm(true);
                  }}
                  className="mt-4 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium"
                >
                  Add your first income category
                </button>
              </div>
            )}
          </div>

          {/* Expense Categories Section */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-xl">
                  <TrendingDown className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Expense Categories</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{expenseCategories.length} categories available</p>
                </div>
              </div>
              <span className="px-3 py-1 text-sm font-medium bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 rounded-full">
                {expenseCategories.length}
              </span>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {expenseCategories.map((category) => {
                const IconComponent = getIconComponent(category.icon);
                return (
                  <div
                    key={category.id}
                    className="group relative bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-xl p-6 hover:shadow-lg transition-all duration-200 hover:scale-105 max-w-[200px] max-h-[200px]"
                    style={{ borderColor: category.color + '40' }}
                  >
                    {/* Action Buttons */}
                    {!category.is_default && (
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex space-x-1">
                        <button
                          onClick={() => editCategory(category)}
                          className="p-1 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => deleteCategory(category.id, category.is_default)}
                          className="p-1 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* Category Content */}
                    <div className="flex flex-col items-center space-y-3 text-center">
                      <div 
                        className="p-4 rounded-xl"
                        style={{ backgroundColor: category.color + '20', color: category.color }}
                      >
                        <IconComponent className="w-8 h-8" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white text-sm">{category.name}</p>
                        {category.is_default && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Default</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {expenseCategories.length === 0 && (
              <div className="text-center py-12">
                <TrendingDown className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No expense categories yet</p>
                <button
                  onClick={() => {
                    setFormData(prev => ({ ...prev, type: 'expense' }));
                    setShowAddForm(true);
                  }}
                  className="mt-4 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium"
                >
                  Add your first expense category
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Categories;