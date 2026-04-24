import React, { useState, useEffect } from "react";
import { FiShield, FiCheck, FiX, FiInfo, FiAlertTriangle, FiOctagon } from "react-icons/fi";

export default function LegalFlagsPanel({ willId }) {
  const [flags, setFlags] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("open");

  const fetchData = async () => {
    try {
      const res = await fetch(`/api/v1/flags/${willId}`);
      const resData = await res.json();
      if (resData.success) setFlags(resData.data);
      
      const sumRes = await fetch(`/api/v1/flags/${willId}/summary`);
      const sumData = await sumRes.json();
      if (sumData.success) setSummary(sumData.data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, [willId]);

  const triggerScan = async () => {
    setLoading(true);
    try {
      await fetch(`/api/v1/flags/scan/${willId}`, {
        method: "POST",
      });
      await fetchData();
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleResolve = async (flagId, status) => {
    try {
      const note = prompt(`Enter note for marking this as ${status}:`);
      if (note === null) return;
      
      const res = await fetch(`/api/v1/flags/${flagId}/resolve`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status, verifierNote: note })
      });
      if (res.ok) await fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const filteredFlags = flags.filter(f => {
    if (filter === "all") return true;
    if (filter === "open") return f.status === "open" || f.status === "needs_human_approval";
    if (filter === "resolved") return f.status === "resolved" || f.status === "dismissed";
    return true;
  });

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl mt-6 overflow-hidden">
      <div className="bg-slate-800 px-5 py-4 flex justify-between items-center border-b border-slate-700">
        <h3 className="font-semibold flex items-center text-slate-200">
          <FiShield size={20} className="mr-2 text-rose-500" />
          Legal Compliance Flags
        </h3>
        <button onClick={triggerScan} disabled={loading} className="text-sm bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded disabled:opacity-50 text-white">
          {loading ? "Scanning..." : "Run New Scan"}
        </button>
      </div>

      {summary && (
        <div className="bg-slate-950/50 p-4 border-b border-slate-800 flex gap-4 text-sm font-medium">
          <span className="text-rose-400">Critical: {summary.critical}</span>
          <span className="text-amber-400">Warning: {summary.warning}</span>
          <span className="text-blue-400">Info: {summary.info}</span>
          <span className="ml-auto text-emerald-400">Resolved: {summary.resolved}</span>
        </div>
      )}
      
      <div className="p-4 bg-slate-800/30 border-b border-slate-800">
         <select value={filter} onChange={e => setFilter(e.target.value)} className="bg-slate-800 border border-slate-700 text-sm rounded p-1.5 focus:outline-none">
           <option value="open">Show Open Flags</option>
           <option value="all">Show All Flags</option>
           <option value="resolved">Show Resolved</option>
         </select>
      </div>

      <div className="p-4 space-y-3">
        {filteredFlags.length === 0 ? (
          <p className="text-slate-500 text-sm italic py-4">No flags found for this filter.</p>
        ) : (
          filteredFlags.map(f => (
            <div key={f._id} className="bg-slate-800 border border-slate-700 rounded-lg p-4 flex gap-4 items-start relative overflow-hidden">
              <div className="shrink-0 mt-1">
                {f.severity === "critical" && <FiOctagon size={20} className="text-rose-500" />}
                {f.severity === "warning" && <FiAlertTriangle size={20} className="text-amber-500" />}
                {f.severity === "info" && <FiInfo size={20} className="text-blue-500" />}
              </div>
              <div className="flex-1 w-full text-sm">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-semibold text-slate-200">{f.title}</h4>
                  <div className="flex gap-2">
                    {f.flagType === "ai_suggestion" && <span className="bg-indigo-900/40 text-indigo-400 text-[10px] px-2 py-0.5 rounded-full border border-indigo-500/30 border-dashed">AI Suggestion</span>}
                    {f.status === "resolved" && <span className="text-emerald-500 flex items-center text-xs"><FiCheck size={12} className="mr-1"/> Resolved</span>}
                    {f.status === "dismissed" && <span className="text-slate-500 flex items-center text-xs"><FiX size={12} className="mr-1"/> Dismissed</span>}
                  </div>
                </div>
                <p className="text-slate-400 mb-2">{f.description}</p>
                {f.affectedField && (
                  <p className="text-xs text-slate-500 bg-slate-900 px-2 py-1 rounded inline-block">
                    Match: <code className="text-indigo-300 font-mono">{f.affectedField}</code>
                  </p>
                )}
                
                {["open", "needs_human_approval"].includes(f.status) && (
                  <div className="mt-4 flex gap-2">
                    <button onClick={() => handleResolve(f._id, "resolved")} className="bg-emerald-900 hover:bg-emerald-800 text-emerald-100 px-3 py-1.5 rounded text-xs transition border border-emerald-700">Mark Resolved</button>
                    <button onClick={() => handleResolve(f._id, "dismissed")} className="bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded text-xs transition border border-slate-600">Dismiss</button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
