import { useState, useMemo, useEffect } from 'react';
import { Card, Button, AudioRecorder, FileUploader, Waveform } from '@keimai/ui';
import { api } from '../api/client';
import { Mic, Upload, CheckCircle2, ChevronRight, Wand2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const Dataset = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [voiceName, setVoiceName] = useState('');
    const [voiceDesc, setVoiceDesc] = useState('');
    const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
    const [uploadedPaths, setUploadedPaths] = useState<string[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [attested, setAttested] = useState(false);

    // Memoize the preview URL and clean up on change to prevent memory leaks
    const latestFile = uploadedFiles.length > 0 ? uploadedFiles[uploadedFiles.length - 1] : null;
    const previewUrl = useMemo(() => {
        if (!latestFile) return null;
        return URL.createObjectURL(latestFile);
    }, [latestFile]);

    // Clean up object URL when it changes or component unmounts
    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    // M3-style container classes
    const containerClass = "max-w-4xl mx-auto p-8 space-y-8";
    const cardClass = "bg-surface-container-high border border-outline-variant rounded-3xl p-8 shadow-lg"; // Surface Container High
    const headingClass = "text-3xl font-normal text-on-surface mb-2";
    const subtextClass = "text-on-surface-variant mb-8 leading-relaxed";
    const labelClass = "block text-on-surface mb-2 text-sm font-medium tracking-wide";
    const inputClass = "w-full bg-surface-container border border-outline text-on-surface rounded-lg px-4 py-3 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all";

    const handleFileUpload = async (file: File) => {
        setIsProcessing(true);
        try {
            const res = await api.voices.import(file);
            setUploadedPaths(prev => [...prev, res.tempPath]);
            setUploadedFiles(prev => [...prev, file]);
        } catch (e) {
            console.error(e);
            alert("Failed to upload file");
        }
        setIsProcessing(false);
    };

    const handleRecording = async (blob: Blob) => {
        setIsProcessing(true);
        console.log(`[Dataset] Received recording blob. Type: ${blob.type}, Size: ${blob.size}`);
        const file = new File([blob], `recording_${Date.now()}.${blob.type.split('/')[1]?.split(';')[0] || 'webm'}`, { type: blob.type || 'audio/webm' });
        try {
            const res = await api.voices.import(file);
            setUploadedPaths(prev => [...prev, res.tempPath]);
            setUploadedFiles(prev => [...prev, file]);
        } catch (e) {
            console.error(e);
            alert("Failed to save recording");
        }
        setIsProcessing(false);
    };

    const handleRemoveSample = (index: number) => {
        setUploadedFiles(prev => prev.filter((_, i) => i !== index));
        setUploadedPaths(prev => prev.filter((_, i) => i !== index));
    };

    const handleCreate = async () => {
        if (!voiceName) return;
        setIsProcessing(true);
        try {
            await api.voices.create(voiceName, uploadedPaths, voiceDesc);
            navigate('/voices'); // Go back to list
        } catch (e) {
            console.error(e);
            alert("Failed to create voice");
        }
        setIsProcessing(false);
    };

    // Step 1: Naming
    if (step === 1) {
        return (
            <div className={containerClass}>
                <div className="mb-8">
                   <h1 className={headingClass}>Create New Voice</h1>
                   <p className={subtextClass}>Give your voice model a unique identity.</p>
                </div>
                
                <Card className={cardClass}>
                    <div className="space-y-6">
                        <div>
                            <label className={labelClass}>Voice Name</label>
                            <input 
                                className={inputClass}
                                value={voiceName}
                                onChange={e => setVoiceName(e.target.value)}
                                placeholder="e.g. My Narrator V1"
                            />
                        </div>
                        <div>
                            <label className={labelClass}>Description (Optional)</label>
                            <textarea 
                                className={`${inputClass} h-32 resize-none`}
                                value={voiceDesc}
                                onChange={e => setVoiceDesc(e.target.value)}
                                placeholder="A calm, soothing voice for bedtime stories..."
                            />
                        </div>
                        
                        <div className="flex justify-end pt-4">
                            <Button 
                                variant="primary" 
                                disabled={!voiceName}
                                onClick={() => setStep(2)}
                                className="px-8 flex items-center gap-2"
                            >
                                Next <ChevronRight size={20} />
                            </Button>
                        </div>
                    </div>
                </Card>
            </div>
        );
    }

    // Step 2: Data Collection
    return (
        <div className={containerClass}>
            <div className="mb-8 flex justify-between items-end">
                <div>
                    <h1 className={headingClass}>Add Voice Samples</h1>
                    <p className={subtextClass}>Record your voice or upload clear audio samples. Quality matters. Ensure minimal background noise and speak naturally for 15-30 seconds per clip.</p>
                </div>
                <div className="text-right text-on-surface-variant">
                    <div className="text-2xl font-mono text-primary">{uploadedPaths.length}</div>
                    <div className="text-xs uppercase tracking-wider">Samples Ready</div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Recorder Card */}
                <Card className={cardClass}>
                    <div className="flex items-center gap-3 mb-6 text-primary">
                        <Mic size={24} />
                        <h2 className="text-xl font-medium">Record Audio</h2>
                    </div>
                    <div>
                        <AudioRecorder onRecordingComplete={handleRecording} />
                    </div>
                    
                    {/* Preview latest recording/upload using memoized blob url */}
                    {previewUrl && latestFile && (
                        <div className="mt-6 p-4 bg-surface-container-low rounded-lg">
                            <h3 className="text-xs font-bold text-on-surface mb-2 uppercase tracking-widest">Preview: {latestFile.name}</h3>
                            <Waveform
                                url={previewUrl}
                                height={60}
                                className="w-full"
                            />
                        </div>
                    )}
                </Card>

                {/* Uploader Card */}
                <Card className={cardClass + " overflow-hidden"}>
                    <div className="flex items-center gap-3 mb-6 text-primary">
                        <Upload size={24} />
                        <h2 className="text-xl font-medium">Upload Files</h2>
                    </div>
                    <FileUploader onFileSelect={handleFileUpload} />
                    <div className="mt-6 space-y-2 max-h-48 overflow-y-auto pr-2">
                         {uploadedFiles.map((f, i) => (
                             <div key={i} className="flex items-center justify-between p-3 bg-surface-variant rounded-lg">
                                 <span className="text-sm text-on-surface truncate max-w-[120px]" title={f.name}>{f.name}</span>
                                 <div className="flex gap-2 items-center">
                                     <CheckCircle2 size={16} className="text-primary" />
                                     <button
                                         onClick={() => handleRemoveSample(i)}
                                         className="text-on-surface-variant hover:text-error transition-colors p-1"
                                         title="Remove sample"
                                     >
                                         <X size={14} />
                                     </button>
                                 </div>
                             </div>
                         ))}
                    </div>
                </Card>
            </div>

            <div className="mt-8 p-4 bg-surface-container-high rounded-xl border border-outline-variant flex items-start gap-3">
                 <input 
                    type="checkbox" 
                    id="attestation"
                    checked={attested}
                    onChange={(e) => setAttested(e.target.checked)}
                    className="mt-1 w-5 h-5 accent-primary bg-surface border-outline rounded focus:ring-2 focus:ring-primary"
                 />
                 <label htmlFor="attestation" className="text-sm text-on-surface leading-snug cursor-pointer select-none">
                    Security Attestation: I certify that I have the right to use these voice samples (I am the speaker or have explicit written consent). I understand that creating non-consensual voice clones is a violation of the terms of service.
                 </label>
            </div>

            <div className="flex justify-end gap-4 mt-8">
                 <Button 
                    variant="ghost" 
                    onClick={() => setStep(1)}
                    className="text-on-surface hover:bg-surface-variant rounded-full px-6"
                >
                    Back
                </Button>
                <Button 
                    variant="primary" 
                    disabled={uploadedPaths.length === 0 || isProcessing || !attested}
                    onClick={handleCreate}
                    className="px-8 flex items-center gap-2"
                >
                     {isProcessing ? (
                        <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                            Processing...
                        </>
                     ) : (
                        <>
                            <Wand2 size={20} /> Build Voice
                        </>
                     )}
                </Button>
            </div>
        </div>
    );
};
