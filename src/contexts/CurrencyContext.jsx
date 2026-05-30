import React, { createContext, useContext, useState } from 'react';

const CurrencyContext = createContext();

const EXCHANGE_RATES = {
  THB: 1,      // Base currency
  USD: 1 / 35, // 1 USD = 35 THB
  EUR: 1 / 38  // 1 EUR = 38 THB
};

const SYMBOLS = {
  THB: '฿',
  USD: '$',
  EUR: '€'
};

export function CurrencyProvider({ children }) {
  // Default to THB
  const [currentCurrency, setCurrentCurrency] = useState('THB');

  const formatCurrency = (amountInTHB) => {
    const rate = EXCHANGE_RATES[currentCurrency] || 1;
    const converted = amountInTHB * rate;
    const symbol = SYMBOLS[currentCurrency] || '';
    
    return `${symbol}${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <CurrencyContext.Provider value={{ currentCurrency, setCurrentCurrency, formatCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
