
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  attachments?: string[]; // base64 strings
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  modelId: string;
  lastUpdated: number;
}

export const MODELS = [
  {
    id: 'google/gemini-2.0-flash-lite-preview-02-05:free',
    name: 'Gemini 2.0 Lite',
    description: 'Fastest state-of-the-art free model.'
  },
  {
    id: 'meta-llama/llama-3.3-70b-instruct:free',
    name: 'Llama 3.3 70B',
    description: 'Powerful reasoning for complex layouts.'
  },
  {
    id: 'deepseek/deepseek-chat:free',
    name: 'DeepSeek V3',
    description: 'Excellent coding and structural logic.'
  },
  {
    id: 'qwen/qwen-2.5-72b-instruct:free',
    name: 'Qwen 2.5 72B',
    description: 'High performance open-source model.'
  }
];

export const DEFAULT_MODEL = MODELS[0].id;
