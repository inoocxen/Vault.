import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { CurrencyProvider } from './contexts/CurrencyContext';
import { CategoryProvider } from './contexts/CategoryContext';
import { TransactionProvider } from './contexts/TransactionContext';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CurrencyProvider>
      <CategoryProvider>
        <TransactionProvider>
          <App />
        </TransactionProvider>
      </CategoryProvider>
    </CurrencyProvider>
  </StrictMode>,
)
