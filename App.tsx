
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Message, Chat, MODELS, DEFAULT_MODEL } from './types';
import Sidebar from './components/Sidebar';
import PreviewCanvas from './components/PreviewCanvas';
import DeployModal from './components/DeployModal';
import { sendMessageStream, generateChatTitle } from './services/geminiService';

const App: React.FC = () => {
  const [chats, setChats] = useState<Chat[]>(() => {
    const saved = localStorage.getItem('gemini_ide_chats');
    return saved ? JSON.parse(saved) : [];
  });
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_MODEL);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewCode, setPreviewCode] = useState('');
  const [attachments, setAttachments] = useState<{ data: string; mimeType: string }[]>([]);
  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeChat = chats.find(c => c.id === activeChatId);

  useEffect(() => {
    localStorage.setItem('gemini_ide_chats', JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages]);

  const handleNewChat = useCallback(() => {
    const newId = uuidv4();
    const newChat: Chat = {
      id: newId,
      title: 'New Chat',
      messages: [],
      modelId: selectedModel,
      lastUpdated: Date.now(),
    };
    setChats(prev => [newChat, ...prev]);
    setActiveChatId(newId);
    setPreviewCode('');
    setIsPreviewOpen(false);
  }, [selectedModel]);

  const handleDeleteChat = useCallback((id: string) => {
    setChats(prev => prev.filter(c => c.id !== id));
    if (activeChatId === id) setActiveChatId(null);
  }, [activeChatId]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    (Array.from(files) as File[]).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result?.toString().split(',')[1];
        if (base64) {
          setAttachments(prev => [...prev, { data: base64, mimeType: file.type }]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
  };

  const extractCode = (text: string) => {
    const regex = /```html\s*([\s\S]*?)(\s*```|$)/i;
    const match = text.match(regex);
    if (match && match[1]) {
      return match[1].trim();
    }
    if (text.toLowerCase().includes('<html') || text.toLowerCase().includes('<!doctype')) {
      const startIdx = Math.max(text.toLowerCase().indexOf('<html'), text.toLowerCase().indexOf('<!doctype'));
      const endIdx = text.toLowerCase().lastIndexOf('</html>');
      if (endIdx > startIdx) {
        return text.substring(startIdx, endIdx + 7);
      } else if (startIdx !== -1) {
        return text.substring(startIdx);
      }
    }
    return null;
  };

  const handleSend = async () => {
    if ((!input.trim() && attachments.length === 0) || isStreaming) return;

    let chatId = activeChatId;
    if (!chatId) {
      const newId = uuidv4();
      const newChat: Chat = {
        id: newId,
        title: 'New Chat',
        messages: [],
        modelId: selectedModel,
        lastUpdated: Date.now(),
      };
      setChats(prev => [newChat, ...prev]);
      chatId = newId;
      setActiveChatId(newId);
    }

    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: input,
      timestamp: Date.now(),
      attachments: attachments.map(a => a.data)
    };

    setChats(prev => prev.map(c => 
      c.id === chatId ? { ...c, messages: [...c.messages, userMessage], lastUpdated: Date.now() } : c
    ));

    const currentInput = input;
    const currentAttachments = [...attachments];
    setInput('');
    setAttachments([]);
    setIsStreaming(true);
    abortControllerRef.current = new AbortController();

    const assistantId = uuidv4();
    const initialAssistantMessage: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: Date.now()
    };

    setChats(prev => prev.map(c => 
      c.id === chatId ? { ...c, messages: [...c.messages, initialAssistantMessage] } : c
    ));

    let accumulatedResponse = '';

    try {
      const currentChat = chats.find(c => c.id === chatId);
      const history = (currentChat?.messages || []).map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content
      }));

      const stream = sendMessageStream(
        currentInput,
        selectedModel,
        history,
        currentAttachments,
        abortControllerRef.current.signal
      );

      for await (const chunk of stream) {
        accumulatedResponse += chunk;
        setChats(prev => prev.map(c => 
          c.id === chatId 
            ? { 
                ...c, 
                messages: c.messages.map(m => m.id === assistantId ? { ...m, content: accumulatedResponse } : m) 
              } 
            : c
        ));

        const code = extractCode(accumulatedResponse);
        if (code && code.length > 20) {
          setPreviewCode(code);
          if (!isPreviewOpen) setIsPreviewOpen(true);
        }
      }

      if (currentChat && currentChat.messages.length === 0) {
        const newTitle = await generateChatTitle(currentInput, selectedModel);
        setChats(prev => prev.map(c => c.id === chatId ? { ...c, title: newTitle } : c));
      }

    } catch (err: any) {
      console.error(err);
      setChats(prev => prev.map(c => 
        c.id === chatId 
          ? { 
              ...c, 
              messages: c.messages.map(m => 
                m.id === assistantId 
                  ? { ...m, content: `Error: ${err.message || 'Check connection to OpenRouter.'}` } 
                  : m
              ) 
            } 
          : c
      ));
    } finally {
      setIsStreaming(false);
    }
  };

  // Bundle the current files for deployment
  const getProjectFiles = () => {
    return [
      { path: 'index.html', content: document.documentElement.outerHTML },
      { path: 'types.ts', content: `export interface Message { id: string; role: 'user' | 'assistant'; content: string; timestamp: number; attachments?: string[]; }\nexport interface Chat { id: string; title: string; messages: Message[]; modelId: string; lastUpdated: number; }\nexport const MODELS = ${JSON.stringify(MODELS)};\nexport const DEFAULT_MODEL = MODELS[0].id;` },
      // Note: In a real environment, we'd fetch actual source strings. 
      // Here we provide a simplified manifest of the logic.
    ];
  };

  return (
    <div className="flex h-screen bg-[#212121] text-[#ececec] overflow-hidden">
      <Sidebar 
        chats={chats} 
        activeChatId={activeChatId} 
        onSelectChat={setActiveChatId} 
        onNewChat={handleNewChat} 
        onDeleteChat={handleDeleteChat}
        onDeploy={() => setIsDeployModalOpen(true)}
      />

      <main className="flex-1 flex flex-col relative overflow-hidden">
        <header className="h-14 flex items-center justify-between px-4 border-b border-[#262626] bg-[#212121] z-20">
          <div className="flex items-center gap-4">
            <span className="font-bold text-sm flex items-center gap-2">
              <span className="text-white">BUILDER</span>
              <span className="bg-indigo-500 text-white text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-tighter">Pro</span>
            </span>
          </div>
          
          <div className="flex items-center bg-[#1a1a1a] rounded-xl p-1 gap-1 border border-[#333333]">
            {MODELS.map(m => (
              <button
                key={m.id}
                onClick={() => setSelectedModel(m.id)}
                className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                  selectedModel === m.id 
                    ? 'bg-[#333333] text-white shadow-lg border border-[#444]' 
                    : 'text-gray-500 hover:text-gray-300 hover:bg-[#262626]'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>

          <div className="w-24 flex justify-end">
            <button
              onClick={() => setIsPreviewOpen(!isPreviewOpen)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${
                isPreviewOpen ? 'bg-indigo-600 text-white' : 'bg-[#1a1a1a] text-gray-400 border border-[#333333]'
              }`}
            >
              {isPreviewOpen ? 'Hide Preview' : 'Show Canvas'}
            </button>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          <div className={`flex-1 flex flex-col overflow-hidden relative transition-all duration-500 ease-in-out`}>
            <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8">
              {!activeChatId || (activeChat && activeChat.messages.length === 0) ? (
                <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto py-20">
                  <div className="w-16 h-16 bg-white/5 rounded-3xl flex items-center justify-center mb-8 border border-white/10 shadow-2xl">
                    <svg className="w-8 h-8 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <h2 className="text-4xl font-black mb-4 tracking-tighter text-white">What should we build?</h2>
                  <p className="text-gray-500 text-lg mb-10 max-w-sm">Build, iterate, and preview websites in real-time with the world's best free AI models.</p>
                  <div className="grid grid-cols-2 gap-3 w-full max-w-lg">
                    <button 
                      onClick={() => setInput("Create a high-end luxury watch landing page with deep dark tones and elegant gold accents.")}
                      className="text-left p-4 bg-[#1a1a1a] hover:bg-[#262626] border border-[#333333] rounded-2xl transition-all group hover:border-indigo-500/50"
                    >
                      <p className="font-bold text-[11px] uppercase tracking-widest text-gray-400 mb-1 group-hover:text-indigo-400">Luxury Design</p>
                      <p className="text-xs text-gray-600">Watch store landing page.</p>
                    </button>
                    <button 
                      onClick={() => setInput("Build a creative developer portfolio with a futuristic glassmorphism theme.")}
                      className="text-left p-4 bg-[#1a1a1a] hover:bg-[#262626] border border-[#333333] rounded-2xl transition-all group hover:border-indigo-500/50"
                    >
                      <p className="font-bold text-[11px] uppercase tracking-widest text-gray-400 mb-1 group-hover:text-indigo-400">Portfolio</p>
                      <p className="text-xs text-gray-600">Futuristic dev showcase.</p>
                    </button>
                  </div>
                </div>
              ) : (
                activeChat?.messages.map((m) => (
                  <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-4`}>
                    <div className={`max-w-[90%] md:max-w-[85%] rounded-2xl px-5 py-4 ${
                      m.role === 'user' ? 'bg-[#2a2a2a] text-white border border-[#3d3d3d] shadow-xl' : 'bg-transparent'
                    }`}>
                      {m.role === 'assistant' && (
                        <div className="flex items-center gap-2 mb-4">
                          <div className="w-5 h-5 rounded bg-indigo-600 flex items-center justify-center text-[8px] font-black text-white">IDE</div>
                          <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">System Output</span>
                        </div>
                      )}
                      <div className="prose prose-invert max-w-none text-[14px] leading-relaxed whitespace-pre-wrap font-medium">
                        {m.content}
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 md:p-10 bg-gradient-to-t from-[#212121] via-[#212121] to-transparent">
              <div className="max-w-3xl mx-auto">
                <div className="relative bg-[#1a1a1a] border border-[#333333] rounded-[32px] shadow-2xl p-3 transition-all focus-within:ring-4 ring-indigo-500/10 focus-within:border-indigo-500/30">
                  <div className="flex items-end gap-3 px-3 pb-2 pt-1">
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="p-3 hover:bg-[#262626] rounded-2xl text-gray-500 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      placeholder="Tell me what to build..."
                      className="flex-1 bg-transparent border-none outline-none resize-none py-3 text-sm text-white placeholder-gray-600 min-h-[44px] max-h-60 font-medium"
                      rows={1}
                    />
                    {isStreaming ? (
                      <button
                        onClick={handleStop}
                        className="p-3 bg-white rounded-2xl text-black hover:scale-105 active:scale-95 transition-all shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <rect width="10" height="10" x="7" y="7" rx="2" />
                        </svg>
                      </button>
                    ) : (
                      <button
                        disabled={!input.trim() && attachments.length === 0}
                        onClick={handleSend}
                        className={`p-3 rounded-2xl transition-all ${
                          (!input.trim() && attachments.length === 0) 
                            ? 'text-gray-800' 
                            : 'bg-white text-black hover:scale-105 active:scale-95 shadow-xl'
                        }`}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </button>
                    )}
                  </div>
                  {attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 px-3 pt-3 border-t border-[#262626] mt-3">
                      {attachments.map((a, i) => (
                        <div key={i} className="relative group w-12 h-12 rounded-xl overflow-hidden border border-[#333333] shadow-lg">
                          <img src={`data:${a.mimeType};base64,${a.data}`} className="w-full h-full object-cover" alt="attachment" />
                          <button 
                            onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}
                            className="absolute top-0.5 right-0.5 p-1 bg-black/70 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-center gap-6 mt-4 opacity-30 select-none">
                  <span className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em]">No Thinking Mode</span>
                  <span className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em]">Live Stream</span>
                  <span className="text-[9px] font-black text-gray-500 uppercase tracking-[0.3em]">OpenRouter API</span>
                </div>
              </div>
            </div>
          </div>

          <PreviewCanvas 
            code={previewCode} 
            isOpen={isPreviewOpen} 
            onClose={() => setIsPreviewOpen(false)} 
          />
        </div>
      </main>

      <DeployModal 
        isOpen={isDeployModalOpen} 
        onClose={() => setIsDeployModalOpen(false)} 
        projectFiles={getProjectFiles()} 
      />

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        multiple 
        className="hidden" 
        accept="image/*,application/pdf,text/*" 
      />
    </div>
  );
};

export default App;
