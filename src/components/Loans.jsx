import React, { useState, useEffect } from 'react';
import { Plus, HandCoins, Users, CheckCircle, Clock } from 'lucide-react';
import PageWrapper from './animations/PageWrapper';
import { apiFetch } from '../api';
import { useCurrency } from '../contexts/CurrencyContext';

export default function Loans() {
  const [loans, setLoans] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({ title: '', amount: '', type: 'PAYABLE', due_date: '' });
  const [paymentData, setPaymentData] = useState({ id: null, amount: '' });
  const { formatCurrency, currentCurrency } = useCurrency();

  const fetchLoans = async () => {
    try {
      const res = await apiFetch('/loans');
      setLoans(res || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, []);

  const handleAddLoan = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/loans', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setIsAdding(false);
      setFormData({ title: '', amount: '', type: 'PAYABLE', due_date: '' });
      fetchLoans();
    } catch (e) {
      console.error(e);
      alert("Failed to add loan.");
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    if (!paymentData.id || !paymentData.amount) return;
    try {
      await apiFetch(`/loans/${paymentData.id}/pay`, {
        method: 'PUT',
        body: JSON.stringify({ amount: paymentData.amount })
      });
      setPaymentData({ id: null, amount: '' });
      fetchLoans();
    } catch (e) {
      console.error(e);
      alert("Failed to record payment.");
    }
  };

  const payables = (loans || []).filter(l => l.type === 'PAYABLE');
  const receivables = (loans || []).filter(l => l.type === 'RECEIVABLE');

  const renderLoanCard = (loan) => {
    const isClosed = loan.status === 'CLOSED';
    const progress = Math.min((loan.paid_amount / loan.amount) * 100, 100);
    const accentColor = loan.type === 'PAYABLE' ? '#ff003c' : '#00ff66';

    return (
      <div key={loan.id} className="bg-[#121212] border border-gray-800 p-5 rounded-2xl relative overflow-hidden group">
        {/* Glow effect */}
        <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: accentColor, opacity: 0.5, boxShadow: `0 0 10px ${accentColor}` }}></div>
        
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">{loan.title}</h3>
            <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
              <Clock size={12} /> Due: {loan.due_date ? new Date(loan.due_date).toLocaleDateString() : 'No date'}
            </p>
          </div>
          {isClosed ? (
            <span className="flex items-center gap-1 text-xs font-medium text-gray-400 bg-gray-900 px-2 py-1 rounded-full">
              <CheckCircle size={12} /> Cleared
            </span>
          ) : (
            <span className="text-xs font-medium text-white bg-black border border-gray-700 px-2 py-1 rounded-full">
              Active
            </span>
          )}
        </div>

        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-400">Paid: {formatCurrency(loan.paid_amount)}</span>
          <span className="text-white font-medium">Total: {formatCurrency(loan.amount)}</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-black rounded-full overflow-hidden mb-4 border border-gray-900">
          <div 
            className="h-full rounded-full transition-all duration-1000"
            style={{ width: `${progress}%`, backgroundColor: accentColor, boxShadow: `0 0 8px ${accentColor}` }}
          ></div>
        </div>

        {!isClosed && (
          <div className="mt-4 pt-4 border-t border-gray-800">
            {paymentData.id === loan.id ? (
              <form onSubmit={handlePay} className="flex gap-2">
                <input 
                  type="number" 
                  min="1" 
                  step="0.01"
                  required
                  placeholder="Amount" 
                  className="flex-1 bg-black border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-white"
                  value={paymentData.amount}
                  onChange={(e) => setPaymentData({...paymentData, amount: e.target.value})}
                />
                <button type="submit" className="bg-white text-black px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-gray-200">
                  Save
                </button>
                <button type="button" onClick={() => setPaymentData({id:null, amount:''})} className="text-gray-500 hover:text-white px-2">
                  Cancel
                </button>
              </form>
            ) : (
              <button 
                onClick={() => setPaymentData({ id: loan.id, amount: '' })}
                className="w-full py-2 bg-black border border-gray-700 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:border-gray-500 transition-colors"
              >
                Record Payment
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <PageWrapper className="max-w-5xl mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-semibold text-white flex items-center gap-3">
            <HandCoins size={28} className="text-brand" />
            Debt & Loans
          </h2>
          <p className="text-sm text-gray-500 mt-1">Track money you owe and money owed to you.</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="bg-brand text-black px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-opacity-90 transition-all shadow-[0_0_15px_rgba(255,255,255,0.3)]"
        >
          <Plus size={16} /> New Record
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleAddLoan} className="bg-[#121212] border border-gray-800 p-6 rounded-2xl animate-fade-in">
          <h3 className="text-lg font-medium text-white mb-4">Add New Record</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Title</label>
              <input type="text" required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full bg-black border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand" placeholder="e.g. John's Lunch" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Amount</label>
              <input type="number" required min="1" step="0.01" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} className="w-full bg-black border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand" placeholder="0.00" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
              <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="w-full bg-black border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand">
                <option value="PAYABLE">I Owe Someone (Payable)</option>
                <option value="RECEIVABLE">Someone Owes Me (Receivable)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Due Date</label>
              <input type="date" value={formData.due_date} onChange={e => setFormData({...formData, due_date: e.target.value})} className="w-full bg-black border border-gray-800 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-brand" />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-400 hover:text-white">Cancel</button>
            <button type="submit" className="bg-white text-black px-6 py-2 rounded-lg text-sm font-medium hover:bg-gray-200">Save Record</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Payable Section */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-full bg-[#ff003c]/10 flex items-center justify-center text-[#ff003c]">
              <HandCoins size={16} />
            </div>
            <h3 className="text-xl font-medium text-white">I Owe (Payable)</h3>
          </div>
          <div className="space-y-4">
            {payables.length === 0 ? (
              <p className="text-gray-600 text-sm italic">You have no debts. Excellent!</p>
            ) : (
              payables.map(renderLoanCard)
            )}
          </div>
        </section>

        {/* Receivable Section */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-full bg-[#00ff66]/10 flex items-center justify-center text-[#00ff66]">
              <Users size={16} />
            </div>
            <h3 className="text-xl font-medium text-white">Owed To Me (Receivable)</h3>
          </div>
          <div className="space-y-4">
            {receivables.length === 0 ? (
              <p className="text-gray-600 text-sm italic">No one owes you money right now.</p>
            ) : (
              receivables.map(renderLoanCard)
            )}
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}
