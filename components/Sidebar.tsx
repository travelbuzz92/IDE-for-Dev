
import React from 'react';
import { Chat } from '../types';

interface SidebarProps {
  chats: Chat[];
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  onDeploy: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ chats, activeChatId, onSelectChat, onNewChat, onDeleteChat, onDeploy }) => {
  return (
    <div className="w-64 bg-[#0d0d0d] flex flex-col border-r border-[#262626] h-full transition-all shrink-0">
      <div className="p-4 space-y-2">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-white bg-transparent border border-[#333333] rounded-xl hover:bg-[#1a1a1a] transition-all group"
        >
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-gray-400 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>New Chat</span>
          </div>
          <span className="text-[10px] text-gray-500 border border-[#333333] px-1.5 py-0.5 rounded-md">⌘N</span>
        </button>

        <button
          onClick={onDeploy}
          className="w-full flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-indigo-400 bg-indigo-500/5 border border-indigo-500/10 rounded-xl hover:bg-indigo-500/10 transition-all"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
          </svg>
          <span>Deploy to GitHub</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        <h3 className="px-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-2 mt-4">Recent</h3>
        {chats.length === 0 ? (
          <div className="px-3 py-4 text-xs text-gray-600 italic">No history yet</div>
        ) : (
          chats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => onSelectChat(chat.id)}
              className={`group relative flex items-center px-3 py-2 rounded-xl cursor-pointer transition-all text-sm ${
                activeChatId === chat.id ? 'bg-[#212121] text-white shadow-sm' : 'text-gray-400 hover:bg-[#1a1a1a] hover:text-white'
              }`}
            >
              <span className="truncate flex-1">{chat.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteChat(chat.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-[#262626] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse"></div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">OpenRouter Connected</span>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-300 bg-[#1a1a1a] p-2 rounded-xl border border-[#262626]">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center font-bold text-white shadow-lg">G</div>
          <div className="flex flex-col">
            <span className="font-medium text-white">Gemini User</span>
            <span className="text-[10px] text-gray-500">Free Tier Account</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
