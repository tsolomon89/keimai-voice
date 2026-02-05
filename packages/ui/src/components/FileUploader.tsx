import { useRef, useState } from 'react';
import { Upload, FileAudio, X } from 'lucide-react';
import { Button } from './Button';

interface FileUploaderProps {
    onFileSelect: (file: File) => void;
    accept?: string;
}

export const FileUploader = ({ onFileSelect, accept = "audio/*" }: FileUploaderProps) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragActive, setDragActive] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = (file: File) => {
        setSelectedFile(file);
        onFileSelect(file);
    };

    const clearFile = () => {
        setSelectedFile(null);
        if (inputRef.current) inputRef.current.value = "";
    };

    return (
        <div 
            className={`relative w-full h-48 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-colors
                ${dragActive ? "border-blue-500 bg-blue-500/10" : "border-gray-700 hover:border-gray-600 bg-gray-900/30"}
                ${selectedFile ? "border-green-500/50 bg-green-500/5" : ""}
            `}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
        >
            <input 
                ref={inputRef}
                type="file" 
                className="hidden" 
                accept={accept}
                onChange={handleChange}
            />

            {selectedFile ? (
                <div className="flex flex-col items-center space-y-4">
                    <div className="p-4 bg-green-500/20 rounded-full text-green-400">
                        <FileAudio size={32} />
                    </div>
                    <div className="text-center">
                        <p className="font-medium text-gray-200">{selectedFile.name}</p>
                        <p className="text-sm text-gray-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <Button onClick={clearFile} variant="ghost" size="sm" className="text-red-400 hover:text-red-300">
                        <X size={16} className="mr-2" /> Remove
                    </Button>
                </div>
            ) : (
                <div className="flex flex-col items-center space-y-4">
                    <div className="p-4 bg-gray-800 rounded-full text-gray-400">
                        <Upload size={32} />
                    </div>
                    <div className="text-center">
                        <p className="font-medium text-gray-300">Click to upload or drag and drop</p>
                        <p className="text-sm text-gray-500">WAV, MP3, or OGG (max 10MB)</p>
                    </div>
                    <Button onClick={() => inputRef.current?.click()} variant="secondary" size="sm">
                        Select File
                    </Button>
                </div>
            )}
        </div>
    );
};
