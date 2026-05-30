import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ConfirmModal({ isOpen, title, message, confirmText = "Proceed", cancelText = "Cancel", onConfirm, onCancel, isDestructive = false }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm"
        >
          <motion.div 
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: "spring", bounce: 0.3, duration: 0.4 }}
            className="bg-[#121212] border border-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl m-4"
          >
            <h3 className="text-xl font-medium text-white mb-2">{title}</h3>
            <p className="text-sm text-gray-400 mb-6 leading-relaxed whitespace-pre-wrap">
              {message}
            </p>
            <div className="flex gap-3">
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onCancel}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-white transition-colors"
              >
                {cancelText}
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onConfirm}
                className={`flex-1 text-white py-2.5 rounded-xl text-sm font-medium transition-colors shadow-lg ${
                  isDestructive 
                    ? "bg-red-500 hover:bg-red-600 shadow-red-500/20" 
                    : "bg-white text-black hover:bg-gray-200 shadow-white/10"
                }`}
              >
                {confirmText}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
