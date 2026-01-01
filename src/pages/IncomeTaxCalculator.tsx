import React, { useState, useEffect } from 'react';
import { Calculator, Info, FileText, TrendingUp, TrendingDown, DollarSign, Percent, ArrowRight } from 'lucide-react';

interface TaxCalculation {
  grossIncome: number;
  totalDeductions: number;
  taxableIncome: number;
  incomeTax: number;
  surcharge: number;
  healthEducationCess: number;
  totalTax: number;
  netIncome: number;
  effectiveRate: number;
}

const IncomeTaxCalculator: React.FC = () => {
  const [regime, setRegime] = useState<'old' | 'new'>('new');
  const [formData, setFormData] = useState({
    // Income Sources
    salary: '',
    houseProperty: '',
    businessProfession: '',
    capitalGains: '',
    otherSources: '',
    
    // Old Regime Deductions (Section 80C, 80D, etc.)
    section80C: '',
    section80D: '',
    section80G: '',
    section80E: '',
    section80TTA: '',
    section80U: '',
    section80DDB: '',
    section80EE: '',
    section80EEA: '',
    section80CCD1B: '',
    
    // Standard Deduction
    standardDeduction: '50000',
    
    // Age category for different tax slabs
    ageCategory: 'below60' as 'below60' | '60to80' | 'above80'
  });

  const [oldRegimeCalculation, setOldRegimeCalculation] = useState<TaxCalculation | null>(null);
  const [newRegimeCalculation, setNewRegimeCalculation] = useState<TaxCalculation | null>(null);

  // Tax slabs for different regimes and age categories
  const taxSlabs = {
    new: {
      below60: [
        { min: 0, max: 300000, rate: 0 },
        { min: 300000, max: 600000, rate: 5 },
        { min: 600000, max: 900000, rate: 10 },
        { min: 900000, max: 1200000, rate: 15 },
        { min: 1200000, max: 1500000, rate: 20 },
        { min: 1500000, max: Infinity, rate: 30 }
      ],
      '60to80': [
        { min: 0, max: 300000, rate: 0 },
        { min: 300000, max: 600000, rate: 5 },
        { min: 600000, max: 900000, rate: 10 },
        { min: 900000, max: 1200000, rate: 15 },
        { min: 1200000, max: 1500000, rate: 20 },
        { min: 1500000, max: Infinity, rate: 30 }
      ],
      above80: [
        { min: 0, max: 500000, rate: 0 },
        { min: 500000, max: 600000, rate: 5 },
        { min: 600000, max: 900000, rate: 10 },
        { min: 900000, max: 1200000, rate: 15 },
        { min: 1200000, max: 1500000, rate: 20 },
        { min: 1500000, max: Infinity, rate: 30 }
      ]
    },
    old: {
      below60: [
        { min: 0, max: 250000, rate: 0 },
        { min: 250000, max: 500000, rate: 5 },
        { min: 500000, max: 1000000, rate: 20 },
        { min: 1000000, max: Infinity, rate: 30 }
      ],
      '60to80': [
        { min: 0, max: 300000, rate: 0 },
        { min: 300000, max: 500000, rate: 5 },
        { min: 500000, max: 1000000, rate: 20 },
        { min: 1000000, max: Infinity, rate: 30 }
      ],
      above80: [
        { min: 0, max: 500000, rate: 0 },
        { min: 500000, max: 1000000, rate: 20 },
        { min: 1000000, max: Infinity, rate: 30 }
      ]
    }
  };

  const calculateTax = (taxableIncome: number, slabs: any[]): number => {
    let tax = 0;
    let remainingIncome = taxableIncome;

    for (const slab of slabs) {
      if (remainingIncome <= 0) break;
      
      const taxableInThisSlab = Math.min(remainingIncome, slab.max - slab.min);
      if (taxableInThisSlab > 0) {
        tax += (taxableInThisSlab * slab.rate) / 100;
        remainingIncome -= taxableInThisSlab;
      }
    }

    return tax;
  };

  const calculateSurcharge = (incomeTax: number, totalIncome: number): number => {
    if (totalIncome <= 5000000) return 0;
    if (totalIncome <= 10000000) return incomeTax * 0.10;
    if (totalIncome <= 20000000) return incomeTax * 0.15;
    if (totalIncome <= 50000000) return incomeTax * 0.25;
    return incomeTax * 0.37;
  };

  const calculateHealthEducationCess = (taxPlusSurcharge: number): number => {
    return taxPlusSurcharge * 0.04;
  };

  const performCalculations = () => {
    const grossIncome = 
      parseFloat(formData.salary || '0') +
      parseFloat(formData.houseProperty || '0') +
      parseFloat(formData.businessProfession || '0') +
      parseFloat(formData.capitalGains || '0') +
      parseFloat(formData.otherSources || '0');

    if (grossIncome === 0) {
      setOldRegimeCalculation(null);
      setNewRegimeCalculation(null);
      return;
    }

    // New Regime Calculation
    const newRegimeDeductions = parseFloat(formData.standardDeduction || '0');
    const newRegimeTaxableIncome = Math.max(0, grossIncome - newRegimeDeductions);
    const newRegimeIncomeTax = calculateTax(newRegimeTaxableIncome, taxSlabs.new[formData.ageCategory]);
    const newRegimeSurcharge = calculateSurcharge(newRegimeIncomeTax, grossIncome);
    const newRegimeHealthEducationCess = calculateHealthEducationCess(newRegimeIncomeTax + newRegimeSurcharge);
    const newRegimeTotalTax = newRegimeIncomeTax + newRegimeSurcharge + newRegimeHealthEducationCess;

    setNewRegimeCalculation({
      grossIncome,
      totalDeductions: newRegimeDeductions,
      taxableIncome: newRegimeTaxableIncome,
      incomeTax: newRegimeIncomeTax,
      surcharge: newRegimeSurcharge,
      healthEducationCess: newRegimeHealthEducationCess,
      totalTax: newRegimeTotalTax,
      netIncome: grossIncome - newRegimeTotalTax,
      effectiveRate: grossIncome > 0 ? (newRegimeTotalTax / grossIncome) * 100 : 0
    });

    // Old Regime Calculation
    const oldRegimeDeductions = 
      parseFloat(formData.standardDeduction || '0') +
      parseFloat(formData.section80C || '0') +
      parseFloat(formData.section80D || '0') +
      parseFloat(formData.section80G || '0') +
      parseFloat(formData.section80E || '0') +
      parseFloat(formData.section80TTA || '0') +
      parseFloat(formData.section80U || '0') +
      parseFloat(formData.section80DDB || '0') +
      parseFloat(formData.section80EE || '0') +
      parseFloat(formData.section80EEA || '0') +
      parseFloat(formData.section80CCD1B || '0');

    const oldRegimeTaxableIncome = Math.max(0, grossIncome - oldRegimeDeductions);
    const oldRegimeIncomeTax = calculateTax(oldRegimeTaxableIncome, taxSlabs.old[formData.ageCategory]);
    const oldRegimeSurcharge = calculateSurcharge(oldRegimeIncomeTax, grossIncome);
    const oldRegimeHealthEducationCess = calculateHealthEducationCess(oldRegimeIncomeTax + oldRegimeSurcharge);
    const oldRegimeTotalTax = oldRegimeIncomeTax + oldRegimeSurcharge + oldRegimeHealthEducationCess;

    setOldRegimeCalculation({
      grossIncome,
      totalDeductions: oldRegimeDeductions,
      taxableIncome: oldRegimeTaxableIncome,
      incomeTax: oldRegimeIncomeTax,
      surcharge: oldRegimeSurcharge,
      healthEducationCess: oldRegimeHealthEducationCess,
      totalTax: oldRegimeTotalTax,
      netIncome: grossIncome - oldRegimeTotalTax,
      effectiveRate: grossIncome > 0 ? (oldRegimeTotalTax / grossIncome) * 100 : 0
    });
  };

  useEffect(() => {
    performCalculations();
  }, [formData]);

  const resetForm = () => {
    setFormData({
      salary: '',
      houseProperty: '',
      businessProfession: '',
      capitalGains: '',
      otherSources: '',
      section80C: '',
      section80D: '',
      section80G: '',
      section80E: '',
      section80TTA: '',
      section80U: '',
      section80DDB: '',
      section80EE: '',
      section80EEA: '',
      section80CCD1B: '',
      standardDeduction: '50000',
      ageCategory: 'below60'
    });
  };

  const getBetterRegime = (): 'old' | 'new' | 'same' => {
    if (!oldRegimeCalculation || !newRegimeCalculation) return 'same';
    
    if (oldRegimeCalculation.totalTax < newRegimeCalculation.totalTax) return 'old';
    if (newRegimeCalculation.totalTax < oldRegimeCalculation.totalTax) return 'new';
    return 'same';
  };

  const betterRegime = getBetterRegime();
  const taxSavings = oldRegimeCalculation && newRegimeCalculation 
    ? Math.abs(oldRegimeCalculation.totalTax - newRegimeCalculation.totalTax)
    : 0;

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
                This is a tax calculator tool only. There is no financial integration with the main expense tracking system.
              </p>
            </div>
          </div>
        </div>

        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                <Calculator className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Income Tax Calculator</h1>
                <p className="text-gray-600 dark:text-gray-400">Calculate your income tax for FY 2023-24 (AY 2024-25)</p>
              </div>
            </div>
            <button
              onClick={resetForm}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Tax Regime Comparison */}
        {oldRegimeCalculation && newRegimeCalculation && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Tax Regime Comparison</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Old Regime */}
              <div className={`p-4 rounded-lg border-2 ${betterRegime === 'old' ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-gray-200 dark:border-gray-600'}`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-900 dark:text-white">Old Regime</h4>
                  {betterRegime === 'old' && (
                    <span className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 text-xs px-2 py-1 rounded-full font-medium">
                      Better Choice
                    </span>
                  )}
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Total Tax:</span>
                    <span className="font-medium text-gray-900 dark:text-white">₹{oldRegimeCalculation.totalTax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Effective Rate:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{oldRegimeCalculation.effectiveRate.toFixed(2)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Net Income:</span>
                    <span className="font-medium text-green-600 dark:text-green-400">₹{oldRegimeCalculation.netIncome.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Comparison */}
              <div className="flex flex-col items-center justify-center">
                <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-full mb-3">
                  <ArrowRight className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                {betterRegime !== 'same' && (
                  <div className="text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Tax Savings</p>
                    <p className="text-lg font-bold text-green-600 dark:text-green-400">₹{taxSavings.toLocaleString()}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">
                      with {betterRegime === 'old' ? 'Old' : 'New'} Regime
                    </p>
                  </div>
                )}
                {betterRegime === 'same' && (
                  <div className="text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Same Tax</p>
                    <p className="text-xs text-gray-500 dark:text-gray-500">Both regimes equal</p>
                  </div>
                )}
              </div>

              {/* New Regime */}
              <div className={`p-4 rounded-lg border-2 ${betterRegime === 'new' ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-gray-200 dark:border-gray-600'}`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-gray-900 dark:text-white">New Regime</h4>
                  {betterRegime === 'new' && (
                    <span className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400 text-xs px-2 py-1 rounded-full font-medium">
                      Better Choice
                    </span>
                  )}
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Total Tax:</span>
                    <span className="font-medium text-gray-900 dark:text-white">₹{newRegimeCalculation.totalTax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Effective Rate:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{newRegimeCalculation.effectiveRate.toFixed(2)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Net Income:</span>
                    <span className="font-medium text-green-600 dark:text-green-400">₹{newRegimeCalculation.netIncome.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Form */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Income & Deduction Details</h3>
            
            <div className="space-y-6">
              {/* Age Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Age Category
                </label>
                <select
                  value={formData.ageCategory}
                  onChange={(e) => setFormData(prev => ({ ...prev, ageCategory: e.target.value as any }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="below60">Below 60 years</option>
                  <option value="60to80">60 to 80 years (Senior Citizen)</option>
                  <option value="above80">Above 80 years (Super Senior Citizen)</option>
                </select>
              </div>

              {/* Income Sources */}
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">Income Sources</h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Salary Income (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.salary}
                      onChange={(e) => setFormData(prev => ({ ...prev, salary: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      House Property Income (₹)
                    </label>
                    <input
                      type="number"
                      value={formData.houseProperty}
                      onChange={(e) => setFormData(prev => ({ ...prev, houseProperty: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Business/Profession Income (₹)
                    </label>
                    <input
                      type="number"
                      value={formData.businessProfession}
                      onChange={(e) => setFormData(prev => ({ ...prev, businessProfession: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Capital Gains (₹)
                    </label>
                    <input
                      type="number"
                      value={formData.capitalGains}
                      onChange={(e) => setFormData(prev => ({ ...prev, capitalGains: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Other Sources (₹)
                    </label>
                    <input
                      type="number"
                      value={formData.otherSources}
                      onChange={(e) => setFormData(prev => ({ ...prev, otherSources: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                  </div>
                </div>
              </div>

              {/* Standard Deduction */}
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">Standard Deduction</h4>
                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Standard Deduction (₹) - Available in both regimes
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50000"
                    value={formData.standardDeduction}
                    onChange={(e) => setFormData(prev => ({ ...prev, standardDeduction: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="50000"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Maximum ₹50,000</p>
                </div>
              </div>

              {/* Old Regime Deductions */}
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">
                  Additional Deductions (Old Regime Only)
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Section 80C (₹) - PPF, ELSS, Life Insurance, etc.
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="150000"
                      value={formData.section80C}
                      onChange={(e) => setFormData(prev => ({ ...prev, section80C: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Maximum ₹1,50,000</p>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Section 80D (₹) - Health Insurance Premium
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.section80D}
                      onChange={(e) => setFormData(prev => ({ ...prev, section80D: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Up to ₹25,000 (₹50,000 for senior citizens)</p>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Section 80G (₹) - Donations
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.section80G}
                      onChange={(e) => setFormData(prev => ({ ...prev, section80G: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Section 80E (₹) - Education Loan Interest
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.section80E}
                      onChange={(e) => setFormData(prev => ({ ...prev, section80E: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Section 80TTA (₹) - Savings Account Interest
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      value={formData.section80TTA}
                      onChange={(e) => setFormData(prev => ({ ...prev, section80TTA: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Maximum ₹10,000</p>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                      Section 80CCD(1B) (₹) - NPS Additional
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50000"
                      value={formData.section80CCD1B}
                      onChange={(e) => setFormData(prev => ({ ...prev, section80CCD1B: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                      placeholder="0"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Maximum ₹50,000</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tax Calculation Results */}
          <div className="space-y-6">
            {/* New Regime Results */}
            {newRegimeCalculation && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">New Tax Regime</h3>
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <span className="text-sm font-medium text-blue-600 dark:text-blue-400">Lower Tax Rates</span>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                    <span className="text-gray-600 dark:text-gray-400">Gross Income:</span>
                    <span className="font-medium text-gray-900 dark:text-white">₹{newRegimeCalculation.grossIncome.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                    <span className="text-gray-600 dark:text-gray-400">Total Deductions:</span>
                    <span className="font-medium text-gray-900 dark:text-white">₹{newRegimeCalculation.totalDeductions.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                    <span className="text-gray-600 dark:text-gray-400">Taxable Income:</span>
                    <span className="font-medium text-gray-900 dark:text-white">₹{newRegimeCalculation.taxableIncome.toLocaleString()}</span>
                  </div>
                  
                  <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-400">Income Tax:</span>
                      <span className="font-medium text-red-600 dark:text-red-400">₹{newRegimeCalculation.incomeTax.toLocaleString()}</span>
                    </div>
                    
                    {newRegimeCalculation.surcharge > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400">Surcharge:</span>
                        <span className="font-medium text-red-600 dark:text-red-400">₹{newRegimeCalculation.surcharge.toLocaleString()}</span>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-400">Health & Education Cess:</span>
                      <span className="font-medium text-red-600 dark:text-red-400">₹{newRegimeCalculation.healthEducationCess.toLocaleString()}</span>
                    </div>
                    
                    <div className="flex justify-between items-center pt-2 border-t border-red-200 dark:border-red-800">
                      <span className="font-semibold text-gray-900 dark:text-white">Total Tax:</span>
                      <span className="font-bold text-red-600 dark:text-red-400 text-lg">₹{newRegimeCalculation.totalTax.toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-gray-900 dark:text-white">Net Income:</span>
                      <span className="font-bold text-green-600 dark:text-green-400 text-lg">₹{newRegimeCalculation.netIncome.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Effective Tax Rate:</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{newRegimeCalculation.effectiveRate.toFixed(2)}%</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Old Regime Results */}
            {oldRegimeCalculation && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Old Tax Regime</h3>
                  <div className="flex items-center space-x-2">
                    <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    <span className="text-sm font-medium text-purple-600 dark:text-purple-400">More Deductions</span>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                    <span className="text-gray-600 dark:text-gray-400">Gross Income:</span>
                    <span className="font-medium text-gray-900 dark:text-white">₹{oldRegimeCalculation.grossIncome.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                    <span className="text-gray-600 dark:text-gray-400">Total Deductions:</span>
                    <span className="font-medium text-gray-900 dark:text-white">₹{oldRegimeCalculation.totalDeductions.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                    <span className="text-gray-600 dark:text-gray-400">Taxable Income:</span>
                    <span className="font-medium text-gray-900 dark:text-white">₹{oldRegimeCalculation.taxableIncome.toLocaleString()}</span>
                  </div>
                  
                  <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-400">Income Tax:</span>
                      <span className="font-medium text-red-600 dark:text-red-400">₹{oldRegimeCalculation.incomeTax.toLocaleString()}</span>
                    </div>
                    
                    {oldRegimeCalculation.surcharge > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600 dark:text-gray-400">Surcharge:</span>
                        <span className="font-medium text-red-600 dark:text-red-400">₹{oldRegimeCalculation.surcharge.toLocaleString()}</span>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-400">Health & Education Cess:</span>
                      <span className="font-medium text-red-600 dark:text-red-400">₹{oldRegimeCalculation.healthEducationCess.toLocaleString()}</span>
                    </div>
                    
                    <div className="flex justify-between items-center pt-2 border-t border-red-200 dark:border-red-800">
                      <span className="font-semibold text-gray-900 dark:text-white">Total Tax:</span>
                      <span className="font-bold text-red-600 dark:text-red-400 text-lg">₹{oldRegimeCalculation.totalTax.toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-gray-900 dark:text-white">Net Income:</span>
                      <span className="font-bold text-green-600 dark:text-green-400 text-lg">₹{oldRegimeCalculation.netIncome.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Effective Tax Rate:</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{oldRegimeCalculation.effectiveRate.toFixed(2)}%</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tax Slabs Information */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Tax Slabs for FY 2023-24</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* New Regime Slabs */}
            <div>
              <h4 className="font-medium text-blue-600 dark:text-blue-400 mb-3">New Tax Regime</h4>
              <div className="space-y-2">
                {taxSlabs.new[formData.ageCategory].map((slab, index) => (
                  <div key={index} className="flex justify-between items-center py-2 px-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      ₹{slab.min.toLocaleString()} - {slab.max === Infinity ? 'Above' : `₹${slab.max.toLocaleString()}`}
                    </span>
                    <span className="text-sm font-medium text-blue-600 dark:text-blue-400">{slab.rate}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Old Regime Slabs */}
            <div>
              <h4 className="font-medium text-purple-600 dark:text-purple-400 mb-3">Old Tax Regime</h4>
              <div className="space-y-2">
                {taxSlabs.old[formData.ageCategory].map((slab, index) => (
                  <div key={index} className="flex justify-between items-center py-2 px-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      ₹{slab.min.toLocaleString()} - {slab.max === Infinity ? 'Above' : `₹${slab.max.toLocaleString()}`}
                    </span>
                    <span className="text-sm font-medium text-purple-600 dark:text-purple-400">{slab.rate}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <div className="flex items-start space-x-3">
              <Info className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-300 mb-1">Important Notes:</h4>
                <ul className="text-sm text-yellow-700 dark:text-yellow-400 space-y-1">
                  <li>• Surcharge: 10% (₹50L-₹1Cr), 15% (₹1Cr-₹2Cr), 25% (₹2Cr-₹5Cr), 37% (Above ₹5Cr)</li>
                  <li>• Health & Education Cess: 4% on (Income Tax + Surcharge)</li>
                  <li>• This calculator is for estimation purposes only</li>
                  <li>• Consult a tax professional for accurate tax planning</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IncomeTaxCalculator;