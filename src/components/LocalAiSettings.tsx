import { useCallback, useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import {
  Cpu, Download, Play, Square, Trash2, ChevronDown, ChevronUp,
  CircleDot, CheckCircle, AlertCircle, Loader2,
} from "lucide-react";
import { toast } from "sonner";

// ─── Types ─────────────────────────────────────────────────────────────────────

type ModelKey = "light" | "quality";

interface ModelMeta {
  key: ModelKey;
  label: string;
  desc: string;
  sizeLabel: string;
  ramNote: string;
}

const MODELS: ModelMeta[] = [
  {
    key: "light",
    label: "Qwen 2.5 3B",
    desc: "Light · Fast responses",
    sizeLabel: "~2 GB",
    ramNote: "Works on any modern PC",
  },
  {
    key: "quality",
    label: "Qwen 2.5 14B",
    desc: "Quality · Much better results",
    sizeLabel: "~8.5 GB",
    ramNote: "16+ GB RAM recommended",
  },
];

interface DownloadState {
  active: boolean;
  phase: "engine" | "model";
  modelKey?: ModelKey;
  progress: number;
}

// ─── Component ─────────────────────────────────────────────────────────────────

interface Props {
  open: boolean;
  onClose: () => void;
}

export function LocalAiSettings({ open, onClose }: Props) {
  const isElectron = !!(window as any).__ELECTRON__;

  const [localMode, setLocalMode] = useState(() => localStorage.getItem("localAiMode") === "true");
  const [status, setStatus] = useState<LlamaStatus | null>(null);
  const [dl, setDl] = useState<DownloadState>({ active: false, phase: "engine", progress: 0 });
  const [starting, setStarting] = useState(false);
  const [showOllama, setShowOllama] = useState(false);
  const [ollamaUrl, setOllamaUrl] = useState("http://localhost:11434");
  const [ollamaModel, setOllamaModel] = useState("qwen2.5:72b");
  const [useOllama, setUseOllama] = useState(false);

  const api = window.electronAPI!;

  const refresh = useCallback(async () => {
    if (!isElectron) return;
    try {
      const s = await api.getLlamaStatus();
      setStatus(s);
      const cfg = await api.getLocalAiConfig();
      if (cfg.ollamaUrl) setOllamaUrl(cfg.ollamaUrl);
      if (cfg.ollamaModel) setOllamaModel(cfg.ollamaModel);
      if (cfg.backend === "ollama") setUseOllama(true);
    } catch {}
  }, [isElectron]);

  useEffect(() => {
    if (!open || !isElectron) return;
    refresh();

    const unsub = api.onLlamaProgress((data) => {
      setDl((prev) => {
        const phase = data.type === "llamafile" ? "engine" : "model";
        const modelKey = data.type === "model" ? (data.modelKey as ModelKey) : prev.modelKey;
        return { active: true, phase, modelKey, progress: Math.round(data.progress * 100) };
      });
    });
    return unsub;
  }, [open, isElectron, refresh]);

  if (!isElectron) return null;

  // ─── Actions ────────────────────────────────────────────────────────────────

  async function setup(modelKey: ModelKey) {
    setDl({ active: true, phase: "engine", modelKey, progress: 0 });
    try {
      if (!status?.llamaInstalled) {
        await api.downloadLlama();
      }
      setDl((p) => ({ ...p, phase: "model", progress: 0 }));
      await api.downloadModel(modelKey);
      setDl((p) => ({ ...p, active: false }));
      toast.success(`${MODELS.find(m => m.key === modelKey)!.label} downloaded.`);
      await refresh();
    } catch (e: any) {
      setDl((p) => ({ ...p, active: false }));
      toast.error(e.message || "Download failed");
    }
  }

  async function startModel(modelKey: ModelKey) {
    setStarting(true);
    try {
      await api.startLlamaServer(modelKey);
      localStorage.setItem("localAiMode", "true");
      setLocalMode(true);
      await api.setLocalAiConfig({ backend: useOllama ? "ollama" : "llamafile", activeModel: modelKey, autoStart: true });
      toast.success(`${MODELS.find(m => m.key === modelKey)!.label} started.`);
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to start model");
    } finally {
      setStarting(false);
    }
  }

  async function stopModel() {
    try {
      await api.stopLlamaServer();
      await api.setLocalAiConfig({ autoStart: false });
      toast.info("Local AI stopped.");
      await refresh();
    } catch (e: any) {
      toast.error(e.message || "Failed to stop");
    }
  }

  async function deleteModel(modelKey: ModelKey) {
    if (!confirm(`Delete ${MODELS.find(m => m.key === modelKey)!.label}? You'll need to re-download it.`)) return;
    if (status?.running && status.activeModel === modelKey) await stopModel();
    await api.deleteModel(modelKey);
    toast.info("Model deleted.");
    await refresh();
  }

  async function toggleLocalMode(val: boolean) {
    setLocalMode(val);
    localStorage.setItem("localAiMode", String(val));
    if (!val && status?.running) await stopModel();
  }

  async function saveOllamaSettings() {
    await api.setLocalAiConfig({
      backend: useOllama ? "ollama" : "llamafile",
      ollamaUrl,
      ollamaModel,
    });
    toast.success("Settings saved.");
  }

  // ─── Render ──────────────────────────────────────────────────────────────────

  const isRunning = status?.running ?? false;
  const activeModel = status?.activeModel;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-zinc-950 border-zinc-800 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-400">
            <Cpu className="w-5 h-5" />
            Local AI — No Internet Required
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">

          {/* Enable toggle */}
          <div className="flex items-center justify-between rounded-lg bg-zinc-900 border border-zinc-800 p-3">
            <div>
              <p className="font-medium text-zinc-100 text-sm">Use Local AI</p>
              <p className="text-xs text-zinc-500 mt-0.5">Route game AI through your PC instead of the cloud.</p>
            </div>
            <Switch
              checked={localMode}
              onCheckedChange={toggleLocalMode}
              className="data-[state=checked]:bg-amber-500"
            />
          </div>

          {/* Status bar when running */}
          {isRunning && activeModel && (
            <div className="flex items-center justify-between rounded-lg bg-emerald-950/60 border border-emerald-800/50 px-3 py-2">
              <div className="flex items-center gap-2 text-emerald-400 text-sm">
                <CircleDot className="w-4 h-4 animate-pulse" />
                <span>{MODELS.find(m => m.key === activeModel)?.label} running</span>
              </div>
              <Button
                size="sm" variant="ghost"
                onClick={stopModel}
                className="h-7 text-xs text-zinc-400 hover:text-red-400 hover:bg-transparent px-2"
              >
                <Square className="w-3 h-3 mr-1" /> Stop
              </Button>
            </div>
          )}

          {/* Download progress */}
          {dl.active && (
            <div className="rounded-lg bg-zinc-900 border border-zinc-800 p-3 space-y-2">
              <div className="flex items-center gap-2 text-zinc-300 text-sm">
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                {dl.phase === "engine"
                  ? "Downloading inference engine…"
                  : `Downloading ${MODELS.find(m => m.key === dl.modelKey)?.label}…`}
              </div>
              <Progress value={dl.progress} className="h-2 bg-zinc-800" />
              <p className="text-xs text-zinc-500">{dl.progress}% complete</p>
            </div>
          )}

          {/* Model cards */}
          <div className="space-y-2">
            {MODELS.map((model) => {
              const downloaded = status?.models[model.key] ?? false;
              const isActive = isRunning && activeModel === model.key;
              const isDownloading = dl.active && dl.modelKey === model.key;

              return (
                <div
                  key={model.key}
                  className={`rounded-lg border p-3 transition-colors ${
                    isActive
                      ? "bg-emerald-950/30 border-emerald-700/50"
                      : downloaded
                      ? "bg-zinc-900 border-zinc-700"
                      : "bg-zinc-900/50 border-zinc-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {isActive ? (
                          <CircleDot className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : downloaded ? (
                          <CheckCircle className="w-4 h-4 text-zinc-400 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-zinc-600 shrink-0" />
                        )}
                        <span className="font-medium text-zinc-100 text-sm">{model.label}</span>
                        <span className="text-xs text-zinc-500 shrink-0">{model.sizeLabel}</span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5 ml-6">{model.desc} · {model.ramNote}</p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isDownloading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      ) : !downloaded ? (
                        <Button
                          size="sm" variant="outline"
                          onClick={() => setup(model.key)}
                          disabled={dl.active}
                          className="h-7 text-xs border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-800"
                        >
                          <Download className="w-3 h-3 mr-1" /> Setup
                        </Button>
                      ) : isActive ? (
                        <span className="text-xs text-emerald-400 font-medium">Active</span>
                      ) : (
                        <>
                          <Button
                            size="sm" variant="outline"
                            onClick={() => startModel(model.key)}
                            disabled={starting || isRunning}
                            className="h-7 text-xs border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-800"
                          >
                            {starting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3 mr-1" />}
                            Start
                          </Button>
                          <Button
                            size="sm" variant="ghost"
                            onClick={() => deleteModel(model.key)}
                            className="h-7 w-7 p-0 text-zinc-600 hover:text-red-400 hover:bg-transparent"
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Info note */}
          {!status?.llamaInstalled && !dl.active && (
            <p className="text-xs text-zinc-600 px-1">
              Clicking "Setup" downloads the inference engine (~45 MB) and the model. Windows Defender may
              prompt — allow <span className="text-zinc-400">llamafile.exe</span> in your AppData folder.
            </p>
          )}

          {/* Advanced: external Ollama */}
          <div>
            <button
              type="button"
              onClick={() => setShowOllama(v => !v)}
              className="flex items-center gap-1 text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
            >
              {showOllama ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              Advanced: Use external Ollama instead
            </button>

            {showOllama && (
              <div className="mt-2 space-y-3 rounded-lg bg-zinc-900/50 border border-zinc-800 p-3">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={useOllama}
                    onCheckedChange={setUseOllama}
                    className="data-[state=checked]:bg-amber-500 scale-90"
                  />
                  <span className="text-xs text-zinc-400">Use external Ollama (bypasses bundled engine)</span>
                </div>
                {useOllama && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-zinc-500">Ollama URL</Label>
                      <Input
                        value={ollamaUrl}
                        onChange={e => setOllamaUrl(e.target.value)}
                        className="h-8 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs text-zinc-500">Model name</Label>
                      <Input
                        value={ollamaModel}
                        onChange={e => setOllamaModel(e.target.value)}
                        placeholder="qwen2.5:72b"
                        className="h-8 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-xs"
                      />
                    </div>
                    <Button
                      size="sm" onClick={saveOllamaSettings}
                      className="w-full h-8 text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700"
                    >
                      Save Ollama Settings
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>

        </div>

        <div className="flex justify-end pt-1">
          <Button variant="ghost" onClick={onClose} className="text-zinc-400 hover:text-zinc-200">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
