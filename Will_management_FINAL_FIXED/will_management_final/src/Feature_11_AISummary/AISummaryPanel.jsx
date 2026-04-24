import React, { useState, useEffect } from "react";
import {
  FiStar, FiFileText, FiUsers, FiList, FiAlertTriangle,
  FiCopy, FiRefreshCw, FiCheck, FiDollarSign, FiInfo,
} from "react-icons/fi";

const ASSET_TYPE_LABELS = {
  real_estate: "Real Estate",
  bank_account: "Bank Account",
  agricultural_land: "Agricultural Land",
  investment: "Investment",
  vehicle: "Vehicle",
  jewelry: "Jewelry",
};

export default function AISummaryPanel({ willId }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [copied, setCopied] = useState(false);

  const fetchSummary = async () => {
    try {
      const res = await fetch(`/api/v1/ai/will-summary/${willId}`);
      const data = await res.json();
      if (data.success && data.data) setSummary(data.data);
    } catch (e) {
      console.error("Fetch summary error:", e);
    }
  };

  const generateSummary = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/ai/will-summary/${willId}`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.success) setSummary(data.data);
    } catch (e) {
      console.error("Generate summary error:", e);
    }
    setLoading(false);
  };

  const copySummary = () => {
    if (!summary?.summaryText) return;
    navigator.clipboard.writeText(summary.summaryText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  useEffect(() => {
    fetchSummary();
  }, [willId]);

  if (!summary && !loading) {
    return (
      <div className="bg-slate-900 border border-indigo-500/30 rounded-xl p-8 text-center space-y-4">
        <div className="w-14 h-14 bg-indigo-900/40 rounded-full flex items-center justify-center mx-auto">
          <FiStar className="text-indigo-400" size={26} />
        </div>
        <h3 className="text-lg font-semibold text-white">Generate AI Summary</h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Claude AI will analyze this will document and extract a structured summary of assets, beneficiaries, and legal clauses.
        </p>
        <button
          onClick={generateSummary}
          className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 rounded-lg font-medium transition"
        >
          Generate AI Summary
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-700 rounded-xl p-8 text-center space-y-4">
        <div className="w-14 h-14 bg-indigo-900/40 rounded-full flex items-center justify-center mx-auto animate-pulse">
          <FiStar className="text-indigo-400" size={26} />
        </div>
        <p className="text-slate-300 font-medium">Claude AI is analyzing the will document...</p>
        <div className="flex justify-center gap-1.5">
          {[0, 1, 2].map(i => (
            <span key={i} className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 150}ms` }} />
          ))}
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: <FiFileText size={15} /> },
    { id: "assets", label: `Assets (${summary.extractedAssets?.length || 0})`, icon: <FiDollarSign size={15} /> },
    { id: "beneficiaries", label: `Beneficiaries (${summary.extractedBeneficiaries?.length || 0})`, icon: <FiUsers size={15} /> },
    { id: "clauses", label: `Clauses (${summary.extractedClauses?.length || 0})`, icon: <FiList size={15} /> },
    { id: "flags", label: "Notes", icon: <FiAlertTriangle size={15} /> },
  ];

  const totalValue = summary.extractedAssets?.reduce((s, a) => s + (a.estimatedValue || 0), 0) || 0;
  const totalShare = summary.extractedBeneficiaries?.reduce((s, b) => s + (b.share || 0), 0) || 0;

  return (
    <div className="bg-slate-900 border border-indigo-500/40 rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-slate-800/80 px-5 py-3 flex justify-between items-center border-b border-indigo-500/30">
        <div className="flex items-center text-indigo-300 font-medium">
          <FiStar size={16} className="mr-2 text-indigo-400" />
          <span>AI Summary</span>
          {summary.isCached && (
            <span className="ml-3 text-[11px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">Cached</span>
          )}
          {summary.tokenUsed > 0 && (
            <span className="ml-2 text-[11px] text-slate-500">{summary.tokenUsed} tokens</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={copySummary} title="Copy Overview"
            className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-700 transition">
            {copied ? <FiCheck size={15} className="text-emerald-400" /> : <FiCopy size={15} />}
          </button>
          <button onClick={generateSummary} title="Regenerate"
            className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-700 transition">
            <FiRefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700 overflow-x-auto text-sm bg-slate-900">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-3 whitespace-nowrap transition font-medium
              ${activeTab === tab.id
                ? "text-indigo-400 border-b-2 border-indigo-500 bg-slate-800/40"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"}`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="p-5 bg-slate-950/10 min-h-[220px]">
        {/* Overview */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            <div className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-4">
              <p className="text-slate-200 leading-relaxed text-sm">{summary.summaryText}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-slate-800 rounded-lg p-3 border border-slate-700/50">
                <p className="text-xl font-bold text-indigo-400">{summary.extractedAssets?.length || 0}</p>
                <p className="text-xs text-slate-400 mt-0.5">Assets</p>
              </div>
              <div className="bg-slate-800 rounded-lg p-3 border border-slate-700/50">
                <p className="text-xl font-bold text-purple-400">{summary.extractedBeneficiaries?.length || 0}</p>
                <p className="text-xs text-slate-400 mt-0.5">Beneficiaries</p>
              </div>
              <div className="bg-slate-800 rounded-lg p-3 border border-slate-700/50">
                <p className="text-xl font-bold text-emerald-400">{summary.extractedClauses?.length || 0}</p>
                <p className="text-xs text-slate-400 mt-0.5">Clauses</p>
              </div>
            </div>
          </div>
        )}

        {/* Assets */}
        {activeTab === "assets" && (
          <div>
            <div className="mb-3 flex justify-between items-center text-xs text-slate-500">
              <span>Total estimated value</span>
              <span className="text-indigo-300 font-semibold">BDT {totalValue.toLocaleString()}</span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-700/50">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-slate-800 text-slate-400 uppercase text-xs">
                    <th className="py-2.5 px-4">#</th>
                    <th className="py-2.5 px-4">Asset</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Assigned To</th>
                    <th className="py-2.5 px-4 text-right">Value (BDT)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {summary.extractedAssets?.length ? summary.extractedAssets.map((a, i) => (
                    <tr key={i} className="hover:bg-slate-800/40 transition">
                      <td className="py-2.5 px-4 text-slate-500">{i + 1}</td>
                      <td className="py-2.5 px-4 text-slate-200 font-medium">{a.description}</td>
                      <td className="py-2.5 px-4">
                        <span className="bg-slate-800 border border-slate-600 text-slate-300 text-xs px-2 py-0.5 rounded-full">
                          {ASSET_TYPE_LABELS[a.assetType] || a.assetType?.replace("_", " ") || "—"}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-indigo-300">{a.assignedTo || "—"}</td>
                      <td className="py-2.5 px-4 text-right text-emerald-400 font-mono">
                        {a.estimatedValue ? a.estimatedValue.toLocaleString() : "—"}
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5} className="py-6 text-center text-slate-500 italic">No assets extracted</td></tr>
                  )}
                </tbody>
                {summary.extractedAssets?.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-800/60 border-t border-slate-700">
                      <td colSpan={4} className="py-2.5 px-4 text-right text-xs text-slate-400 font-medium">Total</td>
                      <td className="py-2.5 px-4 text-right font-bold text-indigo-300 font-mono">{totalValue.toLocaleString()}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {/* Beneficiaries */}
        {activeTab === "beneficiaries" && (
          <div className="space-y-3">
            {totalShare !== 100 && (
              <div className="flex items-center gap-2 bg-amber-900/30 border border-amber-700/50 rounded-lg p-3 text-xs text-amber-300">
                <FiAlertTriangle size={14} />
                <span>Total allocated share is {totalShare}% — must equal 100%</span>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {summary.extractedBeneficiaries?.length ? summary.extractedBeneficiaries.map((b, i) => (
                <div key={i} className="bg-slate-800 border border-slate-700/60 rounded-xl p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-indigo-900/50 border border-indigo-700/50 flex items-center justify-center text-indigo-300 font-bold text-sm flex-shrink-0">
                    {b.name?.[0]?.toUpperCase() || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-200 truncate">{b.name}</p>
                    <p className="text-xs text-slate-500">{b.relationship}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-2xl font-bold text-indigo-400 leading-none">{b.share}%</p>
                    <p className="text-xs text-slate-500 mt-0.5">share</p>
                  </div>
                </div>
              )) : (
                <p className="col-span-2 text-center py-6 text-slate-500 italic">No beneficiaries found</p>
              )}
            </div>
            {summary.extractedBeneficiaries?.length > 0 && (
              <div className="mt-2">
                <div className="flex h-3 rounded-full overflow-hidden border border-slate-700">
                  {summary.extractedBeneficiaries.map((b, i) => {
                    const colors = ["bg-indigo-500", "bg-purple-500", "bg-pink-500", "bg-amber-500", "bg-emerald-500"];
                    return (
                      <div key={i} style={{ width: `${b.share}%` }}
                        className={`${colors[i % colors.length]} transition-all`} title={`${b.name}: ${b.share}%`} />
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-3 mt-2">
                  {summary.extractedBeneficiaries.map((b, i) => {
                    const colors = ["text-indigo-400", "text-purple-400", "text-pink-400", "text-amber-400", "text-emerald-400"];
                    return (
                      <span key={i} className={`text-xs ${colors[i % colors.length]}`}>● {b.name} ({b.share}%)</span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Clauses */}
        {activeTab === "clauses" && (
          <div className="space-y-2">
            {summary.extractedClauses?.length ? summary.extractedClauses.map((clause, i) => (
              <div key={i} className="flex items-start gap-3 bg-slate-800/60 border border-slate-700/40 rounded-lg p-3.5">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-900/60 border border-indigo-700/50 text-indigo-400 text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                <p className="text-sm text-slate-300 leading-relaxed">{clause}</p>
              </div>
            )) : (
              <div className="flex flex-col items-center py-8 text-slate-500 gap-2">
                <FiList size={24} />
                <p className="text-sm italic">No special clauses extracted from this will.</p>
              </div>
            )}
          </div>
        )}

        {/* Notes / AI Disclaimer */}
        {activeTab === "flags" && (
          <div className="space-y-3">
            <div className="flex items-start gap-3 bg-amber-900/20 border border-amber-700/40 rounded-lg p-4">
              <FiAlertTriangle size={18} className="text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-amber-200">
                <p className="font-semibold mb-1">AI-Generated Summary Disclaimer</p>
                <p className="text-amber-300/80 text-xs leading-relaxed">
                  This summary was generated by Claude AI and may not perfectly reflect the full legal intent of the document.
                  A licensed legal verifier must review and confirm all extracted information before any legal action is taken.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-blue-900/20 border border-blue-700/40 rounded-lg p-4">
              <FiInfo size={18} className="text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-semibold text-blue-200 mb-1">Generation Details</p>
                <div className="text-slate-400 text-xs space-y-1">
                  <p>Generated: {summary.generatedAt ? new Date(summary.generatedAt).toLocaleString() : "—"}</p>
                  <p>Tokens used: {summary.tokenUsed || 0}</p>
                  <p>Source: {summary.tokenUsed > 0 ? "Claude AI (Anthropic)" : "Rule-based fallback"}</p>
                  <p>Cached: {summary.isCached ? "Yes" : "No"}</p>
                </div>
              </div>
            </div>
            <div className="bg-slate-800/60 border border-slate-700/40 rounded-lg p-4 text-xs text-slate-500">
              <p className="font-medium text-slate-400 mb-2">For Legal Compliance Review:</p>
              <ul className="space-y-1 list-disc list-inside">
                <li>Verify all beneficiary shares sum to exactly 100%</li>
                <li>Confirm executor has accepted the role in writing</li>
                <li>Cross-reference assets against official property records</li>
                <li>Ensure will is signed, dated, and witnessed per legal requirements</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
