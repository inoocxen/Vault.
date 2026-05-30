import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Target, Flame, Trophy, AlertCircle, Info } from 'lucide-react';
import PageWrapper from './animations/PageWrapper';
import { apiFetch } from '../api';
import { useTransaction } from '../contexts/TransactionContext';

// --- Custom Components ---
const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#121212] border border-gray-800 p-3 rounded-lg shadow-xl">
        <p className="text-gray-300 text-sm font-medium">{payload[0].name}</p>
        <p className="text-white text-base font-semibold mt-1">
          ฿{payload[0].value.toLocaleString()}
        </p>
      </div>
    );
  }
  return null;
};

export default function Analytics() {
  const { transactions } = useTransaction();
  const [kpi, setKpi] = useState({ savings_rate: 0, burn_rate: 0, top_expense: null });
  const [insights, setInsights] = useState([
    {
      type: 'info',
      message: 'Not enough data for comparison. Keep logging your transactions.'
    }
  ]);

  useEffect(() => {
    apiFetch('/analytics/kpi')
      .then(data => {
        setKpi({
          savings_rate: data.savingsRate || 0,
          burn_rate: data.burnRate || 0
        });
      })
      .catch(console.error);

    apiFetch('/analytics/insights')
      .then(data => {
        if (data && data.insight) {
          setInsights([{ type: 'info', message: data.insight }]);
        }
      })
      .catch(console.error);
  }, []);

  // Compute Expense Data Dynamically from Context
  const expenseTransactions = transactions.filter(t => t.type === 'EXPENSE');
  const groupedExpenses = expenseTransactions.reduce((acc, t) => {
    const cat = t.category_name || 'Uncategorized';
    acc[cat] = (acc[cat] || 0) + t.amount;
    return acc;
  }, {});

  const colors = ['#FFFFFF', '#D1D5DB', '#9CA3AF', '#6B7280', '#4B5563', '#374151'];
  const expenseData = Object.entries(groupedExpenses)
    .sort((a, b) => b[1] - a[1]) // Sort by amount descending
    .map(([name, value], i) => ({
      name,
      value,
      color: colors[i % colors.length]
    }));

  const TOTAL_EXPENSE = expenseData.reduce((sum, item) => sum + item.value, 0);

  return (
    <PageWrapper className="max-w-6xl mx-auto space-y-8">
      
      {/* Header */}
      <div>
        <h2 className="text-3xl font-semibold text-white">Analytics</h2>
        <p className="text-sm text-gray-500 mt-1">Financial reality check & risk-benefit analysis.</p>
      </div>

      {/* Top Section: KPIs */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col justify-between h-36 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <Target size={64} />
          </div>
          <p className="text-gray-500 text-sm font-medium uppercase tracking-wider relative z-10">Savings Rate</p>
          <div className="relative z-10">
            <h3 className="text-4xl font-semibold text-white">{kpi.savings_rate > 0 ? `${kpi.savings_rate.toFixed(1)}%` : '0%'}</h3>
            <p className="text-xs text-gray-500 mt-1">{kpi.savings_rate > 0 ? 'Current rate' : 'Start saving to see progress'}</p>
          </div>
        </div>

        <div className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col justify-between h-36 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <Flame size={64} />
          </div>
          <p className="text-gray-500 text-sm font-medium uppercase tracking-wider relative z-10">Burn Rate</p>
          <div className="relative z-10">
            <h3 className="text-4xl font-semibold text-white">${kpi.burn_rate}<span className="text-xl text-gray-500">/day</span></h3>
            <p className="text-xs text-gray-500 mt-1">{kpi.burn_rate > 0 ? 'Daily average' : 'No expenses yet'}</p>
          </div>
        </div>

        <div className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col justify-between h-36 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <Trophy size={64} />
          </div>
          <p className="text-gray-500 text-sm font-medium uppercase tracking-wider relative z-10">Top Expense</p>
          <div className="relative z-10">
            <h3 className="text-2xl font-semibold text-white truncate">{expenseData.length > 0 ? expenseData[0].name : 'N/A'}</h3>
            <p className="text-xs text-gray-500 mt-1">{expenseData.length > 0 ? `฿${expenseData[0].value.toLocaleString()} total` : 'No data available'}</p>
          </div>
        </div>
      </section>

      {/* Middle Section: Category Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left: Donut Chart */}
        <div className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col">
          <h3 className="text-lg font-medium text-gray-400 mb-6">Expense by Category</h3>
          <div className="flex-1 w-full relative min-h-[280px]">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={expenseData.length > 0 ? expenseData : [{ name: 'No Data', value: 1, color: '#1f2937' }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={85}
                  outerRadius={105}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  {(expenseData.length > 0 ? expenseData : [{ name: 'No Data', value: 1, color: '#1f2937' }]).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                {expenseData.length > 0 && <Tooltip content={<CustomTooltip />} />}
              </PieChart>
            </ResponsiveContainer>
            {/* Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-gray-500 text-xs uppercase tracking-wider mb-1">Total</span>
              <span className="text-2xl font-semibold text-white">฿{TOTAL_EXPENSE.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Right: Category List */}
        <div className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col">
          <h3 className="text-lg font-medium text-gray-400 mb-6">Breakdown Details</h3>
          <div className="flex-1 flex flex-col justify-center space-y-6">
            {TOTAL_EXPENSE > 0 ? (
              expenseData.filter(item => item.value > 0).map((item, index) => {
                const percentage = TOTAL_EXPENSE > 0 ? ((item.value / TOTAL_EXPENSE) * 100).toFixed(1) : "0.0";
                return (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }}></div>
                        <span className="text-sm font-medium text-gray-200">{item.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold text-white">฿{item.value.toLocaleString()}</span>
                        <span className="text-xs text-gray-500 ml-2">({percentage}%)</span>
                      </div>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full h-1 bg-gray-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-1000"
                        style={{ width: `${percentage}%`, backgroundColor: item.color }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500 text-sm py-8">
                No expense data to analyze yet.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Section: Reality Check & Insights */}
      <section className="bg-[#121212] border border-gray-800 p-6 rounded-2xl">
        <h3 className="text-lg font-medium text-gray-400 mb-6 flex items-center gap-2">
          <AlertCircle size={20} className="text-gray-500" />
          Reality Check & Insights
        </h3>
        <div className="space-y-4">
          {insights.map((insight, index) => (
            <div 
              key={index} 
              className="flex items-start gap-4 p-4 rounded-xl border border-gray-800/50 bg-[#0A0A0A]"
            >
              <div className="mt-0.5">
                {insight.type === 'warning' && <AlertCircle size={18} className="text-gray-400" />}
                {insight.type === 'info' && <Info size={18} className="text-gray-500" />}
                {insight.type === 'success' && <Target size={18} className="text-gray-300" />}
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">
                {insight.message}
              </p>
            </div>
          ))}
        </div>
      </section>

    </PageWrapper>
  );
}
