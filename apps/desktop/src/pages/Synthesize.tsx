import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { Button, Select, Card, Waveform } from '@keimai/ui';
import { Job, JobStatus, VoicePack } from '@keimai/shared';
import { Wand2 } from 'lucide-react';

export const Synthesize = () => {
    const [text, setText] = useState('Hello world, this is a local neural voice.');
    const [status, setStatus] = useState<JobStatus | 'idle'>('idle');
    const [currentJob, setCurrentJob] = useState<Job | null>(null);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [voices, setVoices] = useState<VoicePack[]>([]);
    const [selectedVoiceId, setSelectedVoiceId] = useState<string>('');

    useEffect(() => {
        // Load voices on mount
        api.voices.list().then(list => {
            setVoices(list);
            if (list.length > 0) {
                setSelectedVoiceId(list[0].id);
            }
        }).catch(console.error);

        const ws = api.jobs.connect((job) => {
             if (currentJob && job.id === currentJob.id) {
                 setCurrentJob(job);
                 setStatus(job.status);
                 if (job.status === 'completed' && job.result?.filename) {
                     setAudioUrl(api.outputs.getUrl(job.result.filename));
                 }
             }
        });
        return () => ws.close();
    }, [currentJob]);

    const handleGenerate = async () => {
        if (!selectedVoiceId) {
            alert("Please select a voice first.");
            return;
        }

        setAudioUrl(null);
        setStatus('pending');
        try {
            const job = await api.tts.synthesize({
                text,
                voiceId: selectedVoiceId,
                params: { speed: 1.0, temperature: 0.7 }
            });
            setCurrentJob(job);
        } catch (e) {
            console.error(e);
            setStatus('failed');
        }
    };

    const voiceOptions = voices.map(v => ({ label: v.name, value: v.id }));

    // Fallback if no voices
    if (voiceOptions.length === 0) {
        voiceOptions.push({ label: 'No voices found', value: '' });
    }

    return (
        <div className="h-full flex flex-col p-8 space-y-6">
            <header className="flex justify-between items-center">
                 <h1 className="text-3xl font-normal text-on-background">Synthesize</h1>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 h-full min-h-0">
                <Card className="lg:col-span-2 p-8 flex flex-col space-y-6 bg-surface-container-high border-outline-variant h-full rounded-3xl">
                     <textarea 
                        className="w-full h-full min-h-[200px] flex-1 bg-surface-container border border-outline rounded-xl p-4 text-lg text-on-surface resize-none focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-on-surface-variant/50"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Enter text to synthesize..."
                     />
                     <div className="flex justify-between items-center bg-surface-variant/30 p-4 rounded-xl border border-outline-variant">
                        <div className="flex items-center gap-4">
                            <Select 
                                className="w-64 bg-surface-container border-outline text-on-surface rounded-lg" 
                                options={voiceOptions} 
                                value={selectedVoiceId}
                                onChange={(e) => setSelectedVoiceId(e.target.value)}
                            />
                        </div>
                        <Button 
                            variant="primary" 
                            size="lg" 
                            onClick={handleGenerate}
                            disabled={!selectedVoiceId || status === 'processing' || status === 'pending'}
                            className="w-40 flex items-center justify-center gap-2"
                        >
                            {status === 'processing' ? 'Generating...' : (
                                <>
                                    <Wand2 size={20} /> Generate
                                </>
                            )}
                        </Button>
                     </div>
                </Card>

                <div className="flex flex-col h-full min-h-0">
                    {/* Visualizer Panel */}
                    <Card className="flex-1 p-0 flex flex-col items-center justify-center relative overflow-hidden bg-black/40 border-outline-variant rounded-3xl">
                        {status === 'processing' && (
                             <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 z-10 backdrop-blur-sm gap-4">
                                 <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                                 {currentJob?.result?.message && (
                                     <div className="bg-surface-container px-6 py-4 rounded-xl border border-primary/20 shadow-xl flex flex-col gap-2 min-w-[300px]">
                                        <p className="text-primary font-medium text-center animate-pulse">{currentJob.result.message}</p>
                                        
                                        {/* Progress Bar */}
                                        {currentJob.progress > 0 && currentJob.progress < 100 && (
                                            <div className="w-full bg-surface-variant rounded-full h-2 overflow-hidden">
                                                <div 
                                                    className="bg-primary h-full transition-all duration-300 ease-out"
                                                    style={{ width: `${currentJob.progress}%` }}
                                                />
                                            </div>
                                        )}
                                        
                                        <p className="text-xs text-on-surface-variant text-center opacity-70">
                                            {currentJob.progress < 100 ? 'Initial Setup (Downloading Models)' : 'Finalizing Audio...'}
                                        </p>
                                     </div>
                                 )}
                             </div>
                        )}
                        
                        {audioUrl ? (
                            <div className="w-full h-full flex flex-col p-6">
                                <div className="flex-1 flex items-center justify-center">
                                    <Waveform url={audioUrl} height={128} className="w-full opacity-80" />
                                </div>
                                <div className="pt-4 border-t border-white/10">
                                    <audio controls src={audioUrl} className="w-full" />
                                </div>
                            </div>
                        ) : (
                            <div className="text-on-surface-variant/50 text-center">
                                <div className="text-6xl mb-4 opacity-20">🌊</div>
                                <p className="font-medium">Waveform View</p>
                                <p className="text-sm mt-2 opacity-60">Generate speech to visualize</p>
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </div>
    );
};
