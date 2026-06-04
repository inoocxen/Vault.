import React from 'react';
import { useCurrency } from '../contexts/CurrencyContext';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const processChartData = (transactions) => {
  const dataMap = {};
  MONTHS.forEach(m => dataMap[m] = { name: m, income: 0, expense: 0 });

  transactions.forEach(t => {
    if (!t.transaction_date) return;
    const date = new Date(t.transaction_date);
    const month = MONTHS[date.getMonth()];
    if (t.type === 'INCOME') {
      dataMap[month].income += t.amount;
    } else if (t.type === 'EXPENSE') {
      dataMap[month].expense += t.amount;
    }
  });

  return Object.values(dataMap);
};

const CustomTooltip = ({ active, payload, label }) => {
  const { formatCurrency } = useCurrency();
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#121212] border border-[#262626] rounded-xl px-4 py-3 shadow-xl">
        <p className="text-gray-400 text-xs mb-1">{label}</p>
        <p className="text-white font-semibold text-lg text-green-400">
          Income: {formatCurrency(payload[0]?.value || 0)}
        </p>
        <p className="text-white font-semibold text-lg text-red-400">
          Expense: {formatCurrency(payload[1]?.value || 0)}
        </p>
      </div>
    );
  }
  return null;
};

export default function FinancialChart({ transactions = [] }) {
  const chartData = processChartData(transactions);
  const { formatCurrency } = useCurrency();

  return (
    <div className="w-full h-full min-h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chartData}
          margin={{ top: 10, right: 10, bottom: 0, left: 20 }}
        >
          <defs>
            <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
            </linearGradient>
          </defs>
          
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke="#374151" 
            vertical={false} 
            opacity={0.2} 
          />
          
          <XAxis 
            dataKey="name" 
            stroke="#6B7280" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#6B7280', fontSize: 12 }} 
            dy={10} 
          />
          
          <YAxis 
            stroke="#6B7280" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#6B7280', fontSize: 12 }} 
            dx={-10} 
            width={80}
            tickFormatter={(value) => formatCurrency(value)} 
          />
          
          <Tooltip 
            content={<CustomTooltip />} 
            cursor={{ stroke: '#3b82f6', strokeWidth: 1, strokeDasharray: '4 4' }} 
          />
          
          <Area 
            type="monotone" 
            dataKey="income" 
            stroke="#10b981" 
            strokeWidth={3} 
            fillOpacity={1} 
            fill="url(#colorIncome)" 
            activeDot={{ r: 6, fill: '#10b981', stroke: '#064e3b', strokeWidth: 2 }} 
            isAnimationActive={true}
            animationDuration={1500}
            animationEasing="ease-out"
          />
          <Area 
            type="monotone" 
            dataKey="expense" 
            stroke="#ef4444" 
            strokeWidth={3} 
            fillOpacity={1} 
            fill="url(#colorExpense)" 
            activeDot={{ r: 6, fill: '#ef4444', stroke: '#7f1d1d', strokeWidth: 2 }} 
            isAnimationActive={true}
            animationDuration={1500}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
