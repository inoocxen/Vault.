import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { CurrencyProvider } from './contexts/CurrencyContext';
import { CategoryProvider } from './contexts/CategoryContext';
import { TransactionProvider } from './contexts/TransactionContext';

import ErrorBoundary from './components/ErrorBoundary';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <CurrencyProvider>
        <CategoryProvider>
          <TransactionProvider>
            <App />
          </TransactionProvider>
        </CategoryProvider>
      </CurrencyProvider>
    </ErrorBoundary>
  </StrictMode>,
)
