import React from 'react';
import LegalFlagsPanel from './LegalFlagsPanel';

export default function LegalFlags() {
  return (
    <div className="min-h-screen bg-slate-950 p-10 text-white flex flex-col items-center">
      <h1 className="text-3xl font-bold mb-4 border-b border-rose-500/30 pb-2 text-rose-400">
        Legal Flags Identification
      </h1>
      <p className="text-slate-400 mb-8 max-w-xl text-center">
        This page shows the Bangladesh Law Conflict Flags feature. It allows verifiers to review, accept, or dismiss auto-generated flags indicating compliance issues.
      </p>
      
      <div className="w-full max-w-4xl mt-10">
        <LegalFlagsPanel willId="66292bd3a0c4f60000000000" /* Dummy Will ID */ />
      </div>
    </div>
  );
}
