import React, { useState } from 'react';
import AISummaryPanel from './AISummaryPanel';
import Chatbot from './Chatbot';
import { FiMessageSquare, FiFileText } from 'react-icons/fi';

const WILL_ID = '66292bd3a0c4f60000000000';

export default function AISummary() {
  const [activeView, setActiveView] = useState('split');

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="max-w-7xl mx-auto">
        {/* Page Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-indigo-400 mb-2">
            Feature 11 — AI Will Summary &amp; Assistant
          </h1>
          <p className="text-slate-400 max-w-2xl mx-auto text-sm">
            Claude AI analyzes will documents and extracts structured summaries. The AI chatbot answers legal questions about the will in real time.
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex justify-center gap-2 mb-6">
          {[
            { id: 'split', label: 'Side by Side' },
            { id: 'summary', label: 'AI Summary Only', icon: <FiFileText size={14} /> },
            { id: 'chat', label: 'Chatbot Only', icon: <FiMessageSquare size={14} /> },
          ].map(v => (
            <button
              key={v.id}
              onClick={() => setActiveView(v.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition
                ${activeView === v.id
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white border border-slate-700'}`}
            >
              {v.icon} {v.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {activeView === 'split' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <FiFileText size={16} className="text-indigo-400" />
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">AI Document Summary</h2>
              </div>
              <AISummaryPanel willId={WILL_ID} />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-3">
                <FiMessageSquare size={16} className="text-indigo-400" />
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wide">Claude Legal Assistant</h2>
              </div>
              <Chatbot />
            </div>
          </div>
        )}

        {activeView === 'summary' && (
          <div className="max-w-4xl mx-auto">
            <AISummaryPanel willId={WILL_ID} />
          </div>
        )}

        {activeView === 'chat' && (
          <div className="max-w-2xl mx-auto">
            <Chatbot />
          </div>
        )}
      </div>
    </div>
  );
}
