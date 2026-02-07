import { useState, useRef, useMemo, useEffect } from 'react';
import { Button } from './Button';
import { Waveform, WaveformHandle } from './Waveform';
import { Mic, Square, RotateCcw, Play, Pause, Settings } from 'lucide-react';

interface AudioRecorderProps {
    onRecordingComplete: (blob: Blob) => void;
}

export const AudioRecorder = ({ onRecordingComplete }: AudioRecorderProps) => {
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const [duration, setDuration] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    
    // Device Selection State
    const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
    const [showSettings, setShowSettings] = useState(false);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<number | undefined>(undefined);
    const waveformRef = useRef<WaveformHandle>(null);

    // Track URL in ref to handle StrictMode properly
    const audioUrlRef = useRef<string | null>(null);

    // Load available devices
    useEffect(() => {
        const getDevices = async () => {
            try {
                // Must ask for permission first to get labels
                await navigator.mediaDevices.getUserMedia({ audio: true });
                const devs = await navigator.mediaDevices.enumerateDevices();
                const audioInputs = devs.filter(d => d.kind === 'audioinput');
                setDevices(audioInputs);
                if (audioInputs.length > 0 && !selectedDeviceId) {
                    setSelectedDeviceId(audioInputs[0].deviceId);
                }
            } catch (e) {
                console.error("Error enumerating devices:", e);
            }
        };
        getDevices();
        
        // Listen for device changes
        navigator.mediaDevices.addEventListener('devicechange', getDevices);
        return () => {
            navigator.mediaDevices.removeEventListener('devicechange', getDevices);
        };
    }, []);

    // Create URL when blob changes, revoke old one
    const audioUrl = useMemo(() => {
        // Revoke previous URL if it exists
        if (audioUrlRef.current) {
            URL.revokeObjectURL(audioUrlRef.current);
        }
        if (!audioBlob) {
            audioUrlRef.current = null;
            return null;
        }
        const newUrl = URL.createObjectURL(audioBlob);
        audioUrlRef.current = newUrl;
        return newUrl;
    }, [audioBlob]);

    // Cleanup on unmount only (not on StrictMode remount)
    useEffect(() => {
        return () => {
            // Only revoke if component is truly unmounting
            // audioUrlRef will be null if blob was cleared via reset
            if (audioUrlRef.current) {
                URL.revokeObjectURL(audioUrlRef.current);
                audioUrlRef.current = null;
            }
        };
    }, []);

    const startRecording = async () => {
        try {
            const constraints = {
                audio: {
                    deviceId: selectedDeviceId ? { exact: selectedDeviceId } : undefined,
                    // Let browser handle audio processing for best quality
                }
            };
            
            console.log(`[AudioRecorder] Starting recording with constraints:`, constraints);
            const stream = await navigator.mediaDevices.getUserMedia(constraints);

            // Request opus codec for best ffmpeg compatibility on backend
            // Try explicit codecs, fallback to empty string (browser default)
            const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : MediaRecorder.isTypeSupported('audio/webm')
                    ? 'audio/webm'
                    : '';

            console.log(`[AudioRecorder] Requesting mimeType: "${mimeType}"`);

            const options = mimeType ? { mimeType } : undefined;
            const mediaRecorder = new MediaRecorder(stream, options);
            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            console.log(`[AudioRecorder] Created MediaRecorder. Resolved mimeType: "${mediaRecorder.mimeType}"`);
            
            const audioTracks = stream.getAudioTracks();
            if (audioTracks.length > 0) {
                console.log(`[AudioRecorder] Audio Track 0 settings:`, audioTracks[0].getSettings());
                console.log(`[AudioRecorder] Audio Track 0 readyState:`, audioTracks[0].readyState);
                console.log(`[AudioRecorder] Using device:`, audioTracks[0].label);
            } else {
                console.warn(`[AudioRecorder] No audio tracks found in stream!`);
            }

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data);
                    console.log(`[AudioRecorder] Data available: ${e.data.size} bytes`);
                } else {
                    console.log(`[AudioRecorder] Data available but size is 0`);
                }
            };

            mediaRecorder.onstop = () => {
                const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm';
                const blob = new Blob(chunksRef.current, { type: mimeType });
                setAudioBlob(blob);
                onRecordingComplete(blob);
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
            setDuration(0);
            
            timerRef.current = window.setInterval(() => {
                setDuration(d => d + 1);
            }, 1000);

        } catch (err) {
            console.error("Error accessing microphone:", err);
            alert("Could not access microphone.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            window.clearInterval(timerRef.current);
        }
    };

    const reset = () => {
        setAudioBlob(null);
        setDuration(0);
        setIsPlaying(false);
    };

    const togglePlayback = () => {
        if (waveformRef.current) {
            if (isPlaying) {
                waveformRef.current.pause();
            } else {
                waveformRef.current.play();
            }
        }
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="flex flex-col items-center space-y-4 p-6 bg-gray-900/50 rounded-xl border border-gray-800 w-full">
            <div className="flex w-full justify-between items-start">
               <div className="flex-1"></div>
               <div className="text-4xl font-mono text-blue-400 mb-4 flex-1 text-center">
                    {formatTime(duration)}
               </div>
               <div className="flex-1 flex justify-end">
                   <Button 
                       variant="ghost" 
                       size="sm"
                       onClick={() => setShowSettings(!showSettings)}
                       className={showSettings ? "bg-gray-800 text-white" : "text-gray-400"}
                    >
                       <Settings size={16} />
                   </Button>
               </div>
            </div>

            {showSettings && (
                <div className="w-full bg-gray-900 p-3 rounded-lg border border-gray-800 text-sm mb-4">
                    <label className="block text-gray-400 mb-1">Input Device</label>
                    <select 
                        className="w-full bg-black border border-gray-700 rounded px-2 py-1 text-white text-xs"
                        value={selectedDeviceId}
                        onChange={(e) => setSelectedDeviceId(e.target.value)}
                    >
                        {devices.map(d => (
                            <option key={d.deviceId} value={d.deviceId}>{d.label || `Microphone ${d.deviceId.slice(0,5)}...`}</option>
                        ))}
                    </select>
                </div>
            )}
            
            <div className="flex gap-4">
                {!isRecording && !audioBlob && (
                    <Button onClick={startRecording} variant="primary" className="flex gap-2">
                        <Mic size={20} /> Start Recording
                    </Button>
                )}
                
                {isRecording && (
                    <Button onClick={stopRecording} variant="secondary" className="flex gap-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 border-red-500/50">
                        <Square size={20} /> Stop
                    </Button>
                )}

                {audioBlob && (
                     <Button 
                        variant="ghost" 
                        className="text-xs text-gray-500"
                        onClick={() => {
                            if (!audioUrl) return;
                            const a = document.createElement('a');
                            a.href = audioUrl;
                            a.download = `debug_raw_${Date.now()}.${audioBlob.type.split('/')[1]?.split(';')[0] || 'webm'}`;
                            a.click();
                        }}
                    >
                        Download Raw
                    </Button>
                )}

                {audioBlob && audioUrl && (
                    <div className="flex flex-col gap-3 items-center w-full">
                        <div className="w-full max-w-[280px]">
                            <Waveform
                                ref={waveformRef}
                                url={audioUrl}
                                height={50}
                                onPlay={() => setIsPlaying(true)}
                                onPause={() => setIsPlaying(false)}
                                onFinish={() => setIsPlaying(false)}
                            />
                        </div>
                        <div className="flex gap-2">
                            <Button onClick={togglePlayback} variant="secondary" className="flex gap-2">
                                {isPlaying ? <Pause size={18} /> : <Play size={18} />}
                                {isPlaying ? 'Pause' : 'Play'}
                            </Button>
                            <Button onClick={reset} variant="ghost" className="flex gap-2">
                                <RotateCcw size={18} /> Redo
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
