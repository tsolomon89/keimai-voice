

import { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { Button, Card } from '@keimai/ui';
import { VoicePack } from '@keimai/shared';
import { Mic2, Plus, Play, Square, Trash2, Pencil, X, Check, Calendar, SlidersHorizontal } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const Voices = () => {
    const navigate = useNavigate();
    const [voices, setVoices] = useState<VoicePack[]>([]);
    const [loading, setLoading] = useState(true);
    const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
    const [editingVoice, setEditingVoice] = useState<VoicePack | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        loadVoices();
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
        };
    }, []);

    const loadVoices = async () => {
        try {
            const list = await api.voices.list();
            setVoices(list);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handlePlay = (voice: VoicePack) => {
        if (playingVoiceId === voice.id) {
            audioRef.current?.pause();
            setPlayingVoiceId(null);
            return;
        }

        if (voice.samples && voice.samples.length > 0) {
            // Filename is stored in the samples array
            const filename = voice.samples[0];
            const url = api.voices.getSampleUrl(voice.id, filename);
            
            if (audioRef.current) {
                audioRef.current.pause();
            }
            audioRef.current = new Audio(url);
            audioRef.current.onended = () => setPlayingVoiceId(null);
            audioRef.current.play().catch(e => console.error("Playback failed", e));
            setPlayingVoiceId(voice.id);
        } else {
            alert("No audio samples found for this voice.");
        }
    };

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (confirm("Are you sure you want to delete this voice? This cannot be undone.")) {
            try {
                await api.voices.delete(id);
                loadVoices();
            } catch (e) {
                console.error(e);
                alert("Failed to delete voice");
            }
        }
    };

    const handleUpdate = async () => {
        if (!editingVoice) return;
        try {
            await api.voices.update(editingVoice.id, {
                name: editingVoice.name,
                description: editingVoice.description
            });
            setEditingVoice(null);
            loadVoices();
        } catch (e) {
            console.error(e);
            alert("Failed to update voice");
        }
    };

    const startEditing = (voice: VoicePack, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setEditingVoice(voice);
    };

    const cancelEditing = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setEditingVoice(null);
    };

    return (
        <div className="p-8 space-y-8 h-full overflow-y-auto">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-normal text-on-background">Voice Library</h1>
                    <p className="text-on-surface-variant/80">Manage your voice clones and datasets.</p>
                </div>
                <Link to="/voices/new">
                    <Button variant="primary" className="px-6 flex items-center gap-2">
                        <Plus size={20} /> New Voice
                    </Button>
                </Link>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : voices.length === 0 ? (
                <div className="text-center py-20 bg-surface-container-high rounded-3xl border border-outline-variant">
                    <div className="w-16 h-16 bg-surface-variant rounded-full flex items-center justify-center mx-auto mb-4 text-on-surface-variant">
                        <Mic2 size={32} />
                    </div>
                    <h2 className="text-xl text-on-surface mb-2">No voices yet</h2>
                    <p className="text-on-surface-variant max-w-md mx-auto mb-8">
                        Create your first voice clone by recording samples or uploading audio.
                    </p>
                    <Link to="/voices/new">
                        <Button variant="primary">Create Voice</Button>
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {voices.map((voice) => (
                        <Card key={voice.id} className="relative transition-colors border-outline-variant bg-surface-container-high group">
                            {/* Hover Gradient Border Effect */}
                            <div className="absolute inset-0 border-2 border-transparent group-hover:border-primary/50 rounded-3xl pointer-events-none transition-colors" />
                            
                            <div className="p-6">
                                <div className="flex justify-between items-start mb-4">
                                    <button 
                                        onClick={() => handlePlay(voice)}
                                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                                            playingVoiceId === voice.id 
                                            ? 'bg-primary text-on-primary scale-110 shadow-lg' 
                                            : 'bg-surface-variant text-on-surface-variant hover:bg-primary hover:text-on-primary'
                                        }`}
                                    >
                                        {playingVoiceId === voice.id ? <Square size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
                                    </button>
                                    
                                    <div className="flex gap-1">
                                        {editingVoice?.id === voice.id ? (
                                            <>
                                                <button onClick={handleUpdate} className="p-2 text-green-400 hover:bg-green-400/10 rounded-full transition-colors"><Check size={18} /></button>
                                                <button onClick={cancelEditing} className="p-2 text-on-surface-variant hover:bg-surface-variant/20 rounded-full transition-colors"><X size={18} /></button>
                                            </>
                                        ) : (
                                            <>
                                                <button onClick={() => navigate(`/voices/${voice.id}/edit`)} className="p-2 text-on-surface-variant/50 hover:text-primary hover:bg-surface-variant/20 rounded-full transition-colors" title="Audio Editor"><SlidersHorizontal size={18} /></button>
                                                <button onClick={(e) => startEditing(voice, e)} className="p-2 text-on-surface-variant/50 hover:text-primary hover:bg-surface-variant/20 rounded-full transition-colors" title="Edit Name"><Pencil size={18} /></button>
                                                <button onClick={(e) => handleDelete(voice.id, e)} className="p-2 text-on-surface-variant/50 hover:text-error hover:bg-error/10 rounded-full transition-colors" title="Delete"><Trash2 size={18} /></button>
                                            </>
                                        )}
                                    </div>
                                </div>
                                
                                {editingVoice?.id === voice.id ? (
                                    <div className="space-y-2 mb-4">
                                        <input 
                                            className="w-full bg-surface-container px-2 py-1 rounded border border-outline focus:border-primary outline-none text-on-surface font-medium"
                                            value={editingVoice.name}
                                            onChange={e => setEditingVoice({...editingVoice, name: e.target.value})}
                                            autoFocus
                                        />
                                        <textarea 
                                            className="w-full bg-surface-container text-sm text-on-surface-variant p-2 rounded border border-outline focus:border-primary outline-none resize-none"
                                            value={editingVoice.description || ""}
                                            onChange={e => setEditingVoice({...editingVoice, description: e.target.value})}
                                            rows={2}
                                        />
                                    </div>
                                ) : (
                                    <>
                                        <h3 className="text-xl text-on-surface font-medium mb-1 truncate">{voice.name}</h3>
                                        <p className="text-sm text-on-surface-variant mb-4 line-clamp-2 h-10">
                                            {(voice as any).description || voice.notes || "No description provided."}
                                        </p>
                                    </>
                                )}
                                
                                <div className="flex items-center gap-4 text-xs text-on-surface-variant/60 border-t border-outline-variant pt-4">
                                    <span className="flex items-center gap-1">
                                        <Mic2 size={14} /> {voice.sampleRate || 22050}Hz
                                    </span>
                                    <span className="flex items-center gap-1 ml-auto font-mono">
                                        {/* Python stores time.time() float seconds, JS needs ms */}
                                        <Calendar size={14} /> {new Date(voice.createdAt * 1000).toLocaleDateString()}
                                    </span>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};
