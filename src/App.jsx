import React, { useState, useEffect } from 'react';
import FinancialChart from './components/FinancialChart';
import { apiFetch } from './api';
import TransactionForm from './components/TransactionForm';
import Wallets from './components/Wallets';
import Transactions from './components/Transactions';
import Analytics from './components/Analytics';
import Goals from './components/Goals';
import Settings from './components/Settings';
import PageWrapper from './components/animations/PageWrapper';
import AnimatedNumber from './components/animations/AnimatedNumber';
import { useCurrency } from './contexts/CurrencyContext';
import { useTransaction } from './contexts/TransactionContext';
import ConfirmModal from './components/ConfirmModal';
import { AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  ArrowUpRight,
  ArrowDownRight,
  Pencil,
  Trash2,
  Wallet as WalletIcon,
  FileText,
  PieChart,
  Target,
  Settings as SettingsIcon
} from 'lucide-react';

const mockRecords = [];
const initialTransactions = [];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { formatCurrency } = useCurrency();
  const { transactions, addTransaction, updateTransaction, deleteTransaction } = useTransaction();
  const [dashboardData, setDashboardData] = useState({
    totalBalance: 0,
    monthlyIncome: 0,
    monthlyExpense: 0,
    recentTransactions: [],
    monthlyPerformance: []
  });
  const [formData, setFormData] = useState({ id: null, wallet_id: '', category_id: '', title: '', amount: '', type: 'out' });
  const [isEditing, setIsEditing] = useState(false);
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState({ INCOME: [], EXPENSE: [] });
  const [isAppLoading, setIsAppLoading] = useState(true);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, payload: null, isEditing: false, id: null });
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, id: null });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleTypeChange = (type) => {
    setFormData(prev => ({ ...prev, type, category_id: '' }));
  };

  useEffect(() => {
    setIsAppLoading(true);
    Promise.all([
      apiFetch('/dashboard/summary').then(setDashboardData),
      apiFetch('/wallets').then(setWallets),
      apiFetch('/categories').then(setCategories)
    ])
    .catch(console.error)
    .finally(() => setIsAppLoading(false));
  }, [activeTab]); // Refresh when tab changes


  const executeTransaction = async (payload, isEditingFlag, txId) => {
    try {
      if (isEditingFlag) {
        await updateTransaction(txId, payload);
        setIsEditing(false);
      } else {
        await addTransaction(payload);
      }
      
      // Refresh dashboard summary and wallets
      const newSummary = await import('./api').then(m => m.apiFetch('/dashboard/summary'));
      setDashboardData(newSummary);
      apiFetch('/wallets').then(setWallets);
      
      setFormData(prev => ({ id: null, wallet_id: prev.wallet_id, category_id: '', title: '', amount: '', type: prev.type }));
    } catch (err) {
      console.error('Submit Error:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.wallet_id || !formData.category_id || !formData.amount) return;

    const amountNum = Number(formData.amount);

    const payload = {
      wallet_id: formData.wallet_id,
      category_id: formData.category_id,
      type: formData.type === 'in' ? 'INCOME' : 'EXPENSE',
      amount: amountNum,
      title: formData.title || (formData.type === 'in' ? 'Income Record' : 'Expense Record'),
      transaction_date: new Date().toISOString().split('T')[0]
    };

    if (formData.type === 'out' && !isEditing) {
      const wallet = wallets.find(w => String(w.id) === String(formData.wallet_id));
      if (wallet && wallet.balance < amountNum) {
        setConfirmDialog({ 
          isOpen: true, 
          payload: payload,
          isEditing: isEditing,
          id: formData.id
        });
        return;
      }
    }

    await executeTransaction(payload, isEditing, formData.id);
  };

  const handleEdit = (t) => {
    setFormData({ 
      id: t.id, 
      wallet_id: t.wallet_id,
      category_id: t.category_id,
      title: t.description || '', 
      amount: String(t.amount), 
      type: t.type 
    });
    setIsEditing(true);
  };

  const handleDelete = async () => {
    if (!deleteDialog.id) return;
    try {
      await deleteTransaction(deleteDialog.id);
      const newSummary = await apiFetch('/dashboard/summary');
      setDashboardData(newSummary);
      setDeleteDialog({ isOpen: false, id: null });
    } catch (err) {
      console.error('Delete Error:', err);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({ id: null, wallet_id: '', category_id: '', title: '', amount: '', type: 'out' });
  };

  // Use backend calculated totals instead of local reduce
  const totalIncome = dashboardData.monthlyIncome || 0;
  const totalExpense = dashboardData.monthlyExpense || 0;
  const currentBalance = dashboardData.totalBalance || 0;
  const dashboardTransactions = transactions.filter(t => t.type !== 'TRANSFER');
  const recentRecords = dashboardTransactions.slice(0, 5);

  return (
    <div className="flex h-screen bg-dark-bg text-text-primary overflow-hidden">
      
      {/* Sidebar */}
      <aside className="w-64 border-r border-dark-border flex flex-col p-6">
        <div className="mb-12">
          <h1 className="text-3xl font-bold tracking-tighter">Vault.</h1>
        </div>
        
        <nav className="flex-1">
          <ul className="space-y-2">
            <li>
              <button 
                onClick={() => setActiveTab('dashboard')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'dashboard' ? 'bg-dark-card text-brand' : 'text-text-secondary hover:text-white hover:bg-white/5'}`}
              >
                <LayoutDashboard size={20} />
                <span className="font-medium">Dashboard</span>
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('wallets')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'wallets' ? 'bg-dark-card text-brand' : 'text-text-secondary hover:text-white hover:bg-white/5'}`}
              >
                <WalletIcon size={20} />
                <span className="font-medium">Wallets</span>
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('transactions')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'transactions' ? 'bg-dark-card text-brand' : 'text-text-secondary hover:text-white hover:bg-white/5'}`}
              >
                <FileText size={20} />
                <span className="font-medium">Transactions</span>
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('analytics')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'analytics' ? 'bg-dark-card text-brand' : 'text-text-secondary hover:text-white hover:bg-white/5'}`}
              >
                <PieChart size={20} />
                <span className="font-medium">Analytics</span>
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('goals')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'goals' ? 'bg-dark-card text-brand' : 'text-text-secondary hover:text-white hover:bg-white/5'}`}
              >
                <Target size={20} />
                <span className="font-medium">Goals</span>
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('settings')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${activeTab === 'settings' ? 'bg-dark-card text-brand' : 'text-text-secondary hover:text-white hover:bg-white/5'}`}
              >
                <SettingsIcon size={20} />
                <span className="font-medium">Settings</span>
              </button>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto no-scrollbar relative">
        {isAppLoading && (
          <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0A0A0A]/80 backdrop-blur-sm transition-opacity duration-300">
            <div className="w-10 h-10 border-4 border-gray-700 border-t-white rounded-full animate-spin"></div>
            <p className="mt-4 text-sm text-gray-500 font-medium animate-pulse">Syncing Vault Data...</p>
          </div>
        )}
        
        {/* Modals */}
        <ConfirmModal 
          isOpen={confirmDialog.isOpen}
          title="Insufficient Balance"
          message="The selected wallet does not have enough balance for this expense. This will result in a negative balance.\n\nDo you want to proceed anyway? (e.g. Credit Card)"
          confirmText="Proceed"
          cancelText="Cancel"
          isDestructive={true}
          onConfirm={async () => {
            await executeTransaction(confirmDialog.payload, confirmDialog.isEditing, confirmDialog.id);
            setConfirmDialog({ isOpen: false, payload: null, isEditing: false, id: null });
          }}
          onCancel={() => setConfirmDialog({ isOpen: false, payload: null, isEditing: false, id: null })}
        />

        <ConfirmModal 
          isOpen={deleteDialog.isOpen}
          title="Delete Transaction"
          message="Are you sure you want to delete this transaction? This action cannot be undone."
          confirmText="Delete"
          cancelText="Cancel"
          isDestructive={true}
          onConfirm={handleDelete}
          onCancel={() => setDeleteDialog({ isOpen: false, id: null })}
        />

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <PageWrapper key="dashboard" className="max-w-6xl mx-auto space-y-8">
              
              {/* Section 1: Top Cards */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 glass-card p-8 flex flex-col justify-center">
              <p className="text-text-secondary font-medium mb-2 uppercase tracking-wider text-sm">Total Balance</p>
              <h2 className="text-5xl font-semibold">{formatCurrency(currentBalance)}</h2>
              <div className="mt-4 flex gap-4 text-sm">
                <div className="flex items-center gap-1 text-green-400">
                  <ArrowUpRight size={16} />
                  <span>{formatCurrency(totalIncome)}</span>
                </div>
                <div className="flex items-center gap-1 text-red-400">
                  <ArrowDownRight size={16} />
                  <span>{formatCurrency(totalExpense)}</span>
                </div>
              </div>
            </div>

            <div className="glass-card p-6 flex flex-col">
              <h3 className="text-lg font-medium mb-4 text-text-secondary">Record</h3>
              <div className="flex-1 overflow-y-auto no-scrollbar space-y-4">
                {recentRecords.length > 0 ? (
                  recentRecords.map(record => (
                    <div key={record.id} className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-sm">{record.title || record.description || record.category_name}</p>
                        <p className="text-xs text-text-secondary">{new Date(record.transaction_date || record.date).toLocaleDateString()}</p>
                      </div>
                      <div className={`font-medium ${record.type === 'INCOME' ? 'text-green-400' : 'text-text-primary'}`}>
                        {record.type === 'INCOME' ? '+' : '-'}฿{Math.abs(record.amount).toLocaleString()}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-text-secondary mt-8">No transactions yet.</p>
                )}
              </div>
            </div>
          </section>

          {/* Section 2: Middle Chart */}
          <section className="glass-card p-6 h-96 flex flex-col">
            <h3 className="text-lg font-medium mb-6 text-text-secondary">Financial Performance</h3>
            <div className="flex-1 w-full relative z-0">
              <FinancialChart transactions={transactions} />
            </div>
          </section>

          {/* Section 3: Bottom Sections */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Overview Table */}
            <div className="glass-card p-6 flex flex-col h-full">
              <h3 className="text-lg font-medium mb-4 text-text-secondary">Overview</h3>
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-dark-border text-text-secondary">
                      <th className="pb-3 font-medium">Title</th>
                      <th className="pb-3 font-medium">Type</th>
                      <th className="pb-3 font-medium text-right">Amount</th>
                      <th className="pb-3 font-medium text-center w-24">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardTransactions.map(t => (
                      <tr key={t.id} className="border-b border-dark-border/50 hover:bg-white/5 transition-colors group">
                        <td className="py-3 text-gray-200">{t.title || t.description || t.category_name}</td>
                        <td className="py-3 text-text-secondary">{t.type === 'INCOME' ? 'Income' : 'Expense'}</td>
                        <td className={`py-3 text-right font-medium ${t.type === 'INCOME' ? 'text-green-400' : 'text-red-400'}`}>
                          {t.type === 'INCOME' ? '+' : '-'}฿{Math.abs(t.amount).toLocaleString()}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <button 
                              onClick={() => handleEdit(t)} 
                              className="text-gray-500 hover:text-white transition-colors"
                              title="Edit"
                            >
                              <Pencil size={16} />
                            </button>
                            <button 
                              onClick={() => setDeleteDialog({ isOpen: true, id: t.id })} 
                              className="text-gray-500 hover:text-red-400 transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {dashboardTransactions.length === 0 && (
                  <p className="text-center text-text-secondary mt-8">No transactions yet.</p>
                )}
              </div>
            </div>

            {/* Transaction Form Component */}
            <div className="glass-card p-6 h-full">
              <TransactionForm 
                formData={formData}
                isEditing={isEditing}
                onChange={handleInputChange}
                onTypeChange={handleTypeChange}
                onSubmit={handleSubmit}
                onCancel={handleCancel}
                wallets={wallets}
                categories={categories}
              />
            </div>

          </section>
        </PageWrapper>
          )}
          {activeTab === 'wallets' && <Wallets key="wallets" />}
          {activeTab === 'transactions' && <Transactions key="transactions" />}
          {activeTab === 'analytics' && <Analytics key="analytics" />}
          {activeTab === 'goals' && <Goals key="goals" />}
          {activeTab === 'settings' && <Settings key="settings" />}
        </AnimatePresence>
      </main>
    </div>
  );
}
