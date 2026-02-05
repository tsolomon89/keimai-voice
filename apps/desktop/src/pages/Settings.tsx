import { useState, useEffect } from 'react';
import { api, ModelStatus, ModelUpdateCheck } from '../api/client';
import { Button, Card, ThemePicker, ThemeFamilyTabs, BrightnessToggle, useTheme } from '@keimai/ui';
import { Job, ThemeFamily } from '@keimai/shared';
import {
    Download,
    Trash2,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    Loader2,
    HardDrive,
    Package,
    Info,
    Palette
} from 'lucide-react';

export const Settings = () => {
    const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null);
    const [updateCheck, setUpdateCheck] = useState<ModelUpdateCheck | null>(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState(0);
    const [downloadMessage, setDownloadMessage] = useState('');
    const [checkingUpdate, setCheckingUpdate] = useState(false);
    const [clearingCache, setClearingCache] = useState(false);
    const [selectedThemeFamily, setSelectedThemeFamily] = useState<ThemeFamily | 'all'>('all');
    const theme = useTheme();

    useEffect(() => {
        loadModelStatus();
    }, []);

    const loadModelStatus = async () => {
        try {
            setLoading(true);
            const status = await api.models.status();
            setModelStatus(status);
        } catch (e) {
            console.error('Failed to load model status:', e);
        } finally {
            setLoading(false);
        }
    };

    const handleCheckUpdate = async () => {
        try {
            setCheckingUpdate(true);
            const check = await api.models.checkUpdate();
            setUpdateCheck(check);
        } catch (e) {
            console.error('Failed to check for updates:', e);
        } finally {
            setCheckingUpdate(false);
        }
    };

    const handleDownload = async () => {
        try {
            setDownloading(true);
            setDownloadProgress(0);
            setDownloadMessage('Starting download...');

            const job = await api.models.download();

            // Connect to WebSocket for progress updates
            const ws = api.jobs.connect((updatedJob: Job) => {
                if (updatedJob.id === job.id) {
                    setDownloadProgress(updatedJob.progress);
                    if (updatedJob.result?.message) {
                        setDownloadMessage(updatedJob.result.message);
                    }

                    if (updatedJob.status === 'completed') {
                        setDownloading(false);
                        setDownloadMessage('Download complete!');
                        loadModelStatus();
                        ws.close();
                    } else if (updatedJob.status === 'failed') {
                        setDownloading(false);
                        setDownloadMessage(`Download failed: ${updatedJob.error}`);
                        ws.close();
                    }
                }
            });
        } catch (e) {
            console.error('Failed to start download:', e);
            setDownloading(false);
            setDownloadMessage('Failed to start download');
        }
    };

    const handleClearCache = async () => {
        if (!confirm('Are you sure you want to clear the model cache? You will need to re-download models to use TTS.')) {
            return;
        }

        try {
            setClearingCache(true);
            const result = await api.models.clearCache();
            alert(`Cache cleared! Freed ${result.freed_mb} MB`);
            loadModelStatus();
        } catch (e) {
            console.error('Failed to clear cache:', e);
            alert('Failed to clear cache');
        } finally {
            setClearingCache(false);
        }
    };

    const formatSize = (mb: number) => {
        if (mb >= 1000) {
            return `${(mb / 1000).toFixed(2)} GB`;
        }
        return `${mb.toFixed(2)} MB`;
    };

    return (
        <div className="p-8 space-y-8 h-full overflow-y-auto">
            <div>
                <h1 className="text-3xl font-normal text-on-background">Settings</h1>
                <p className="text-on-surface-variant/80">Manage models and application settings.</p>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Model Management Card */}
                    <Card className="border-outline-variant bg-surface-container-high">
                        <div className="p-6">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                                    <Package size={20} />
                                </div>
                                <div>
                                    <h2 className="text-xl text-on-surface font-medium">Model Management</h2>
                                    <p className="text-sm text-on-surface-variant">Chatterbox TTS neural model</p>
                                </div>
                            </div>

                            {modelStatus && (
                                <div className="space-y-4">
                                    {/* Status Grid */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div className="bg-surface-container p-4 rounded-2xl">
                                            <div className="text-xs text-on-surface-variant mb-1">Model</div>
                                            <div className="text-on-surface font-medium capitalize">{modelStatus.name}</div>
                                        </div>
                                        <div className="bg-surface-container p-4 rounded-2xl">
                                            <div className="text-xs text-on-surface-variant mb-1">Version</div>
                                            <div className="text-on-surface font-medium">v{modelStatus.version}</div>
                                        </div>
                                        <div className="bg-surface-container p-4 rounded-2xl">
                                            <div className="text-xs text-on-surface-variant mb-1">Size</div>
                                            <div className="text-on-surface font-medium">{formatSize(modelStatus.size_mb)}</div>
                                        </div>
                                        <div className="bg-surface-container p-4 rounded-2xl">
                                            <div className="text-xs text-on-surface-variant mb-1">Status</div>
                                            <div className={`font-medium flex items-center gap-1 ${modelStatus.loaded ? 'text-green-400' : 'text-amber-400'}`}>
                                                {modelStatus.loaded ? (
                                                    <><CheckCircle2 size={14} /> Loaded</>
                                                ) : (
                                                    <><AlertCircle size={14} /> Not Loaded</>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Source Info */}
                                    <div className="bg-surface-container p-4 rounded-2xl">
                                        <div className="flex items-center gap-2 mb-2">
                                            <HardDrive size={16} className="text-on-surface-variant" />
                                            <span className="text-sm text-on-surface-variant">Source</span>
                                            <span className={`ml-auto text-xs px-2 py-0.5 rounded-full ${
                                                modelStatus.bundled
                                                    ? 'bg-primary/20 text-primary'
                                                    : 'bg-surface-variant text-on-surface-variant'
                                            }`}>
                                                {modelStatus.bundled ? 'Bundled' : 'Downloaded'}
                                            </span>
                                        </div>
                                        <div className="text-xs text-on-surface-variant/60 font-mono break-all">
                                            {modelStatus.location}
                                        </div>
                                    </div>

                                    {/* Model Files */}
                                    <div className="bg-surface-container p-4 rounded-2xl">
                                        <div className="text-sm text-on-surface-variant mb-2">Model Files ({modelStatus.files.length}/5)</div>
                                        <div className="flex flex-wrap gap-2">
                                            {modelStatus.files.map((file) => (
                                                <span key={file} className="text-xs bg-surface-variant px-2 py-1 rounded font-mono text-on-surface-variant">
                                                    {file}
                                                </span>
                                            ))}
                                            {modelStatus.files.length === 0 && (
                                                <span className="text-xs text-on-surface-variant/60">No model files found</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Update Check Result */}
                                    {updateCheck && (
                                        <div className={`p-4 rounded-2xl ${
                                            updateCheck.update_available
                                                ? 'bg-amber-500/10 border border-amber-500/30'
                                                : 'bg-green-500/10 border border-green-500/30'
                                        }`}>
                                            {updateCheck.update_available ? (
                                                <div className="flex items-center gap-2 text-amber-400">
                                                    <AlertCircle size={16} />
                                                    <span>Update available: v{updateCheck.latest_version}</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-2 text-green-400">
                                                    <CheckCircle2 size={16} />
                                                    <span>You have the latest version</span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Download Progress */}
                                    {downloading && (
                                        <div className="bg-surface-container p-4 rounded-2xl">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-sm text-on-surface-variant">{downloadMessage}</span>
                                                <span className="text-sm text-primary font-medium">{Math.round(downloadProgress)}%</span>
                                            </div>
                                            <div className="w-full bg-surface-variant rounded-full h-2">
                                                <div
                                                    className="bg-primary h-2 rounded-full transition-all duration-300"
                                                    style={{ width: `${downloadProgress}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* Action Buttons */}
                                    <div className="flex flex-wrap gap-3 pt-2">
                                        <Button
                                            variant="secondary"
                                            onClick={handleCheckUpdate}
                                            disabled={checkingUpdate}
                                            className="flex items-center gap-2"
                                        >
                                            {checkingUpdate ? (
                                                <Loader2 size={16} className="animate-spin" />
                                            ) : (
                                                <RefreshCw size={16} />
                                            )}
                                            Check for Updates
                                        </Button>

                                        <Button
                                            variant="primary"
                                            onClick={handleDownload}
                                            disabled={downloading}
                                            className="flex items-center gap-2"
                                        >
                                            {downloading ? (
                                                <Loader2 size={16} className="animate-spin" />
                                            ) : (
                                                <Download size={16} />
                                            )}
                                            {downloading ? 'Downloading...' : 'Re-download Model'}
                                        </Button>

                                        <Button
                                            variant="secondary"
                                            onClick={handleClearCache}
                                            disabled={clearingCache || modelStatus.bundled}
                                            className="flex items-center gap-2 text-error hover:bg-error/10"
                                        >
                                            {clearingCache ? (
                                                <Loader2 size={16} className="animate-spin" />
                                            ) : (
                                                <Trash2 size={16} />
                                            )}
                                            Clear Cache
                                        </Button>
                                    </div>

                                    {modelStatus.bundled && (
                                        <p className="text-xs text-on-surface-variant/60 flex items-center gap-1">
                                            <Info size={12} />
                                            Cache cannot be cleared when using bundled models
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </Card>

                    {/* Appearance Card */}
                    <Card className="border-outline-variant bg-surface-container-high">
                        <div className="p-6">
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                                        <Palette size={20} />
                                    </div>
                                    <div>
                                        <h2 className="text-xl text-on-surface font-medium">Appearance</h2>
                                        <p className="text-sm text-on-surface-variant">Customize the look and feel</p>
                                    </div>
                                </div>
                                <BrightnessToggle />
                            </div>

                            <div className="space-y-4">
                                {/* Current Theme Info */}
                                <div className="bg-surface-container p-4 rounded-2xl">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="text-xs text-on-surface-variant mb-1">Current Theme</div>
                                            <div className="text-on-surface font-medium">{theme.displayName}</div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                                                theme.brightness === 'dark'
                                                    ? 'bg-surface-variant text-on-surface-variant'
                                                    : 'bg-primary/20 text-primary'
                                            }`}>
                                                {theme.brightness === 'dark' ? 'Dark' : 'Light'}
                                            </span>
                                            <span className="text-xs px-2 py-0.5 rounded-full bg-surface-variant text-on-surface-variant capitalize">
                                                {theme.family}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Theme Family Filter */}
                                <ThemeFamilyTabs
                                    selectedFamily={selectedThemeFamily}
                                    onSelectFamily={setSelectedThemeFamily}
                                />

                                {/* Theme Picker Grid */}
                                <ThemePicker
                                    filterFamilies={selectedThemeFamily === 'all' ? undefined : [selectedThemeFamily]}
                                />

                                {/* Theme Features */}
                                <div className="bg-surface-container p-4 rounded-2xl">
                                    <div className="text-xs text-on-surface-variant mb-2">Theme Features</div>
                                    <div className="flex flex-wrap gap-2">
                                        {theme.modeFlags.useBackdropBlur && (
                                            <span className="text-xs bg-surface-variant px-2 py-1 rounded text-on-surface-variant">
                                                Backdrop Blur
                                            </span>
                                        )}
                                        {theme.modeFlags.neuMode && (
                                            <span className="text-xs bg-surface-variant px-2 py-1 rounded text-on-surface-variant">
                                                Neumorphic Shadows
                                            </span>
                                        )}
                                        {theme.modeFlags.neonMode && (
                                            <span className="text-xs bg-surface-variant px-2 py-1 rounded text-on-surface-variant">
                                                Neon Glow
                                            </span>
                                        )}
                                        {theme.modeFlags.retroMode && (
                                            <span className="text-xs bg-surface-variant px-2 py-1 rounded text-on-surface-variant">
                                                Retro Style
                                            </span>
                                        )}
                                        {!theme.modeFlags.useBackdropBlur &&
                                         !theme.modeFlags.neuMode &&
                                         !theme.modeFlags.neonMode &&
                                         !theme.modeFlags.retroMode && (
                                            <span className="text-xs text-on-surface-variant/60">
                                                Standard Material Design 3
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* About Card */}
                    <Card className="border-outline-variant bg-surface-container-high">
                        <div className="p-6">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-surface-variant rounded-full flex items-center justify-center text-on-surface-variant">
                                    <Info size={20} />
                                </div>
                                <div>
                                    <h2 className="text-xl text-on-surface font-medium">About</h2>
                                    <p className="text-sm text-on-surface-variant">Application information</p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex justify-between items-center py-2 border-b border-outline-variant">
                                    <span className="text-on-surface-variant">Application</span>
                                    <span className="text-on-surface font-medium">Keimai Voice Studio</span>
                                </div>
                                <div className="flex justify-between items-center py-2 border-b border-outline-variant">
                                    <span className="text-on-surface-variant">Version</span>
                                    <span className="text-on-surface font-medium">0.1.0</span>
                                </div>
                                <div className="flex justify-between items-center py-2 border-b border-outline-variant">
                                    <span className="text-on-surface-variant">TTS Engine</span>
                                    <span className="text-on-surface font-medium">Chatterbox (MIT License)</span>
                                </div>
                                <div className="flex justify-between items-center py-2">
                                    <span className="text-on-surface-variant">Built with</span>
                                    <span className="text-on-surface font-medium">Tauri + React + Python</span>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
};
