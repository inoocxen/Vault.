import React, { useState, useMemo, useEffect } from 'react';
import { Search, Filter, Calendar, ChevronLeft, ChevronRight, Pencil, Trash2, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { apiFetch } from '../api';
import PageWrapper from './animations/PageWrapper';
import AnimatedList from './animations/AnimatedList';
import AnimatedListItem from './animations/AnimatedListItem';
import ConfirmModal from './ConfirmModal';
import { useTransaction } from '../contexts/TransactionContext';
import { useCurrency } from '../contexts/CurrencyContext';
import CustomSelect from './CustomSelect';

export default function Transactions() {
  const { transactions, deleteTransaction } = useTransaction();
  const { formatCurrency } = useCurrency();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterWallet, setFilterWallet] = useState('All');
  const [filterType, setFilterType] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterDate, setFilterDate] = useState('All Time');
  
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, id: null });
  const itemsPerPage = 8;

  // Extract unique options for dropdowns dynamically
  const wallets = ['All', ...new Set(transactions.map(t => t.wallet_name || t.wallet))].filter(Boolean);
  
  const availableCategories = useMemo(() => {
    const filteredByCategory = filterType === 'All' 
      ? transactions 
      : transactions.filter(t => t.type === filterType);
    return ['All', ...new Set(filteredByCategory.map(t => t.category_name || t.category))].filter(Boolean);
  }, [transactions, filterType]);

  // Logic: Filter and Search
  const filteredData = useMemo(() => {
    return transactions.filter(t => {
      const title = t.description || t.title || '';
      const walletName = t.wallet_name || t.wallet || '';
      const categoryName = t.category_name || t.category || '';
      
      const matchSearch = title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchWallet = filterWallet === 'All' || walletName === filterWallet;
      const matchType = filterType === 'All' || t.type === filterType;
      const matchCategory = filterCategory === 'All' || categoryName === filterCategory;
      return matchSearch && matchWallet && matchType && matchCategory;
    });
  }, [transactions, searchQuery, filterWallet, filterType, filterCategory]);

  // Logic: Pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Handlers
  const handleDelete = async () => {
    if (!deleteDialog.id) return;
    try {
      await deleteTransaction(deleteDialog.id);
      setDeleteDialog({ isOpen: false, id: null });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <PageWrapper className="max-w-6xl mx-auto flex flex-col h-full">
      
      {/* Delete Confirmation Modal */}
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
      
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-semibold text-white">All Transactions</h2>
          <p className="text-sm text-gray-500 mt-1">Manage and track your income and expenses.</p>
        </div>
        
        <div className="relative w-full sm:w-72">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={16} className="text-gray-500" />
          </div>
          <input 
            type="text" 
            placeholder="Search transactions..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 bg-[#121212] border border-gray-800 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-gray-600 transition-colors"
          />
        </div>
      </div>

      {/* Filter Controls */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <CustomSelect 
          value={filterWallet} 
          onChange={(e) => { setFilterWallet(e.target.value); setCurrentPage(1); }}
          buttonClassName="w-full bg-[#121212] border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-gray-300 focus:outline-none focus:border-gray-600 transition-colors flex justify-between items-center"
          icon={Filter}
          options={wallets.map(w => ({ value: w, label: w === 'All' ? 'All Wallets' : w }))}
        />

        <CustomSelect 
          value={filterType} 
          onChange={(e) => { 
            setFilterType(e.target.value); 
            setFilterCategory('All'); 
            setCurrentPage(1); 
          }}
          buttonClassName="w-full bg-[#121212] border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-gray-300 focus:outline-none focus:border-gray-600 transition-colors flex justify-between items-center"
          icon={Filter}
          options={[
            { value: 'All', label: 'All Types' },
            { value: 'INCOME', label: 'Income' },
            { value: 'EXPENSE', label: 'Expense' },
            { value: 'TRANSFER', label: 'Transfer' }
          ]}
        />

        <CustomSelect 
          value={filterCategory} 
          onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
          buttonClassName="w-full bg-[#121212] border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-gray-300 focus:outline-none focus:border-gray-600 transition-colors flex justify-between items-center"
          icon={Filter}
          options={availableCategories.map(c => ({ value: c, label: c === 'All' ? 'All Categories' : c }))}
        />

        <CustomSelect 
          value={filterDate} 
          onChange={(e) => { setFilterDate(e.target.value); setCurrentPage(1); }}
          buttonClassName="w-full bg-[#121212] border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-gray-300 focus:outline-none focus:border-gray-600 transition-colors flex justify-between items-center"
          icon={Calendar}
          options={[
            { value: 'All Time', label: 'All Time' },
            { value: 'This Month', label: 'This Month' },
            { value: 'Last Month', label: 'Last Month' }
          ]}
        />
      </div>

      {/* Content Section */}
      {transactions.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-gray-800 rounded-2xl bg-[#0A0A0A] p-12">
          <div className="bg-[#121212] p-4 rounded-full mb-4">
            <Search size={32} className="text-gray-600" />
          </div>
          <h3 className="text-xl font-medium text-white mb-2">No transactions found.</h3>
          <p className="text-gray-500 text-center max-w-sm">
            Start logging your financial journey. Add your first transaction on the Dashboard.
          </p>
        </div>
      ) : (
        <div className="flex-1 bg-[#0A0A0A] rounded-2xl border border-gray-800 overflow-hidden flex flex-col">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-800 text-xs uppercase tracking-wider text-gray-500 bg-[#121212]/50">
                  <th className="px-6 py-4 font-medium whitespace-nowrap">Date</th>
                  <th className="px-6 py-4 font-medium whitespace-nowrap">Transaction Title</th>
                  <th className="px-6 py-4 font-medium whitespace-nowrap">Category</th>
                  <th className="px-6 py-4 font-medium whitespace-nowrap">Wallet</th>
                  <th className="px-6 py-4 font-medium text-right whitespace-nowrap">Amount</th>
                  <th className="px-6 py-4 font-medium text-center whitespace-nowrap w-24">Action</th>
                </tr>
              </thead>
              <AnimatedList as="tbody">
                {paginatedData.map((t) => (
                  <AnimatedListItem as="tr" key={t.id} className="border-b border-gray-800/50 hover:bg-[#151515] transition-colors duration-150 ease-in-out group">
                    <td className="px-6 py-4 text-sm text-gray-400 whitespace-nowrap">{new Date(t.transaction_date || t.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-sm text-gray-200 font-medium whitespace-nowrap">{t.description || t.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-400 whitespace-nowrap">
                      <span className="bg-gray-800/50 px-2.5 py-1 rounded-md text-xs text-gray-300 font-medium tracking-wide">
                        {t.category_name || t.category || 'Internal Transfer'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400 whitespace-nowrap">{t.wallet_name || t.wallet}</td>
                    <td className="px-6 py-4 text-sm text-right whitespace-nowrap">
                      <div className={`flex items-center justify-end gap-1.5 font-medium ${
                        t.type === 'TRANSFER' ? 'text-gray-400' : (t.type === 'INCOME' ? 'text-green-400' : 'text-red-400')
                      }`}>
                        {t.type === 'INCOME' || (t.type === 'TRANSFER' && t.amount > 0) ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        {t.type === 'INCOME' || (t.type === 'TRANSFER' && t.amount > 0) ? '+' : '-'}{formatCurrency(Math.abs(t.amount))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => setDeleteDialog({ isOpen: true, id: t.id })} className="text-gray-500 hover:text-red-400 transition-colors" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </AnimatedListItem>
                ))}
                {paginatedData.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                      No transactions found matching your criteria.
                    </td>
                  </tr>
                )}
              </AnimatedList>
            </table>
          </div>

          {/* Footer / Pagination */}
          {totalPages > 0 && (
            <div className="border-t border-gray-800 p-4 flex items-center justify-between bg-[#121212]/30">
              <p className="text-sm text-gray-500">
                Showing <span className="text-gray-300 font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-gray-300 font-medium">{Math.min(currentPage * itemsPerPage, filteredData.length)}</span> of <span className="text-gray-300 font-medium">{filteredData.length}</span> results
              </p>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const page = idx + 1;
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === page 
                          ? 'bg-white text-black' 
                          : 'text-gray-400 hover:text-white hover:bg-gray-800'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}

                <button 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

    </PageWrapper>
  );
}
