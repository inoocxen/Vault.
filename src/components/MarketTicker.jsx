import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';

const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'ADAUSDT', 'XRPUSDT', 'DOGEUSDT', 'DOTUSDT'];

export default function MarketTicker() {
  const [tickerData, setTickerData] = useState([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchTicker = async () => {
      try {
        const symbolsParam = JSON.stringify(SYMBOLS);
        const response = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${symbolsParam}`);
        if (!response.ok) throw new Error('Network response was not ok');
        const data = await response.json();
        setTickerData(data);
        setError(false);
      } catch (err) {
        console.error('Failed to fetch market data:', err);
        setError(true);
      }
    };

    fetchTicker();
    const intervalId = setInterval(fetchTicker, 15000); // Update every 15 seconds

    return () => clearInterval(intervalId);
  }, []);

  if (error || tickerData.length === 0) {
    return (
      <div className="h-8 bg-[#050505] border-b border-gray-900 flex items-center px-4 overflow-hidden relative">
        <div className="text-gray-600 text-xs font-mono flex items-center gap-2">
          <Activity size={12} className="animate-pulse" />
          <span>INITIALIZING MARKET UPLINK...</span>
        </div>
      </div>
    );
  }

  // Duplicate data for seamless infinite scroll
  const displayData = [...tickerData, ...tickerData, ...tickerData];

  return (
    <div className="h-8 bg-[#050505] border-b border-[#121212] overflow-hidden flex items-center relative select-none">
      <div className="absolute left-0 w-16 h-full bg-gradient-to-r from-[#050505] to-transparent z-10 pointer-events-none"></div>
      <div className="absolute right-0 w-16 h-full bg-gradient-to-l from-[#050505] to-transparent z-10 pointer-events-none"></div>
      
      <div className="flex items-center gap-8 animate-[ticker_60s_linear_infinite] whitespace-nowrap">
        {displayData.map((coin, index) => {
          const price = parseFloat(coin.lastPrice);
          const change = parseFloat(coin.priceChangePercent);
          const isPositive = change >= 0;

          return (
            <div key={`${coin.symbol}-${index}`} className="flex items-center gap-2 font-mono text-xs">
              <span className="text-gray-400 font-semibold">{coin.symbol.replace('USDT', '')}</span>
              <span className="text-white">${price >= 10 ? price.toFixed(2) : price.toFixed(4)}</span>
              <span className={`flex items-center gap-0.5 ${isPositive ? 'text-[#00ff66]' : 'text-[#ff003c]'}`}>
                {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {Math.abs(change).toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes ticker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.33%); }
        }
      `}} />
    </div>
  );
}
