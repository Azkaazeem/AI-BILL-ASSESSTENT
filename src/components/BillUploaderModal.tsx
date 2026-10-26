import React, { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  Camera,
  FileImage,
  Zap,
  Flame,
  Droplets,
  Wifi,
  AlertCircle,
  Loader2,
  FileText,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { analyzeBillApi } from '../services/api';
import { showToast } from '../utils/alerts';

interface BillUploaderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BillUploaderModal: React.FC<BillUploaderModalProps> = ({ isOpen, onClose }) => {
  const { language, writingStyle, saveNewBill, selectBill } = useApp();

  const [dragActive, setDragActive] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please upload a valid image file (JPEG, PNG, WebP).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setErrorMessage('File size exceeds 15MB limit.');
      return;
    }

    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      runAnalysis(result, file.type, file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const runAnalysis = async (imageDataUrl: string, mimeType: string, fileName?: string) => {
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      setAnalysisStep('1/3 Reading bill image with multimodal OCR...');
      await new Promise((r) => setTimeout(r, 400));

      setAnalysisStep('2/3 Extracting charges and anti-hallucination verification...');
      const extractedData = await analyzeBillApi(imageDataUrl, mimeType, language, writingStyle);

      setAnalysisStep('3/3 Structuring verified bill statement...');
      await new Promise((r) => setTimeout(r, 300));

      const billName = fileName ? fileName.replace(/\.[^/.]+$/, '') : `${extractedData.companyName} Bill`;
      const savedBill = saveNewBill(extractedData, imageDataUrl, billName);
      selectBill(savedBill);

      showToast('Bill successfully analyzed and ready', 'success');
      onClose();
    } catch (err: any) {
      console.error('Analysis failed:', err);
      setErrorMessage(err.message || 'Failed to analyze bill document. Please ensure the image is clear.');
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2.5 sm:p-4 overflow-y-auto">
      <div className="relative my-auto flex flex-col w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-[4px] bg-white dark:bg-[#121214] border border-zinc-200 dark:border-zinc-800 shadow-2xl p-4 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[3px] bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
              <UploadCloud className="h-3.5 w-3.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                Add Utility Bill Document
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Electricity, Gas, Water, Internet, or other utility bills
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-[3px] text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hidden inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="hidden"
        />

        {/* Dropzone Area */}
        {isAnalyzing ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-2.5 rounded-[4px] border border-zinc-300 dark:border-zinc-700 bg-[#f4f4f5] dark:bg-[#18181b]">
            <Loader2 className="h-7 w-7 animate-spin text-zinc-800 dark:text-zinc-200" />
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 text-center px-4">
              {analysisStep || 'Analyzing bill...'}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Verifying document text and checking accuracy</p>
          </div>
        ) : (
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center p-4 sm:p-5 rounded-[4px] border border-dashed transition text-center ${
              dragActive
                ? 'border-zinc-900 bg-zinc-100 dark:border-zinc-100 dark:bg-zinc-800'
                : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-500'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-[3px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 mb-2 border border-zinc-200 dark:border-zinc-700">
              <FileImage className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-white">
              Drop your bill image here, or browse files
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">Supports PNG, JPG, WebP up to 15MB</p>

            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-[3px] bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 px-3.5 py-1.5 text-xs font-medium cursor-pointer"
              >
                Choose File
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-[3px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181b] px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Camera</span>
              </button>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="flex items-center gap-2 rounded-[3px] bg-zinc-100 dark:bg-zinc-800 p-2.5 text-xs text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
};
