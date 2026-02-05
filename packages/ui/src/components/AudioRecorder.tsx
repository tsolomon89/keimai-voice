import { useState, useRef, useMemo, useEffect } from 'react';
import { Button } from './Button';
import { Mic, Square, RotateCcw } from 'lucide-react';

interface AudioRecorderProps {
    onRecordingComplete: (blob: Blob) => void;
}

export const AudioRecorder = ({ onRecordingComplete }: AudioRecorderProps) => {
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const [duration, setDuration] = useState(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<number | undefined>(undefined);

    // Memoize URL creation to prevent memory leak
    const audioUrl = useMemo(() => {
        if (!audioBlob) return null;
        return URL.createObjectURL(audioBlob);
    }, [audioBlob]);

    // Cleanup object URL on change/unmount
    useEffect(() => {
        return () => {
            if (audioUrl) URL.revokeObjectURL(audioUrl);
        };
    }, [audioUrl]);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm;codecs=opus' }); 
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
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="flex flex-col items-center space-y-4 p-6 bg-gray-900/50 rounded-xl border border-gray-800">
            <div className="text-4xl font-mono text-blue-400 mb-4">
                {formatTime(duration)}
            </div>
            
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

                {audioBlob && audioUrl && (
                    <div className="flex gap-4">
                        <audio src={audioUrl} controls className="h-10" />
                        <Button onClick={reset} variant="ghost" className="flex gap-2">
                            <RotateCcw size={20} /> Redo
                        </Button>
                    </div>
                )}
            </div>
            <p className="text-sm text-gray-500">
                {isRecording ? "Recording... Speak clearly." : "Ensure minimal background noise."}
            </p>
        </div>
    );
};
