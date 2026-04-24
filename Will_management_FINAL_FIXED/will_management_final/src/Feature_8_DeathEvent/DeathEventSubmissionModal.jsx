import React, { useState, useEffect } from "react";
import { FiX, FiUploadCloud, FiAlertCircle } from "react-icons/fi";

export default function DeathEventSubmissionModal({ isOpen, onClose, willId }) {
  const [step, setStep] = useState(1);
  const [deathDate, setDeathDate] = useState("");
  const [notes, setNotes] = useState("");
  const [deathCertificate, setDeathCertificate] = useState(null);
  const [evidenceFiles, setEvidenceFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const handleClose = () => {
    setStep(1);
    setDeathDate("");
    setNotes("");
    setDeathCertificate(null);
    setEvidenceFiles([]);
    setMessage("");
    setIsSubmitting(false);
    onClose();
  };

  if (!isOpen) return null;

  const handleCertificateUpload = (e) => {
    if (e.target.files && e.target.files[0]) {
      setDeathCertificate(e.target.files[0]);
    }
  };

  const handleEvidenceUpload = (e) => {
    if (e.target.files) {
      const files = Array.from(e.target.files).slice(0, 3);
      setEvidenceFiles(files);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setMessage("");
    
    const formData = new FormData();
    formData.append("willId", willId);
    formData.append("deathDate", deathDate);
    formData.append("verifierNote", notes);
    if (deathCertificate) {
      formData.append("deathCertificate", deathCertificate);
    }
    evidenceFiles.forEach((file) => {
      formData.append("evidenceFiles", file);
    });

    try {
      const response = await fetch("/api/v1/death-events/submit", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (data.success) {
        setMessage("Death event reported successfully.");
        setTimeout(() => {
          handleClose();
        }, 2000);
      } else {
        setMessage("Error: " + data.message);
      }
    } catch (error) {
      setMessage("Upload failed: " + error.message);
    }
    setIsSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 text-white text-left shadow-xl relative">
        <button onClick={handleClose} className="absolute right-4 top-4 text-slate-400 hover:text-white">
          <FiX size={20} />
        </button>

        <h2 className="text-xl font-bold mb-2">Report Death Event</h2>
        <p className="text-sm text-slate-400 mb-6">Step {step} of 3</p>

        {message && (
          <div className="mb-4 p-3 rounded bg-indigo-900 border border-indigo-500 text-sm">
            {message}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Date of Death</label>
              <input
                type="date"
                value={deathDate}
                onChange={(e) => setDeathDate(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded p-2 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Additional Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded p-2 focus:border-indigo-500 min-h-[100px]"
                placeholder="Any relevant context..."
              />
            </div>
            <button
              onClick={() => setStep(2)}
              disabled={!deathDate}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 rounded font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 flex items-center">
                Death Certificate (Required) <span className="text-red-400 ml-1">*</span>
              </label>
              <div className="border-2 border-dashed border-slate-700 p-4 rounded flex flex-col items-center justify-center text-center cursor-pointer hover:border-indigo-500">
                <FiUploadCloud className="text-slate-400 mb-2" size={32} />
                <p className="text-xs text-slate-400 mb-2">PDF/JPG/PNG (Max 5MB)</p>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleCertificateUpload} className="text-sm" />
                {deathCertificate && <p className="text-indigo-400 text-xs mt-2">{deathCertificate.name}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Evidence Files (Optional, Max 3)</label>
              <input type="file" multiple max="3" onChange={handleEvidenceUpload} className="w-full rounded bg-slate-800 p-2 text-sm border border-slate-700" />
              <div className="mt-2 space-y-1">
                {evidenceFiles.map((f, i) => (
                  <p key={i} className="text-xs text-slate-300">• {f.name}</p>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setStep(1)} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 rounded font-medium text-slate-300">Back</button>
              <button disabled={!deathCertificate} onClick={() => setStep(3)} className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 rounded font-medium disabled:opacity-50">Review</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="p-4 bg-yellow-900 border-l-4 border-yellow-500 rounded text-sm text-yellow-100 flex items-start">
              <FiAlertCircle className="mr-3 flex-shrink-0 mt-0.5" size={18} />
              <p>This action is irreversible. The legal verifier will review the documents and if confirmed, the will's cooling-off period will begin.</p>
            </div>
            
            <div className="bg-slate-800 p-4 rounded border border-slate-700 text-sm space-y-2 text-slate-300">
              <p><span className="font-semibold text-white">Date of Death:</span> {deathDate}</p>
              <p><span className="font-semibold text-white">Certificate:</span> {deathCertificate?.name}</p>
              <p><span className="font-semibold text-white">Evidence count:</span> {evidenceFiles.length}</p>
            </div>

            <div className="flex gap-2">
              <button onClick={() => setStep(2)} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 rounded font-medium text-slate-300">Back</button>
              <button 
                onClick={handleSubmit} 
                disabled={isSubmitting} 
                className="flex-1 py-2 bg-red-600 hover:bg-red-500 rounded font-bold disabled:opacity-50 flex items-center justify-center space-x-2"
              >
                {isSubmitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : null}
                <span>Submit Report</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
