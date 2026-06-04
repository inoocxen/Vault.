import React, { useState, useEffect } from 'react';
import { Plus, ArrowRight, ArrowUpRight, ArrowDownRight, Wallet, Trash2 } from 'lucide-react';
import PageWrapper from './animations/PageWrapper';
import AnimatedNumber from './animations/AnimatedNumber';
import ConfirmModal from './ConfirmModal';
import { apiFetch } from '../api';
import { useTransaction } from '../contexts/TransactionContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { motion } from 'framer-motion';
import AnimatedList from './animations/AnimatedList';
import AnimatedListItem from './animations/AnimatedListItem';
import CustomSelect from './CustomSelect';

export default function Wallets() {
  const { transactions, addTransaction } = useTransaction();
  const { formatCurrency, currentCurrency } = useCurrency();
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState({ INCOME: [], EXPENSE: [], TRANSFER: [] });
  const [activeWalletId, setActiveWalletId] = useState('');
  const [transferForm, setTransferForm] = useState({ from: '', to: '', amount: '', category_id: '' });
  
  // Modals & Alerts
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWalletName, setNewWalletName] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, id: null });

  useEffect(() => {
    apiFetch('/wallets')
      .then(data => {
        setWallets(data.map(w => ({
          ...w,
          trend: '0.0%',
          isPositive: true,
          activities: []
        })));
        if (data.length > 0) setActiveWalletId(data[0].id);
      })
      .catch(console.error);

    apiFetch('/categories')
      .then(data => {
        if (data) setCategories(data);
      })
      .catch(console.error);
  }, []);

  const totalNetWorth = wallets.reduce((sum, w) => sum + w.balance, 0);
  const activeWallet = wallets.find(w => w.id === activeWalletId);
  const walletActivities = transactions.filter(t => t.wallet_id === activeWalletId);

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    
    // Safety Checks
    if (!transferForm.from || !transferForm.to || !transferForm.amount) return;
    if (transferForm.from === transferForm.to) {
      setToastMessage('Cannot transfer to the same wallet');
      setTimeout(() => setToastMessage(''), 3000);
      return;
    }
    
    const transferAmount = Number(transferForm.amount);
    if (transferAmount <= 0) return;

    // Check for insufficient balance
    const sourceWallet = wallets.find(w => w.id.toString() === transferForm.from.toString());
    if (sourceWallet && sourceWallet.balance < transferAmount) {
      setToastMessage('Insufficient balance');
      setTimeout(() => setToastMessage(''), 3000);
      return;
    }

    // Call Global State to add OUT transaction
    if (addTransaction) {
      await addTransaction({
        amount: -transferAmount,
        title: `Transfer to ${wallets.find(x => x.id.toString() === transferForm.to.toString())?.name}`,
        transaction_date: new Date().toISOString().split('T')[0],
        type: 'TRANSFER',
        wallet_id: transferForm.from,
        category_id: transferForm.category_id || undefined
      });

      // Call Global State to add IN transaction
      await addTransaction({
        amount: transferAmount,
        title: `Transfer from ${sourceWallet?.name}`,
        transaction_date: new Date().toISOString().split('T')[0],
        type: 'TRANSFER',
        wallet_id: transferForm.to,
        category_id: transferForm.category_id || undefined
      });
    }

    // Functional update to subtract and add balance
    setWallets(prevWallets => prevWallets.map(wallet => {
      if (wallet.id.toString() === transferForm.from.toString()) return { ...wallet, balance: wallet.balance - transferAmount };
      if (wallet.id.toString() === transferForm.to.toString()) return { ...wallet, balance: wallet.balance + transferAmount };
      return wallet;
    }));

    setTransferForm({ from: '', to: '', amount: '', category_id: '' });
    
    // Show Toast
    setToastMessage('Transfer successful');
    setTimeout(() => setToastMessage(''), 3000);
  };

  const handleAddWallet = async (e) => {
    e.preventDefault();
    if (!newWalletName.trim()) return;
    try {
      const newWallet = await apiFetch('/wallets', { 
        method: 'POST', 
        body: JSON.stringify({ name: newWalletName }) 
      });
      // Use functional update to prevent duplicate states
      setWallets(prev => [...prev, { ...newWallet, trend: '0.0%', isPositive: true, activities: [] }]);
      setShowAddModal(false);
      setNewWalletName('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteWallet = async () => {
    if (!deleteDialog.id) return;
    try {
      await apiFetch(`/wallets/${deleteDialog.id}`, { method: 'DELETE' });
      setWallets(prev => prev.filter(w => w.id !== deleteDialog.id));
      
      // If active wallet is deleted, select the first wallet (main wallet)
      if (activeWalletId === deleteDialog.id) {
        const remainingWallets = wallets.filter(w => w.id !== deleteDialog.id);
        if (remainingWallets.length > 0) setActiveWalletId(remainingWallets[0].id);
      }
      
      setToastMessage('Wallet deleted successfully.');
      setDeleteDialog({ isOpen: false, id: null });
      setTimeout(() => setToastMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setToastMessage(err.message || 'Failed to delete wallet.');
      setTimeout(() => setToastMessage(''), 3000);
    }
  };

  return (
    <PageWrapper className="max-w-6xl mx-auto space-y-8">
      
      <ConfirmModal 
        isOpen={deleteDialog.isOpen}
        title="Delete Wallet"
        message="Are you sure you want to delete this wallet? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={handleDeleteWallet}
        onCancel={() => setDeleteDialog({ isOpen: false, id: null })}
      />

      {/* Top Section: Overview */}
      <section className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <p className="text-text-secondary font-medium mb-2 uppercase tracking-wider text-sm">Total Net Worth</p>
          <h2 className="text-5xl font-semibold"><AnimatedNumber value={totalNetWorth} /></h2>
        </div>
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowAddModal(true)}
          className="px-5 py-2.5 rounded-lg border border-dark-border text-sm font-medium hover:bg-white hover:text-black hover:border-white transition-all flex items-center gap-2"
        >
          <Plus size={16} />
          Add Wallet
        </motion.button>
      </section>

      {/* Middle Section: Wallet Cards */}
      <AnimatedList className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {wallets.map((wallet, index) => (
          <AnimatedListItem key={wallet.id}>
            <motion.div 
              whileHover={{ scale: 1.02 }}
              onClick={() => setActiveWalletId(wallet.id)}
              className={`cursor-pointer p-6 rounded-2xl transition-all duration-300 relative group ${
                activeWalletId === wallet.id 
                  ? 'bg-[#1a1a1a] border border-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.15)]' 
                  : 'bg-dark-card border border-dark-border hover:border-gray-600'
              }`}
            >
              {index > 0 && (
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (wallet.balance > 0) {
                        setToastMessage('Cannot delete wallet with existing balance. Please transfer funds first.');
                        setTimeout(() => setToastMessage(''), 3000);
                      } else {
                        setDeleteDialog({ isOpen: true, id: wallet.id });
                      }
                    }}
                    className="p-1.5 bg-black/40 hover:bg-red-500/80 hover:text-white rounded-lg text-gray-400 backdrop-blur-sm transition-all"
                    title="Delete Wallet"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
              <div className="flex justify-between items-start mb-6 pr-6">
                <div className={`p-2.5 rounded-lg ${activeWalletId === wallet.id ? 'bg-blue-500/20 text-blue-400' : 'bg-white/5 text-gray-400'}`}>
                  <Wallet size={20} />
                </div>
                <div className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${wallet.isPositive ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                  {wallet.isPositive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                  {wallet.trend}
                </div>
              </div>
              <div>
                <p className="text-text-secondary text-sm mb-1">{wallet.name}</p>
                <p className="text-2xl font-semibold text-white"><AnimatedNumber value={wallet.balance} /></p>
              </div>
            </motion.div>
          </AnimatedListItem>
        ))}
      </AnimatedList>

      {/* Bottom Section: Transfer & History */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Internal Transfer */}
        <div className="glass-card p-6 flex flex-col">
          <h3 className="text-lg font-medium mb-6 text-text-secondary">Internal Transfer</h3>
          <form onSubmit={handleTransferSubmit} className="space-y-6 flex-1 flex flex-col justify-center">
            
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="w-full flex-1">
                <label className="block text-xs font-medium text-text-secondary mb-2">From</label>
                <CustomSelect 
                  name="from"
                  value={transferForm.from}
                  onChange={(e) => setTransferForm({...transferForm, from: e.target.value})}
                  placeholder="Select Source"
                  options={wallets.map(w => ({ value: w.id, label: `${w.name} (${formatCurrency(w.balance)})` }))}
                  required
                />
              </div>
              
              <div className="mt-6 hidden sm:flex text-gray-600">
                <ArrowRight size={20} />
              </div>

              <div className="w-full flex-1">
                <label className="block text-xs font-medium text-text-secondary mb-2">To</label>
                <CustomSelect 
                  name="to"
                  value={transferForm.to}
                  onChange={(e) => setTransferForm({...transferForm, to: e.target.value})}
                  placeholder="Select Destination"
                  options={wallets.map(w => ({ value: w.id, label: w.name }))}
                  required
                />
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-xs font-medium text-text-secondary mb-2">Amount ({currentCurrency})</label>
                <input 
                  type="number" 
                  value={transferForm.amount}
                  onChange={(e) => setTransferForm({...transferForm, amount: e.target.value})}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  className="w-full bg-transparent border-b border-gray-800 text-white px-2 py-3 text-sm focus:border-white focus:outline-none transition-colors placeholder-gray-600"
                  required
                />
              </div>

              <div className="flex-1">
                <label className="block text-xs font-medium text-text-secondary mb-2">Category</label>
                <CustomSelect 
                  name="category_id"
                  value={transferForm.category_id}
                  onChange={(e) => setTransferForm({...transferForm, category_id: e.target.value})}
                  placeholder="Internal Transfer (Default)"
                  options={categories.TRANSFER?.map(c => ({ value: c.id, label: c.name })) || []}
                />
              </div>
            </div>

            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="w-full bg-white text-black py-3.5 rounded-xl font-medium text-sm hover:bg-gray-200 transition-colors shadow-lg shadow-white/5 mt-4"
            >
              Confirm Transfer
            </motion.button>
          </form>
        </div>

        {/* Wallet Activity */}
        <div className="glass-card p-6 flex flex-col h-[400px]">
          <div className="flex justify-between items-end mb-6">
            <h3 className="text-lg font-medium text-text-secondary">Wallet Activity</h3>
            <span className="text-xs font-medium text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full">
              {activeWallet?.name}
            </span>
          </div>
          
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-2 pr-2">
            {walletActivities.length > 0 ? (
              walletActivities.map(activity => (
                <div key={activity.id} className="flex justify-between items-center p-3 rounded-xl hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#121212] border border-gray-800">
                      {activity.type === 'INCOME' || (activity.type === 'TRANSFER' && activity.amount > 0) ? (
                        <ArrowUpRight size={14} className="text-green-400" />
                      ) : (
                        <ArrowDownRight size={14} className="text-red-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm text-gray-200">{activity.title || activity.description}</p>
                      <p className="text-xs text-gray-500">{new Date(activity.transaction_date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className={`font-medium text-sm ${activity.type === 'INCOME' || (activity.type === 'TRANSFER' && activity.amount > 0) ? 'text-green-400' : 'text-red-400'}`}>
                    {activity.type === 'INCOME' || (activity.type === 'TRANSFER' && activity.amount > 0) ? '+' : '-'}{formatCurrency(Math.abs(activity.amount))}
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center text-gray-600 text-sm">
                No recent activity in this wallet.
              </div>
            )}
          </div>
        </div>

      </section>

      {/* Add Wallet Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-[#121212] border border-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-xl font-medium text-white mb-4">Add New Wallet</h3>
            <form onSubmit={handleAddWallet} className="space-y-4">
              <input 
                type="text" 
                placeholder="Wallet Name" 
                value={newWalletName} 
                onChange={e => setNewWalletName(e.target.value)} 
                className="w-full bg-transparent border-b border-gray-800 text-white px-2 py-3 text-sm focus:border-white focus:outline-none transition-colors"
                autoFocus 
                required 
              />
              <div className="flex gap-3 pt-4">
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)} 
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit" 
                  className="flex-1 bg-white text-black py-2.5 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors shadow-lg shadow-white/5"
                >
                  Add Wallet
                </motion.button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transfer Toast Alert */}
      {toastMessage && (
        <div className={`fixed bottom-6 right-6 bg-[#121212] border px-6 py-3 rounded-xl shadow-lg z-50 flex items-center gap-3 ${
          toastMessage.includes('Cannot') || toastMessage.includes('Failed') ? 'border-red-500/50' : 'border-green-500/50'
        }`}>
          <div className={`w-2 h-2 rounded-full animate-pulse ${
            toastMessage.includes('Cannot') || toastMessage.includes('Failed') ? 'bg-red-500' : 'bg-green-500'
          }`}></div>
          <span className="text-sm font-medium text-white">{toastMessage}</span>
        </div>
      )}
    </PageWrapper>
  );
}
