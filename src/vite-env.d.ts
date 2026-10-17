/// <reference types="vite/client" />

interface LlamaStatus {
  llamaInstalled: boolean;
  models: { light: boolean; quality: boolean };
  running: boolean;
  activeModel: 'light' | 'quality' | null;
}

interface Window {
  __ELECTRON__?: boolean;
  electronAPI?: {
    invokeLocalAI(body: Record<string, unknown>): Promise<{ data: unknown; error: { message: string } | null }>;
    getLocalAiConfig(): Promise<{
      ollamaUrl?: string;
      ollamaModel?: string;
      backend?: 'llamafile' | 'ollama';
      activeModel?: 'light' | 'quality';
      autoStart?: boolean;
    }>;
    setLocalAiConfig(cfg: Record<string, unknown>): Promise<void>;

    getLlamaStatus(): Promise<LlamaStatus>;
    downloadLlama(): Promise<{ success: boolean; alreadyInstalled?: boolean }>;
    downloadModel(modelKey: 'light' | 'quality'): Promise<{ success: boolean; alreadyInstalled?: boolean }>;
    deleteModel(modelKey: 'light' | 'quality'): Promise<{ success: boolean }>;
    startLlamaServer(modelKey: 'light' | 'quality'): Promise<{ success: boolean }>;
    stopLlamaServer(): Promise<{ success: boolean }>;

    onLlamaProgress(
      cb: (data: { type: 'llamafile' | 'model'; modelKey?: string; progress: number }) => void
    ): () => void;
  };
}
