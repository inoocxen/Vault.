import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ error, errorInfo });
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-dark-bg text-text-primary p-6">
          <div className="bg-[#121212] border border-red-900/50 p-8 rounded-2xl max-w-lg w-full text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[#ff003c] shadow-[0_0_15px_#ff003c]"></div>
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-red-900/20 rounded-full text-[#ff003c] animate-pulse">
                <AlertTriangle size={48} />
              </div>
            </div>
            <h1 className="text-2xl font-semibold text-white mb-2 font-mono">SYSTEM CRASH DETECTED</h1>
            <p className="text-gray-400 mb-6 text-sm">
              A critical UI error occurred. Please restart the interface to continue.
            </p>
            
            <div className="bg-black border border-gray-800 rounded-lg p-4 text-left overflow-auto max-h-40 mb-6 font-mono text-xs text-red-400 opacity-80">
              {this.state.error && this.state.error.toString()}
            </div>

            <button
              onClick={() => window.location.reload()}
              className="bg-white text-black px-6 py-3 rounded-lg font-medium text-sm hover:bg-gray-200 transition-colors flex items-center justify-center gap-2 w-full"
            >
              <RefreshCw size={16} /> REBOOT SYSTEM
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
