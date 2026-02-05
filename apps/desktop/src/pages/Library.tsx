import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Card } from '@keimai/ui';
import { Trash2, Download } from 'lucide-react';

export const Library = () => {
    const [files, setFiles] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadFiles();
    }, []);

    const loadFiles = async () => {
        setLoading(true);
        try {
            const list = await api.outputs.list();
            setFiles(list);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = (filename: string) => {
        const link = document.createElement('a');
        link.href = api.outputs.getUrl(filename);
        link.download = filename;
        link.click();
    };

    const handleDelete = async (filename: string) => {
        if (confirm(`Delete recording ${filename}?`)) {
            try {
                await api.outputs.delete(filename);
                loadFiles();
            } catch (e) {
                console.error(e);
                alert("Failed to delete file");
            }
        }
    };

    return (
        <div className="h-full flex flex-col p-8 space-y-6">
            <header>
                <h1 className="text-3xl font-normal text-on-background">Output Library</h1>
            </header>
            
            {loading ? (
                <div className="flex-1 flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : files.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-on-surface-variant opacity-50">
                    <p>No generated audio files yet.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {files.map(f => (
                        <Card key={f} className="p-4 space-y-3 bg-surface-container border-outline-variant">
                            <div className="flex justify-between items-start">
                                <div className="font-mono text-xs truncate text-on-surface-variant flex-1 pr-2" title={f}>{f}</div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleDownload(f)}
                                        className="text-on-surface-variant hover:text-primary transition-colors"
                                        title="Download"
                                    >
                                        <Download size={16} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(f)}
                                        className="text-on-surface-variant hover:text-error transition-colors"
                                        title="Delete"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                            <audio controls src={api.outputs.getUrl(f)} className="w-full h-8" />
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};
