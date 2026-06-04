import React, { useState, useEffect } from 'react';
import { Target, Plus, TrendingUp, Clock, AlertCircle, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';
import PageWrapper from './animations/PageWrapper';
import CustomSelect from './CustomSelect';
import { useCurrency } from '../contexts/CurrencyContext';

// --- Mock Data ---
const MOCK_GOALS = [];

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const { formatCurrency, currentCurrency } = useCurrency();
  
  // Modal State
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalForm, setGoalForm] = useState({ title: '', targetAmount: '', deadline: '' });
  
  const [wallets, setWallets] = useState([]);
  const [goalToDelete, setGoalToDelete] = useState(null);
  const [refundWalletId, setRefundWalletId] = useState('');

  useEffect(() => {
    apiFetch('/goals')
      .then(data => {
        setGoals(data.map(g => ({
          id: g.id,
          title: g.title,
          currentAmount: g.current_amount,
          targetAmount: g.target_amount,
          monthlyContribution: g.monthly_contribution || 0
        })));
      })
      .catch(console.error);

    apiFetch('/wallets')
      .then(setWallets)
      .catch(console.error);
  }, []);

  const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);

  // Helper function to calculate ETA
  const calculateETA = (current, target, monthlyRate) => {
    const remaining = target - current;
    if (remaining <= 0) return 'Goal reached!';
    if (monthlyRate <= 0) return 'No active contributions';
    
    const months = Math.ceil(remaining / monthlyRate);
    if (months > 12) {
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;
      return `At current rate, reaching target in ${years}y ${remainingMonths}m`;
    }
    return `At current rate, reaching target in ${months} month${months > 1 ? 's' : ''}`;
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    
    const { title, targetAmount, deadline } = goalForm;
    console.log("Form Submitted:", { title, targetAmount, deadline });

    if (!title || !targetAmount || !deadline) return;
    
    try {
      const newGoalData = await apiFetch('/goals', {
        method: 'POST',
        body: JSON.stringify({
          title: title,
          target_amount: Number(targetAmount),
          deadline: deadline
        })
      });
      
      setGoals(prev => [
        ...prev, 
        { 
          id: newGoalData?.id || Date.now(), 
          title, 
          targetAmount: Number(targetAmount), 
          currentAmount: 0, 
          deadline 
        }
      ]);
      
      setShowGoalModal(false);
      setGoalForm({ title: '', targetAmount: '', deadline: '' });
    } catch (err) {
      console.error(err);
    }
  };

  const initiateDelete = (goal) => {
    if (goal.currentAmount > 0) {
      setGoalToDelete(goal);
      setRefundWalletId(wallets.length > 0 ? wallets[0].id : '');
    } else {
      executeDelete(goal.id, null);
    }
  };

  const executeDelete = async (id, walletId) => {
    try {
      await apiFetch(`/goals/${id}`, {
        method: 'DELETE',
        body: JSON.stringify({ refund_wallet_id: walletId })
      });
      setGoals(prev => prev.filter(g => g.id !== id));
      setGoalToDelete(null);
    } catch (err) {
      console.error('Failed to delete goal:', err);
    }
  };

  return (
    <PageWrapper className="max-w-6xl mx-auto space-y-8">
      
      {/* Top Section: Goal Summary */}
      <section className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-3xl font-semibold text-white">Savings & Goals</h2>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-5xl font-semibold text-white">{formatCurrency(totalSaved)}</span>
            <span className="text-xl text-gray-500 font-medium">/ {formatCurrency(totalTarget)}</span>
          </div>
          <p className="text-sm text-gray-500 mt-2">Overall progression towards your financial reality.</p>
        </div>
        <button 
          onClick={() => setShowGoalModal(true)}
          className="px-5 py-2.5 rounded-lg border border-gray-700 bg-white text-black text-sm font-medium hover:bg-gray-200 transition-all flex items-center gap-2 shadow-lg shadow-white/5"
        >
          <Plus size={16} />
          Create New Goal
        </button>
      </section>

      {/* Grid Section: Goal Cards / Fallback */}
      {goals.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {goals.map((goal) => {
            const percentage = Math.min(100, (goal.currentAmount / goal.targetAmount) * 100);
            const formattedPercentage = percentage.toFixed(1);
            const etaMessage = calculateETA(goal.currentAmount, goal.targetAmount, goal.monthlyContribution);

            return (
              <div key={goal.id} className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col justify-between hover:border-gray-700 transition-colors group">
                <div className="flex justify-between items-start mb-8">
                  <div className="flex-1 pr-4">
                    <h3 className="text-lg font-medium text-gray-200 group-hover:text-white transition-colors">
                      {goal.title}
                    </h3>
                  </div>
                  <button 
                    onClick={() => initiateDelete(goal)}
                    className="text-gray-500 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                    title="Delete Goal"
                  >
                    <Trash2 size={16} />
                  </button>
                  <div className="text-right ml-4">
                    <p className="text-xl font-semibold text-white">{formatCurrency(goal.currentAmount)}</p>
                    <p className="text-xs text-gray-500 mt-1">/ {formatCurrency(goal.targetAmount)}</p>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-3xl font-semibold text-white">{formattedPercentage}%</span>
                  </div>
                  <div className="w-full h-1 bg-gray-900 rounded-full overflow-hidden mb-4">
                    <div 
                      className="h-full bg-white rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-gray-500 bg-[#0A0A0A] border border-gray-800/50 p-2.5 rounded-lg">
                    <Clock size={14} className="text-gray-400" />
                    <span>{etaMessage}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <section className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-gray-800 rounded-2xl bg-[#0A0A0A]">
          <div className="text-center space-y-4">
            <h3 className="text-xl font-medium text-gray-300">No financial goals set.</h3>
            <p className="text-gray-500 text-sm max-w-sm mx-auto">Define your reality and start aiming.</p>
            <button 
              onClick={() => setShowGoalModal(true)}
              className="mt-4 px-6 py-3 rounded-lg bg-white text-black text-sm font-medium hover:bg-gray-200 transition-all shadow-lg shadow-white/5 flex items-center gap-2 mx-auto"
            >
              <Plus size={18} />
              Create New Goal
            </button>
          </div>
        </section>
      )}

      {/* Bottom Insights (Optional addition to enhance the "Acknowledge reality" vibe) */}
      {goals.length > 0 && (
        <section className="bg-[#121212] border border-gray-800 p-5 rounded-xl flex gap-4 items-start">
          <AlertCircle size={20} className="text-gray-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-gray-300">Reality Check</h4>
            <p className="text-sm text-gray-500 mt-1 leading-relaxed">
              Based on your current contribution rate, it will take over 2 years to reach the "FPS Gaming Hardware Upgrade". Consider re-evaluating your monthly budget allocations or increasing your side hustle income if you wish to accelerate this timeline.
            </p>
          </div>
        </section>
      )}

      {/* Create Goal Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-[#121212] border border-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-xl font-medium text-white mb-6">Create New Goal</h3>
            <form onSubmit={handleCreateGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Goal Title</label>
                <input 
                  type="text" 
                  value={goalForm.title} 
                  onChange={e => setGoalForm({...goalForm, title: e.target.value})} 
                  placeholder="e.g. New Car, Vacation" 
                  className="w-full bg-transparent border-b border-gray-800 text-white px-2 py-2 text-sm focus:border-white focus:outline-none transition-colors"
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Target Amount ({currentCurrency})</label>
                <input 
                  type="number" 
                  value={goalForm.targetAmount} 
                  onChange={e => setGoalForm({...goalForm, targetAmount: e.target.value})} 
                  placeholder="0.00" 
                  min="1"
                  className="w-full bg-transparent border-b border-gray-800 text-white px-2 py-2 text-sm focus:border-white focus:outline-none transition-colors appearance-none"
                  required 
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Deadline</label>
                <input 
                  type="date" 
                  value={goalForm.deadline} 
                  onChange={e => setGoalForm({...goalForm, deadline: e.target.value})} 
                  className="w-full bg-transparent border-b border-gray-800 text-white px-2 py-2 text-sm focus:border-white focus:outline-none transition-colors [color-scheme:dark]"
                  required 
                />
              </div>
              
              <div className="flex gap-3 pt-4">
                <button 
                  type="button" 
                  onClick={() => setShowGoalModal(false)} 
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 bg-white text-black py-2.5 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors shadow-lg shadow-white/5"
                >
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Goal & Refund Modal */}
      {goalToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-[#121212] border border-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-xl font-medium text-white mb-2">Delete Goal</h3>
            <p className="text-sm text-gray-400 mb-6">
              This goal has an accumulated balance of <strong className="text-white">{formatCurrency(goalToDelete.currentAmount)}</strong>. Please select a wallet to refund these funds to.
            </p>
            <form onSubmit={(e) => { e.preventDefault(); executeDelete(goalToDelete.id, refundWalletId); }} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Refund To</label>
                <CustomSelect 
                  name="refund_wallet_id"
                  value={refundWalletId} 
                  onChange={e => setRefundWalletId(e.target.value)} 
                  placeholder="Select Wallet"
                  options={wallets.map(w => ({ value: w.id, label: w.name }))}
                  required 
                />
              </div>
              
              <div className="flex gap-3 pt-4">
                <button 
                  type="button" 
                  onClick={() => setGoalToDelete(null)} 
                  className="flex-1 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 bg-red-500 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20"
                >
                  Confirm Delete
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </PageWrapper>
  );
}
