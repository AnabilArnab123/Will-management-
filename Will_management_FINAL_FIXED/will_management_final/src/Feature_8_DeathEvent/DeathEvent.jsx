import React, { useState } from 'react';
import DeathEventSubmissionModal from './DeathEventSubmissionModal';

export default function DeathEvent() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-950 p-10 text-white flex flex-col items-center justify-center">
      <h1 className="text-3xl font-bold mb-4 border-b border-indigo-500/30 pb-2 text-indigo-400">
        Death Event Submission
      </h1>
      <p className="text-slate-400 mb-8 max-w-xl text-center">
        This page isolates the Death Event Verification module. As a Trusted Contact, you can securely upload a death certificate to trigger the legal review workflow.
      </p>
      
      <button 
        onClick={() => setIsOpen(true)}
        className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-lg font-medium transition"
      >
        Open Death Event Modal
      </button>

      {isOpen && (
        <DeathEventSubmissionModal 
          isOpen={isOpen} 
          onClose={() => setIsOpen(false)} 
          willId="66292bd3a0c4f60000000000" /* Dummy Will ID */
        />
      )}
    </div>
  );
}
