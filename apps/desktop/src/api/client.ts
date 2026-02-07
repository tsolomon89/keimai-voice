import { VoicePack, TtsRequest, Job, VoiceImportResponse } from '@keimai/shared';

const API_BASE = 'http://127.0.0.1:16543';
const API_WS_BASE = 'ws://127.0.0.1:16543';

// Audio processing types
export interface EQBandParams {
    frequency: number;
    gain: number;
    q: number;
    filter_type: 'lowshelf' | 'peak' | 'highshelf';
}

export interface NoiseReductionParams {
    enabled: boolean;
    strength: number;
    spectral_floor?: number;
    prop_decrease?: number;
    n_fft?: number;
    n_thresh?: number;
    time_smoothing_ms?: number;
    freq_smoothing_hz?: number;
}

export interface EQParams {
    enabled: boolean;
    bands: EQBandParams[];
}

export interface LevelsParams {
    enabled: boolean;
    normalize_enabled?: boolean;
    target_lufs?: number;
    compression_enabled?: boolean;
    threshold?: number;
    ratio?: number;
    attack_ms?: number;
    release_ms?: number;
    knee?: number;
    makeup_gain?: number;
    limiter_enabled?: boolean;
    limiter_ceiling?: number;
}

export interface ProcessingParams {
    noise_reduction?: NoiseReductionParams;
    eq?: EQParams;
    levels?: LevelsParams;
}

export interface AudioAnalysis {
    success: boolean;
    sample_rate?: number;
    duration?: number;
    peak_db?: number;
    rms_db?: number;
    lufs?: number | null;
    samples?: number;
    error?: string;
}

export interface ProcessingResult {
    success: boolean;
    sample: string;
    backup_path?: string;
    stats?: {
        original_peak_db: number;
        processed_peak_db: number;
        sample_rate: number;
        duration: number;
    };
}

export interface SampleMetadata {
    filename: string;
    duration?: number;
    processed: boolean;
    hasBackup: boolean;
}

export interface VoiceWithMetadata extends VoicePack {
    sampleMetadata?: SampleMetadata[];
}

// Model management types
export interface ModelStatus {
    name: string;
    version: string;
    loaded: boolean;
    size_mb: number;
    location: string;
    bundled: boolean;
    files: string[];
}

export interface ModelUpdateCheck {
    current_version: string;
    latest_version: string;
    update_available: boolean;
}

export interface ClearCacheResponse {
    status: string;
    freed_mb: number;
}


export const api = {
    voices: {
        import: async (file: File): Promise<VoiceImportResponse> => {
            const formData = new FormData();
            formData.append('file', file);
            const res = await fetch(`${API_BASE}/voices/import`, {
                method: 'POST',
                body: formData
            });
            if (!res.ok) throw new Error('Import failed');
            return res.json();
        },
        create: async (name: string, files: string[], description: string = ""): Promise<VoicePack> => {
           const res = await fetch(`${API_BASE}/voices/create`, {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({ name, files, description })
           });
           if (!res.ok) throw new Error('Create failed');
           return res.json();
        },
        list: async (): Promise<VoicePack[]> => {
             const res = await fetch(`${API_BASE}/voices`);
             if (!res.ok) throw new Error('List failed');
             return res.json();
        },
        delete: async (id: string): Promise<void> => {
            const res = await fetch(`${API_BASE}/voices/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Delete failed');
        },
        update: async (id: string, data: { name?: string; description?: string }): Promise<VoicePack> => {
            const res = await fetch(`${API_BASE}/voices/${id}`, { 
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (!res.ok) throw new Error('Update failed');
            return res.json();
        },
        getSampleUrl: (voiceId: string, filename: string = "recording_0.wav") =>
            // Files are stored in a 'dataset' subdirectory within the voice pack
            `${API_BASE}/voice-samples/${voiceId}/dataset/${filename}`,

        getBackupUrl: (voiceId: string, sampleIdx: number) =>
            // Backup files are stored in the backups subdirectory
            `${API_BASE}/voices/${voiceId}/samples/${sampleIdx}/backup`,

        // Voice Editor API methods
        get: async (id: string): Promise<VoiceWithMetadata> => {
            const res = await fetch(`${API_BASE}/voices/${id}`);
            if (!res.ok) throw new Error('Failed to get voice');
            return res.json();
        },

        analyzeSample: async (voiceId: string, sampleIdx: number): Promise<AudioAnalysis> => {
            const res = await fetch(`${API_BASE}/voices/${voiceId}/samples/${sampleIdx}/analyze`, {
                method: 'POST'
            });
            if (!res.ok) throw new Error('Analysis failed');
            return res.json();
        },

        processSample: async (voiceId: string, sampleIdx: number, params: ProcessingParams): Promise<ProcessingResult> => {
            const res = await fetch(`${API_BASE}/voices/${voiceId}/samples/${sampleIdx}/process`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params)
            });
            if (!res.ok) throw new Error('Processing failed');
            return res.json();
        },

        revertSample: async (voiceId: string, sampleIdx: number): Promise<{ success: boolean; sample: string }> => {
            const res = await fetch(`${API_BASE}/voices/${voiceId}/samples/${sampleIdx}/revert`, {
                method: 'POST'
            });
            if (!res.ok) throw new Error('Revert failed');
            return res.json();
        },

        processAllSamples: async (voiceId: string, params: ProcessingParams): Promise<Job> => {
            const res = await fetch(`${API_BASE}/voices/${voiceId}/process-all`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params)
            });
            if (!res.ok) throw new Error('Batch processing failed');
            return res.json();
        },

        addSample: async (voiceId: string, file: File): Promise<{ success: boolean; filename: string }> => {
            const formData = new FormData();
            formData.append('file', file);
            const res = await fetch(`${API_BASE}/voices/${voiceId}/samples/add`, {
                method: 'POST',
                body: formData
            });
            if (!res.ok) throw new Error('Failed to add sample');
            return res.json();
        },

        deleteSample: async (voiceId: string, sampleIdx: number): Promise<{ success: boolean }> => {
            const res = await fetch(`${API_BASE}/voices/${voiceId}/samples/${sampleIdx}`, {
                method: 'DELETE'
            });
            if (!res.ok) throw new Error('Failed to delete sample');
            return res.json();
        },

        exportSample: (voiceId: string, sampleIdx: number, format: 'wav' | 'mp3' | 'flac' = 'wav'): string => {
            return `${API_BASE}/voices/${voiceId}/samples/${sampleIdx}/export?format=${format}`;
        },

        detectSilence: async (
            voiceId: string,
            sampleIdx: number,
            options?: { threshold_db?: number; min_silence_ms?: number; padding_ms?: number }
        ): Promise<{ success: boolean; regions: { start: number; end: number }[] }> => {
            const params = new URLSearchParams();
            if (options?.threshold_db !== undefined) params.set('threshold_db', options.threshold_db.toString());
            if (options?.min_silence_ms !== undefined) params.set('min_silence_ms', options.min_silence_ms.toString());
            if (options?.padding_ms !== undefined) params.set('padding_ms', options.padding_ms.toString());

            const url = `${API_BASE}/voices/${voiceId}/samples/${sampleIdx}/detect-silence${params.toString() ? '?' + params.toString() : ''}`;
            const res = await fetch(url, { method: 'POST' });
            if (!res.ok) throw new Error('Failed to detect silence');
            return res.json();
        },

        trimSilence: async (
            voiceId: string,
            sampleIdx: number,
            options?: { threshold_db?: number; min_silence_ms?: number; padding_ms?: number }
        ): Promise<{ success: boolean; trimmed_start: number; trimmed_end: number }> => {
            const res = await fetch(`${API_BASE}/voices/${voiceId}/samples/${sampleIdx}/trim-silence`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(options || {})
            });
            if (!res.ok) throw new Error('Failed to trim silence');
            return res.json();
        },

        previewNoise: async (
            voiceId: string,
            sampleIdx: number,
            params: {
                strength: number;
                spectral_floor?: number;
                prop_decrease?: number;
                n_fft?: number;
            }
        ): Promise<{ success: boolean; preview_url: string; duration: number }> => {
            const res = await fetch(`${API_BASE}/voices/${voiceId}/samples/${sampleIdx}/preview-noise`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params)
            });
            if (!res.ok) throw new Error('Failed to generate noise preview');
            return res.json();
        }
    },
    tts: {
        synthesize: async (req: TtsRequest): Promise<Job> => {
            const res = await fetch(`${API_BASE}/tts/synthesize`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(req)
            });
            if (!res.ok) throw new Error('Synthesis failed');
            return res.json();
        }
    },
    jobs: {
        connect: (onMessage: (job: Job) => void) => {
            const ws = new WebSocket(`${API_WS_BASE}/jobs/stream`);
            ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                onMessage(data);
            };
            return ws;
        }
    },
    outputs: {
        list: async (): Promise<string[]> => {
            const res = await fetch(`${API_BASE}/outputs`);
            if (!res.ok) throw new Error('Failed to list outputs');
            return res.json();
        },
        getUrl: (filename: string) => `${API_BASE}/outputs/${filename}`,
        delete: async (filename: string): Promise<void> => {
            const res = await fetch(`${API_BASE}/outputs/${filename}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Delete failed');
        }
    },
    models: {
        status: async (): Promise<ModelStatus> => {
            const res = await fetch(`${API_BASE}/models/status`);
            if (!res.ok) throw new Error('Failed to get model status');
            return res.json();
        },
        checkUpdate: async (): Promise<ModelUpdateCheck> => {
            const res = await fetch(`${API_BASE}/models/check-update`);
            if (!res.ok) throw new Error('Failed to check for updates');
            return res.json();
        },
        download: async (): Promise<Job> => {
            const res = await fetch(`${API_BASE}/models/download`, { method: 'POST' });
            if (!res.ok) throw new Error('Failed to start model download');
            return res.json();
        },
        clearCache: async (): Promise<ClearCacheResponse> => {
            const res = await fetch(`${API_BASE}/models/cache`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Failed to clear cache');
            return res.json();
        }
    }
};
