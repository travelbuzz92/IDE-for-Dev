
import React, { useState } from 'react';
import { deployToGithub, GithubFile } from '../services/githubService';

interface DeployModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectFiles: GithubFile[];
}

const DeployModal: React.FC<DeployModalProps> = ({ isOpen, onClose, projectFiles }) => {
  const [token, setToken] = useState('');
  const [repoName, setRepoName] = useState('gemini-builder-app');
  const [status, setStatus] = useState<string>('');
  const [isDeploying, setIsDeploying] = useState(false);
  const [resultUrl, setResultUrl] = useState<{url: string, pagesUrl: string} | null>(null);

  if (!isOpen) return null;

  const handleDeploy = async () => {
    if (!token || !repoName) return;
    setIsDeploying(true);
    setStatus('Initializing...');
    setResultUrl(null);

    try {
      const res = await deployToGithub(token, repoName, projectFiles, (msg) => setStatus(msg));
      setResultUrl(res);
    } catch (err: any) {
      setStatus(`Error: ${err.message}`);
    } finally {
      setIsDeploying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#1a1a1a] border border-[#333333] w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-black text-white tracking-tight">Deploy to GitHub</h2>
              <p className="text-gray-500 text-sm mt-1">Export this entire IDE to your own GitHub repository.</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-[#262626] rounded-xl text-gray-500">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {!resultUrl ? (
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2">GitHub Personal Access Token</label>
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxx"
                  className="w-full bg-[#0d0d0d] border border-[#262626] rounded-2xl px-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all"
                />
                <a href="https://github.com/settings/tokens" target="_blank" className="text-[10px] text-indigo-400 mt-2 inline-block hover:underline">Get your token here →</a>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-gray-500 mb-2">Repository Name</label>
                <input
                  type="text"
                  value={repoName}
                  onChange={(e) => setRepoName(e.target.value)}
                  placeholder="my-cool-app"
                  className="w-full bg-[#0d0d0d] border border-[#262626] rounded-2xl px-4 py-3 text-white text-sm focus:border-indigo-500 outline-none transition-all"
                />
              </div>

              {status && (
                <div className="p-4 bg-[#0d0d0d] rounded-2xl border border-[#262626]">
                  <p className="text-xs font-mono text-indigo-400">{status}</p>
                </div>
              )}

              <button
                disabled={isDeploying || !token || !repoName}
                onClick={handleDeploy}
                className="w-full py-4 bg-white text-black font-bold rounded-2xl hover:bg-gray-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4"
              >
                {isDeploying ? 'Deploying...' : 'Start Deployment'}
              </button>
            </div>
          ) : (
            <div className="text-center py-4 space-y-6">
              <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto border border-green-500/20">
                <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-bold text-xl">App Deployed!</h3>
                <p className="text-gray-500 text-sm mt-2">Your repository has been created successfully.</p>
              </div>
              <div className="space-y-3">
                <a href={resultUrl.url} target="_blank" className="block w-full py-3 bg-[#262626] text-white text-sm font-bold rounded-2xl hover:bg-[#333333] transition-all">View Repository</a>
                <a href={resultUrl.pagesUrl} target="_blank" className="block w-full py-3 bg-indigo-600 text-white text-sm font-bold rounded-2xl hover:bg-indigo-700 transition-all">Open GitHub Pages</a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeployModal;
