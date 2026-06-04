import React from 'react';
import { Plus, Pencil, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useCategory } from '../contexts/CategoryContext';
import { motion } from 'framer-motion';
import CustomSelect from './CustomSelect';
import { useCurrency } from '../contexts/CurrencyContext';

export default function TransactionForm({ 
  formData, 
  isEditing, 
  onChange, 
  onTypeChange, 
  onSubmit, 
  onCancel,
  wallets = []
}) {
  const { incomeCategories, expenseCategories } = useCategory();
  const { formatCurrency, currentCurrency } = useCurrency();

  const availableCategories = formData.type === 'in' ? incomeCategories : expenseCategories;
  return (
    <div className="flex flex-col h-full space-y-8">
      <div>
        <h3 className="text-lg font-medium mb-6 text-gray-400">
          {isEditing ? 'Edit Transaction' : 'Add New Transaction'}
        </h3>
        <form onSubmit={onSubmit} className="space-y-6">
          <div className="flex gap-4 mb-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => onTypeChange('in')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${
                formData.type === 'in' 
                  ? 'bg-white text-black shadow-lg shadow-white/10' 
                  : 'bg-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              <ArrowUpRight size={16} className={formData.type === 'in' ? 'text-black' : 'text-green-500'} />
              Income
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => onTypeChange('out')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${
                formData.type === 'out' 
                  ? 'bg-white text-black shadow-lg shadow-white/10' 
                  : 'bg-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              <ArrowDownRight size={16} className={formData.type === 'out' ? 'text-black' : 'text-red-500'} />
              Expense
            </motion.button>
          </div>

          <div className="space-y-4">
            <div>
              <CustomSelect
                name="wallet_id"
                value={formData.wallet_id}
                onChange={onChange}
                placeholder="Select Wallet"
                options={wallets.map(w => ({ value: w.id, label: `${w.name} (${formatCurrency(w.balance)})` }))}
                required
              />
            </div>
            <div>
              <CustomSelect
                name="category_id"
                value={formData.category_id}
                onChange={onChange}
                placeholder={availableCategories.length === 0 ? "Please add categories in Settings" : "Select Category"}
                options={availableCategories.map(c => ({ value: c.id, label: c.name }))}
                required
              />
            </div>
            <div>
              <input
                type="text"
                name="title"
                value={formData.title || ''}
                onChange={onChange}
                placeholder="Description (Optional)"
                className="w-full bg-transparent border-b border-gray-800 text-white px-2 py-3 text-sm focus:border-white focus:outline-none transition-colors placeholder-gray-600"
              />
            </div>
            <div>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={onChange}
                placeholder={`Amount (${currentCurrency})`}
                min="0"
                step="0.01"
                className="w-full bg-transparent border-b border-gray-800 text-white px-2 py-3 text-sm focus:border-white focus:outline-none transition-colors placeholder-gray-600"
                required
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="flex-1 bg-white text-black py-3 rounded-xl font-medium text-sm hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-white/5"
            >
              {isEditing ? <Pencil size={16} /> : <Plus size={16} />}
              {isEditing ? 'Save Changes' : 'Add Record'}
            </motion.button>
            {isEditing && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onCancel}
                className="px-6 py-3 rounded-xl text-sm font-medium text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </motion.button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
