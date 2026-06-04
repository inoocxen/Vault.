import React, { useState, useRef } from 'react';
import { 
  Settings as SettingsIcon, 
  Tags, 
  Database, 
  Plus, 
  Pencil, 
  Trash2, 
  Download, 
  Upload,
  AlertTriangle 
} from 'lucide-react';
import PageWrapper from './animations/PageWrapper';
import ConfirmModal from './ConfirmModal';
import { useCurrency } from '../contexts/CurrencyContext';
import { useCategory } from '../contexts/CategoryContext';
import CustomSelect from './CustomSelect';
import Papa from 'papaparse';

export default function Settings() {
  const [activeTab, setActiveTab] = useState('general');
  const { currentCurrency, setCurrentCurrency } = useCurrency();
  const { 
    incomeCategories, 
    expenseCategories, 
    transferCategories,
    addCategory, 
    deleteCategory, 
    editCategory 
  } = useCategory();

  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');

  const [newIncCat, setNewIncCat] = useState('');
  const [newExpCat, setNewExpCat] = useState('');
  const [newTransCat, setNewTransCat] = useState('');
  const [editingCat, setEditingCat] = useState(null);
  const [editName, setEditName] = useState('');
  const [deleteCatDialog, setDeleteCatDialog] = useState({ isOpen: false, id: null });
  const [resetDialog, setResetDialog] = useState(false);

  const handleAddIncomeCat = async (e) => {
    e.preventDefault();
    if (!newIncCat.trim()) return;
    await addCategory(newIncCat, 'INCOME');
    setNewIncCat('');
  };

  const handleDeleteIncomeCat = async (id) => {
    await deleteCategory(id);
  };

  const handleAddExpenseCat = async (e) => {
    e.preventDefault();
    if (!newExpCat.trim()) return;
    await addCategory(newExpCat, 'EXPENSE');
    setNewExpCat('');
  };

  const handleDeleteExpenseCat = async (id) => {
    await deleteCategory(id);
  };

  const handleAddTransferCat = async (e) => {
    e.preventDefault();
    if (!newTransCat.trim()) return;
    await addCategory(newTransCat, 'TRANSFER');
    setNewTransCat('');
  };

  const handleDeleteTransferCat = async (id) => {
    // This is handled by ConfirmModal now
  };

  const confirmDeleteCategory = async () => {
    if (!deleteCatDialog.id) return;
    await deleteCategory(deleteCatDialog.id);
    setDeleteCatDialog({ isOpen: false, id: null });
  };

  const handleEditCat = async (id) => {
    if (!editName.trim()) return;
    await editCategory(id, editName);
    setEditingCat(null);
    setEditName('');
  };

  const startEdit = (cat) => {
    setEditingCat(cat.id);
    setEditName(cat.name);
  };

  const handleResetApp = async () => {
    try {
      // Execute reset via a hypothetical API endpoint or clear all storage
      await import('../api').then(m => m.apiFetch('/reset', { method: 'POST' }).catch(() => {}));
      window.location.reload();
    } catch (e) {
      console.error(e);
      window.location.reload();
    }
  };

  const fileInputRef = useRef(null);

  const handleExportCSV = async () => {
    try {
      const txs = await import('../api').then(m => m.apiFetch('/transactions?limit=1000000'));
      
      const csvData = (txs || []).map(t => ({
        Date: new Date(t.transaction_date).toISOString().split('T')[0],
        Title: t.title,
        Amount: t.amount,
        Type: t.type,
        Category: t.category_name || '',
        Wallet: t.wallet_name || ''
      }));

      const csvString = Papa.unparse(csvData);
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `vault_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Export failed:", err);
      alert("Failed to export data.");
    }
  };

  const handleImportCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const rows = results.data;
          const payload = rows.map(row => ({
            transaction_date: row.Date,
            title: row.Title,
            amount: parseFloat(row.Amount),
            type: row.Type,
            category_name: row.Category,
            wallet_name: row.Wallet
          }));

          const response = await import('../api').then(m => m.apiFetch('/transactions/batch', {
            method: 'POST',
            body: JSON.stringify({ transactions: payload })
          }));

          alert(response.message || "Import successful!");
          window.location.reload(); // Reload to refresh contexts and dashboard
        } catch (err) {
          console.error("Import failed:", err);
          alert(err.message || "Failed to import data. Please check the CSV format.");
        }
      }
    });
    e.target.value = null; // reset input
  };

  const renderContent = () => {
    if (activeTab === 'general') {
      return (
        <div className="space-y-8 animate-in fade-in duration-300">
          <div>
            <h3 className="text-xl font-medium text-white mb-6">General Settings</h3>
            <div className="space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#121212] border border-gray-800">
                <div>
                  <p className="font-medium text-gray-200">Currency Display</p>
                  <p className="text-sm text-gray-500 mt-1">Select your primary currency for the dashboard.</p>
                </div>
                <CustomSelect 
                  value={currentCurrency}
                  onChange={(e) => setCurrentCurrency(e.target.value)}
                  buttonClassName="bg-[#0A0A0A] border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-gray-300 focus:outline-none focus:border-gray-600 min-w-[150px] flex justify-between items-center gap-3"
                  options={[
                    { value: 'USD', label: 'USD ($)' },
                    { value: 'THB', label: 'THB (฿)' },
                    { value: 'EUR', label: 'EUR (€)' }
                  ]}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#121212] border border-gray-800">
                <div>
                  <p className="font-medium text-gray-200">Date Format</p>
                  <p className="text-sm text-gray-500 mt-1">Choose how dates are displayed across the app.</p>
                </div>
                <CustomSelect 
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value)}
                  buttonClassName="bg-[#0A0A0A] border border-gray-800 rounded-lg px-4 py-2.5 text-sm text-gray-300 focus:outline-none focus:border-gray-600 min-w-[150px] flex justify-between items-center gap-3"
                  options={[
                    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
                    { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
                    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }
                  ]}
                />
              </div>

            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'categories') {
      return (
        <div className="space-y-8 animate-in fade-in duration-300">
          <div>
            <h3 className="text-xl font-medium text-white mb-6">Categories Management</h3>
            <p className="text-sm text-gray-500 mb-8">Customize how you categorize your cashflow. This helps in accurate reality checks and analytics.</p>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 w-full">
              
              {/* Income Categories */}
              <div className="bg-[#121212] p-5 rounded-2xl border border-gray-800 flex flex-col h-full w-full">
                <h4 className="text-sm font-medium text-green-400 uppercase tracking-wider mb-4">Income</h4>
                
                <form onSubmit={handleAddIncomeCat} className="flex gap-2 mb-6">
                  <input 
                    type="text" 
                    value={newIncCat}
                    onChange={(e) => setNewIncCat(e.target.value)}
                    placeholder="New income category..."
                    className="flex-1 min-w-0 bg-[#0A0A0A] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-gray-600"
                  />
                  <button type="submit" className="shrink-0 p-2 bg-gray-800 rounded-lg text-white hover:bg-gray-700 transition-colors">
                    <Plus size={18} />
                  </button>
                </form>

                <div className="flex-1 overflow-y-auto space-y-2 pr-2 min-h-[150px]">
                  {incomeCategories.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-slate-500 text-sm py-8">
                      No income categories yet.
                    </div>
                  ) : (
                    incomeCategories.map(cat => (
                      <div key={cat.id} className="flex justify-between items-center p-3 rounded-xl hover:bg-white/5 transition-colors group border border-transparent hover:border-gray-800 w-full min-w-0">
                        {editingCat === cat.id ? (
                          <div className="flex-1 flex gap-2 mr-4 min-w-0">
                            <input 
                              autoFocus
                              type="text" 
                              value={editName}
                              onChange={e => setEditName(e.target.value)}
                              onKeyDown={e => e.key === 'Enter' && handleEditCat(cat.id)}
                              className="flex-1 min-w-0 bg-[#0A0A0A] border border-gray-600 rounded px-2 py-1 text-sm text-white focus:outline-none"
                            />
                            <button onClick={() => handleEditCat(cat.id)} className="text-green-400 text-xs shrink-0">Save</button>
                            <button onClick={() => setEditingCat(null)} className="text-gray-500 text-xs shrink-0">Cancel</button>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-300 truncate flex-1 pr-2">{cat.name}</span>
                        )}
                        
                        {editingCat !== cat.id && (
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            <button onClick={() => startEdit(cat)} className="text-gray-500 hover:text-white transition-colors" title="Edit">
                              <Pencil size={14} />
                            </button>
                            <button onClick={() => setDeleteCatDialog({ isOpen: true, id: cat.id })} className="text-gray-500 hover:text-red-400 transition-colors" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Expense Categories */}
              <div className="bg-[#121212] p-5 rounded-2xl border border-gray-800 flex flex-col h-full w-full">
                <h4 className="text-sm font-medium text-red-400 uppercase tracking-wider mb-4">Expense</h4>
                
                <form onSubmit={handleAddExpenseCat} className="flex gap-2 mb-6">
                  <input 
                    type="text" 
                    value={newExpCat}
                    onChange={(e) => setNewExpCat(e.target.value)}
                    placeholder="New expense category..."
                    className="flex-1 min-w-0 bg-[#0A0A0A] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-gray-600"
                  />
                  <button type="submit" className="shrink-0 p-2 bg-gray-800 rounded-lg text-white hover:bg-gray-700 transition-colors">
                    <Plus size={18} />
                  </button>
                </form>

                <div className="flex-1 overflow-y-auto space-y-2 pr-2 min-h-[150px]">
                  {expenseCategories.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-slate-500 text-sm py-8">
                      No expense categories yet.
                    </div>
                  ) : (
                    expenseCategories.map(cat => (
                      <div key={cat.id} className="flex justify-between items-center p-3 rounded-xl hover:bg-white/5 transition-colors group border border-transparent hover:border-gray-800 w-full min-w-0">
                        {editingCat === cat.id ? (
                          <div className="flex-1 flex gap-2 mr-4 min-w-0">
                            <input 
                              autoFocus
                              type="text" 
                              value={editName}
                              onChange={e => setEditName(e.target.value)}
                              onKeyDown={e => e.key === 'Enter' && handleEditCat(cat.id)}
                              className="flex-1 min-w-0 bg-[#0A0A0A] border border-gray-600 rounded px-2 py-1 text-sm text-white focus:outline-none"
                            />
                            <button onClick={() => handleEditCat(cat.id)} className="text-green-400 text-xs shrink-0">Save</button>
                            <button onClick={() => setEditingCat(null)} className="text-gray-500 text-xs shrink-0">Cancel</button>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-300 truncate flex-1 pr-2">{cat.name}</span>
                        )}
                        
                        {editingCat !== cat.id && (
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            <button onClick={() => startEdit(cat)} className="text-gray-500 hover:text-white transition-colors" title="Edit">
                              <Pencil size={14} />
                            </button>
                            <button onClick={() => setDeleteCatDialog({ isOpen: true, id: cat.id })} className="text-gray-500 hover:text-red-400 transition-colors" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Transfer Categories */}
              <div className="bg-[#121212] p-5 rounded-2xl border border-gray-800 flex flex-col h-full w-full">
                <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-4">Transfer</h4>
                
                <form onSubmit={handleAddTransferCat} className="flex gap-2 mb-6">
                  <input 
                    type="text" 
                    value={newTransCat}
                    onChange={(e) => setNewTransCat(e.target.value)}
                    placeholder="New transfer category..."
                    className="flex-1 min-w-0 bg-[#0A0A0A] border border-gray-800 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-gray-600"
                  />
                  <button type="submit" className="shrink-0 p-2 bg-gray-800 rounded-lg text-white hover:bg-gray-700 transition-colors">
                    <Plus size={18} />
                  </button>
                </form>

                <div className="flex-1 overflow-y-auto space-y-2 pr-2 min-h-[150px]">
                  {transferCategories.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-slate-500 text-sm py-8">
                      No transfer categories yet.
                    </div>
                  ) : (
                    transferCategories.map(cat => (
                      <div key={cat.id} className="flex justify-between items-center p-3 rounded-xl hover:bg-white/5 transition-colors group border border-transparent hover:border-gray-800 w-full min-w-0">
                        {editingCat === cat.id ? (
                          <div className="flex-1 flex gap-2 mr-4 min-w-0">
                            <input 
                              autoFocus
                              type="text" 
                              value={editName}
                              onChange={e => setEditName(e.target.value)}
                              onKeyDown={e => e.key === 'Enter' && handleEditCat(cat.id)}
                              className="flex-1 min-w-0 bg-[#0A0A0A] border border-gray-600 rounded px-2 py-1 text-sm text-white focus:outline-none"
                            />
                            <button onClick={() => handleEditCat(cat.id)} className="text-green-400 text-xs shrink-0">Save</button>
                            <button onClick={() => setEditingCat(null)} className="text-gray-500 text-xs shrink-0">Cancel</button>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-300 truncate flex-1 pr-2">{cat.name}</span>
                        )}
                        
                        {editingCat !== cat.id && (
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            <button onClick={() => startEdit(cat)} className="text-gray-500 hover:text-white transition-colors" title="Edit">
                              <Pencil size={14} />
                            </button>
                            <button onClick={() => setDeleteCatDialog({ isOpen: true, id: cat.id })} className="text-gray-500 hover:text-red-400 transition-colors" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'data') {
      return (
        <div className="space-y-8 animate-in fade-in duration-300">
          <div>
            <h3 className="text-xl font-medium text-white mb-6">Data & Export</h3>
            <div className="space-y-6">
              
              <div className="flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl bg-[#121212] border border-gray-800">
                  <div>
                    <p className="font-medium text-gray-200">Export Transactions</p>
                    <p className="text-sm text-gray-500 mt-1 max-w-md">Download all your financial data as a CSV file to perform your own risk-benefit analysis in Excel or Google Sheets.</p>
                  </div>
                  <button onClick={handleExportCSV} className="px-5 py-2.5 rounded-lg border border-gray-600 text-white text-sm font-medium hover:bg-white hover:text-black hover:border-white transition-all flex items-center gap-2 whitespace-nowrap">
                    <Download size={16} />
                    Export to CSV
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl bg-[#121212] border border-gray-800">
                  <div>
                    <p className="font-medium text-gray-200">Import Transactions</p>
                    <p className="text-sm text-gray-500 mt-1 max-w-md">Upload a CSV file containing Date, Title, Amount, Type, Category, and Wallet columns to batch import data.</p>
                  </div>
                  <div>
                    <input 
                      type="file" 
                      accept=".csv" 
                      ref={fileInputRef} 
                      className="hidden" 
                      onChange={handleImportCSV} 
                    />
                    <button onClick={() => fileInputRef.current?.click()} className="px-5 py-2.5 rounded-lg bg-white text-black text-sm font-medium hover:bg-gray-200 transition-all flex items-center gap-2 whitespace-nowrap">
                      <Upload size={16} />
                      Import from CSV
                    </button>
                  </div>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="mt-8 pt-8 border-t border-gray-800">
                <h4 className="text-sm font-medium text-red-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <AlertTriangle size={16} />
                  Danger Zone
                </h4>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl bg-[#121212] border border-red-900/30">
                  <div>
                    <p className="font-medium text-red-400">Reset Application</p>
                    <p className="text-sm text-gray-500 mt-1 max-w-md">Permanently delete all your wallets, transactions, goals, and settings. This action cannot be undone.</p>
                  </div>
                  <button onClick={() => setResetDialog(true)} className="px-5 py-2.5 rounded-lg bg-red-500/10 text-red-500 border border-red-500/20 text-sm font-medium hover:bg-red-500 hover:text-white transition-all whitespace-nowrap">
                    Delete All Data
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <PageWrapper className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8 min-h-[calc(100vh-4rem)]">
      
      <ConfirmModal 
        isOpen={deleteCatDialog.isOpen}
        title="Delete Category"
        message="Are you sure you want to delete this category? Any transactions using this category might lose their categorization."
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={confirmDeleteCategory}
        onCancel={() => setDeleteCatDialog({ isOpen: false, id: null })}
      />

      <ConfirmModal 
        isOpen={resetDialog}
        title="Reset Application Data"
        message="WARNING: This action will permanently delete all your wallets, transactions, goals, and custom categories. This cannot be undone.\n\nAre you absolutely sure you want to proceed?"
        confirmText="Delete All Data"
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={handleResetApp}
        onCancel={() => setResetDialog(false)}
      />

      {/* Inner Sidebar */}
      <aside className="w-full md:w-64 shrink-0">
        <h2 className="text-3xl font-semibold text-white mb-8">Settings</h2>
        <nav className="flex flex-col gap-2">
          <button 
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left ${activeTab === 'general' ? 'bg-[#121212] text-white shadow-lg shadow-black/50 border border-gray-800' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5 border border-transparent'}`}
          >
            <SettingsIcon size={18} />
            <span className="font-medium text-sm">General</span>
          </button>
          <button 
            onClick={() => setActiveTab('categories')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left ${activeTab === 'categories' ? 'bg-[#121212] text-white shadow-lg shadow-black/50 border border-gray-800' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5 border border-transparent'}`}
          >
            <Tags size={18} />
            <span className="font-medium text-sm">Categories Management</span>
          </button>
          <button 
            onClick={() => setActiveTab('data')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left ${activeTab === 'data' ? 'bg-[#121212] text-white shadow-lg shadow-black/50 border border-gray-800' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5 border border-transparent'}`}
          >
            <Database size={18} />
            <span className="font-medium text-sm">Data & Export</span>
          </button>
        </nav>
      </aside>

      {/* Main Settings Content */}
      <main className="flex-1 bg-[#0A0A0A] md:pl-8 md:border-l border-gray-800/50">
        {renderContent()}
      </main>

    </PageWrapper>
  );
}
