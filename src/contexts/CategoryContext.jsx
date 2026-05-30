import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch } from '../api';

const CategoryContext = createContext();

export function CategoryProvider({ children }) {
  const [incomeCategories, setIncomeCategories] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [transferCategories, setTransferCategories] = useState([]);

  const fetchCategories = async () => {
    try {
      const data = await apiFetch('/categories');
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        setIncomeCategories(data.INCOME || []);
        setExpenseCategories(data.EXPENSE || []);
        setTransferCategories(data.TRANSFER || []);
      } else if (Array.isArray(data)) {
        setIncomeCategories(data.filter(c => c.type === 'INCOME'));
        setExpenseCategories(data.filter(c => c.type === 'EXPENSE'));
        setTransferCategories(data.filter(c => c.type === 'TRANSFER'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const addCategory = async (name, type) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    if (type === 'INCOME') {
      setIncomeCategories(prev => {
        if (prev.some(cat => cat.name === trimmedName)) return prev;
        return [...prev, { id: Date.now().toString(), name: trimmedName, type }];
      });
    } else if (type === 'TRANSFER') {
      setTransferCategories(prev => {
        if (prev.some(cat => cat.name === trimmedName)) return prev;
        return [...prev, { id: Date.now().toString(), name: trimmedName, type }];
      });
    } else {
      setExpenseCategories(prev => {
        if (prev.some(cat => cat.name === trimmedName)) return prev;
        return [...prev, { id: Date.now().toString(), name: trimmedName, type }];
      });
    }

    try {
      await apiFetch('/categories', { method: 'POST', body: JSON.stringify({ name: trimmedName, type }) });
      fetchCategories();
    } catch (e) {
      console.error(e);
      fetchCategories(); // Revert optimistic if failed
    }
  };

  const deleteCategory = async (id) => {
    await apiFetch(`/categories/${id}`, { method: 'DELETE' });
    fetchCategories();
  };
  
  const editCategory = async (id, name) => {
    await apiFetch(`/categories/${id}`, { method: 'PUT', body: JSON.stringify({ name }) });
    fetchCategories();
  };

  return (
    <CategoryContext.Provider value={{ 
      incomeCategories, 
      expenseCategories, 
      transferCategories,
      addCategory, 
      deleteCategory, 
      editCategory, 
      refreshCategories: fetchCategories 
    }}>
      {children}
    </CategoryContext.Provider>
  );
}

export const useCategory = () => useContext(CategoryContext);
