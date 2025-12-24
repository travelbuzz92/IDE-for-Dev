
import React, { useEffect, useRef } from 'react';

interface PreviewCanvasProps {
  code: string;
  isOpen: boolean;
  onClose: () => void;
}

const PreviewCanvas: React.FC<PreviewCanvasProps> = ({ code, isOpen, onClose }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (iframeRef.current && code) {
      // Use srcdoc for cleaner and safer loading of partial code
      const finalCode = code.toLowerCase().includes('<html') 
        ? code 
        : `<!DOCTYPE html><html><head><meta charset="UTF-8"><script src="https://cdn.tailwindcss.com"></script><style>body { margin: 0; padding: 0; }</style></head><body>${code}</body></html>`;
      
      iframeRef.current.srcdoc = finalCode;
    }
  }, [code]);

  if (!isOpen) return null;

  return (
    <div className="flex-1 bg-white border-l border-[#262626] flex flex-col h-full shadow-2xl z-10 animate-in slide-in-from-right duration-300">
      <div className="h-12 bg-[#f3f3f3] border-b flex items-center justify-between px-4 text-gray-800">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 mr-4">
            <div className="w-3 h-3 rounded-full bg-[#ff5f57]"></div>
            <div className="w-3 h-3 rounded-full bg-[#ffbd2e]"></div>
            <div className="w-3 h-3 rounded-full bg-[#28c840]"></div>
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-2">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            Canvas Preview
          </span>
        </div>
        <div className="flex items-center gap-2">
           <button 
             onClick={() => {
               if(iframeRef.current) iframeRef.current.srcdoc = iframeRef.current.srcdoc;
             }}
             className="p-1.5 hover:bg-gray-200 rounded-lg text-gray-600 transition-colors"
             title="Reload"
           >
             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
             </svg>
           </button>
           <button onClick={onClose} className="p-1.5 hover:bg-gray-200 rounded-lg text-gray-600 transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
      <div className="flex-1 bg-white overflow-hidden relative">
        <iframe
          ref={iframeRef}
          title="Website Preview"
          className="w-full h-full border-none"
          sandbox="allow-scripts allow-forms allow-popups"
        />
      </div>
    </div>
  );
};

export default PreviewCanvas;
