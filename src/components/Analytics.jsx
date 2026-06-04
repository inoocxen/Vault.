import React, { useState, useEffect, useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Target, Flame, Trophy, AlertCircle, Info, TrendingUp, Activity } from 'lucide-react';
import PageWrapper from './animations/PageWrapper';
import { apiFetch } from '../api';
import { useTransaction } from '../contexts/TransactionContext';
import { useCurrency } from '../contexts/CurrencyContext';

// --- Custom Components ---
const CustomTooltip = ({ active, payload }) => {
  const { formatCurrency } = useCurrency();
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#121212] border border-gray-800 p-3 rounded-lg shadow-xl">
        <p className="text-gray-300 text-sm font-medium">{payload[0].name}</p>
        <p className="text-white text-base font-semibold mt-1">
          {formatCurrency(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
};

export default function Analytics() {
  const { transactions } = useTransaction();
  const { formatCurrency } = useCurrency();
  const [kpi, setKpi] = useState({ savings_rate: 0, burn_rate: 0, top_expense: null });
  const [pieMode, setPieMode] = useState('EXPENSE');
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

  // Compute Data Dynamically from Context with useMemo
  const { chartData, TOTAL_AMOUNT } = useMemo(() => {
    const filteredTransactions = transactions.filter(t => t.type === pieMode);
    const groupedData = filteredTransactions.reduce((acc, t) => {
      const cat = t.category_name || 'Uncategorized';
      acc[cat] = (acc[cat] || 0) + t.amount;
      return acc;
    }, {});

    const colors = pieMode === 'EXPENSE'
      ? ['#ff003c', '#ff4d79', '#ff80a6', '#ffb3d2', '#ffe6f0', '#ffffff'] // Tech Red
      : ['#00ff66', '#33ff85', '#66ffa3', '#99ffc2', '#ccffe0', '#ffffff']; // Tech Green

    const data = Object.entries(groupedData)
      .sort((a, b) => b[1] - a[1]) // Sort by amount descending
      .map(([name, value], i) => ({
        name,
        value,
        color: colors[i % colors.length]
      }));

    const total = data.reduce((sum, item) => sum + item.value, 0);
    return { chartData: data, TOTAL_AMOUNT: total };
  }, [transactions, pieMode]);

  // For Top Expense KPI
  const expenseDataForKpi = useMemo(() => {
    return Object.entries(
      transactions.filter(t => t.type === 'EXPENSE').reduce((acc, t) => {
        const cat = t.category_name || 'Uncategorized';
        acc[cat] = (acc[cat] || 0) + t.amount;
        return acc;
      }, {})
    ).sort((a, b) => b[1] - a[1]);
  }, [transactions]);

  // Forecasting Logic
  const { data: forecastData, avg: avgSavings } = useMemo(() => {
    if (transactions.length === 0) return { data: [], avg: 0 };
    
    const totalIncome = transactions.filter(t => t.type === 'INCOME').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'EXPENSE').reduce((sum, t) => sum + t.amount, 0);
    let currentBalance = totalIncome - totalExpense;

    const months = new Set(transactions.map(t => {
      const d = new Date(t.transaction_date);
      return `${d.getFullYear()}-${d.getMonth()}`;
    }));
    const monthCount = Math.max(1, months.size);
    const avgMonthlySavings = currentBalance / monthCount;
    
    const forecast = [];
    const date = new Date();
    
    forecast.push({
      month: 'Now',
      balance: currentBalance
    });

    for (let i = 1; i <= 6; i++) {
      date.setMonth(date.getMonth() + 1);
      currentBalance += avgMonthlySavings;
      forecast.push({
        month: date.toLocaleString('default', { month: 'short' }),
        balance: Math.max(0, currentBalance)
      });
    }
    return { data: forecast, avg: avgMonthlySavings };
  }, [transactions]);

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
            <h3 className="text-4xl font-semibold text-white">{formatCurrency(kpi.burn_rate)}<span className="text-xl text-gray-500">/day</span></h3>
            <p className="text-xs text-gray-500 mt-1">{kpi.burn_rate > 0 ? 'Daily average' : 'No expenses yet'}</p>
          </div>
        </div>

        <div className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col justify-between h-36 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <Trophy size={64} />
          </div>
          <p className="text-gray-500 text-sm font-medium uppercase tracking-wider relative z-10">Top Expense</p>
          <div className="relative z-10">
            <h3 className="text-2xl font-semibold text-white truncate">{expenseDataForKpi.length > 0 ? expenseDataForKpi[0][0] : 'N/A'}</h3>
            <p className="text-xs text-gray-500 mt-1">{expenseDataForKpi.length > 0 ? `${formatCurrency(expenseDataForKpi[0][1])} total` : 'No data available'}</p>
          </div>
        </div>
      </section>

      {/* Middle Section: Category Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left: Donut Chart */}
        <div className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-medium text-gray-400">Category Breakdown</h3>
            <div className="flex bg-black rounded-lg p-1 border border-gray-800">
              <button 
                onClick={() => setPieMode('EXPENSE')} 
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${pieMode === 'EXPENSE' ? 'bg-[#ff003c] text-white' : 'text-gray-500 hover:text-white'}`}
              >
                Expense
              </button>
              <button 
                onClick={() => setPieMode('INCOME')} 
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${pieMode === 'INCOME' ? 'bg-[#00ff66] text-black' : 'text-gray-500 hover:text-white'}`}
              >
                Income
              </button>
            </div>
          </div>
          
          <div className="flex-1 w-full relative min-h-[280px]">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={chartData.length > 0 ? chartData : [{ name: 'No Data', value: 1, color: '#1f2937' }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={85}
                  outerRadius={105}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  {(chartData.length > 0 ? chartData : [{ name: 'No Data', value: 1, color: '#1f2937' }]).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                {chartData.length > 0 && <Tooltip content={<CustomTooltip />} />}
              </PieChart>
            </ResponsiveContainer>
            {/* Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-gray-500 text-xs uppercase tracking-wider mb-1">Total {pieMode}</span>
              <span className={`text-2xl font-semibold ${pieMode === 'EXPENSE' ? 'text-[#ff003c]' : 'text-[#00ff66]'}`}>{formatCurrency(TOTAL_AMOUNT)}</span>
            </div>
          </div>
        </div>

        {/* Right: Category List */}
        <div className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col">
          <h3 className="text-lg font-medium text-gray-400 mb-6">Breakdown Details</h3>
          <div className="flex-1 flex flex-col justify-center space-y-6">
            {TOTAL_AMOUNT > 0 ? (
              chartData.filter(item => item.value > 0).map((item, index) => {
                const percentage = TOTAL_AMOUNT > 0 ? ((item.value / TOTAL_AMOUNT) * 100).toFixed(1) : "0.0";
                return (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-sm shadow-[0_0_8px_rgba(255,255,255,0.2)]" style={{ backgroundColor: item.color, boxShadow: `0 0 10px ${item.color}` }}></div>
                        <span className="text-sm font-medium text-gray-200">{item.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold text-white">{formatCurrency(item.value)}</span>
                        <span className="text-xs text-gray-500 ml-2">({percentage}%)</span>
                      </div>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full h-1 bg-gray-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-1000"
                        style={{ width: `${percentage}%`, backgroundColor: item.color, boxShadow: `0 0 10px ${item.color}` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500 text-sm py-8">
                No {pieMode.toLowerCase()} data to analyze yet.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* New Section: Financial Forecasting */}
      <section className="bg-[#121212] border border-gray-800 p-6 rounded-2xl flex flex-col">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-lg font-medium text-white flex items-center gap-2">
              <TrendingUp size={20} className="text-brand" />
              Wealth Forecasting (6 Months)
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              Based on your average saving rate of <span className={avgSavings >= 0 ? "text-[#00ff66]" : "text-[#ff003c]"}>{formatCurrency(avgSavings)}/month</span>
            </p>
          </div>
        </div>
        
        <div className="flex-1 w-full relative min-h-[300px]">
          {forecastData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={forecastData} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="month" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value >= 1000 ? (value/1000).toFixed(0) + 'k' : value}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#121212', borderColor: '#1f2937', borderRadius: '8px' }}
                  itemStyle={{ color: '#00ff66' }}
                  formatter={(value) => [`${formatCurrency(value)}`, 'Projected Balance']}
                />
                <Line 
                  type="monotone" 
                  dataKey="balance" 
                  stroke="#00ff66" 
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#121212', stroke: '#00ff66', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#00ff66' }}
                  strokeDasharray="5 5"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <Activity size={32} className="mb-2 opacity-50" />
              <p>Need more transaction data to forecast.</p>
            </div>
          )}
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
