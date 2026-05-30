import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../api';

const TransactionContext = createContext();

export function TransactionProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchTransactions = async () => {
    setIsLoading(true);
    try {
      const data = await apiFetch('/transactions');
      setTransactions(data);
    } catch (err) {
      console.error('Error fetching transactions in context:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const addTransaction = async (payload) => {
    const newTx = await apiFetch('/transactions', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await fetchTransactions(); // Refresh completely to ensure relationships (like category names) are fetched
    return newTx;
  };

  const updateTransaction = async (id, payload) => {
    const updatedTx = await apiFetch(`/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    await fetchTransactions();
    return updatedTx;
  };

  const deleteTransaction = async (id) => {
    await apiFetch(`/transactions/${id}`, { method: 'DELETE' });
    await fetchTransactions();
  };

  return (
    <TransactionContext.Provider value={{
      transactions,
      isLoading,
      fetchTransactions,
      addTransaction,
      updateTransaction,
      deleteTransaction
    }}>
      {children}
    </TransactionContext.Provider>
  );
}

export const useTransaction = () => useContext(TransactionContext);
