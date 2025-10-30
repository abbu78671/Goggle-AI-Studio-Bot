
import React, { useState, useRef, useCallback } from 'react';
import { transcribeAudio } from '../services/geminiService';
import { Button } from './common/Button';

export const AudioTranscriber: React.FC = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [transcription, setTranscription] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    const handleStartRecording = async () => {
        setTranscription('');
        setError(null);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };
            mediaRecorderRef.current.onstop = handleStopRecording;
            audioChunksRef.current = [];
            mediaRecorderRef.current.start();
            setIsRecording(true);
        } catch (err) {
            console.error("Error accessing microphone:", err);
            setError("Could not access microphone. Please check permissions.");
        }
    };

    const handleStopRecording = useCallback(async () => {
        if (mediaRecorderRef.current) {
            setIsRecording(false);
            setIsLoading(true);
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            
            try {
                const result = await transcribeAudio(audioBlob);
                setTranscription(result);
            } catch (err) {
                console.error("Transcription error:", err);
                setError(err instanceof Error ? err.message : "Failed to transcribe audio.");
            } finally {
                setIsLoading(false);
                mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());
                mediaRecorderRef.current = null;
            }
        }
    }, []);
    
    const triggerStop = () => {
        mediaRecorderRef.current?.stop();
    }

    return (
        <div className="p-6 h-full flex flex-col">
            <div className="mb-4">
                <h1 className="text-2xl font-bold text-white">Audio Transcriber</h1>
                <p className="text-sm text-gray-400">Record audio from your microphone and transcribe it to text.</p>
            </div>

            <div className="mb-4">
                {!isRecording ? (
                    <Button onClick={handleStartRecording} disabled={isLoading}>
                        Start Recording
                    </Button>
                ) : (
                    <Button onClick={triggerStop} variant="secondary">
                        Stop Recording
                    </Button>
                )}
            </div>

            {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

            <div className="flex-1 bg-gray-950 rounded-lg flex flex-col p-4">
                <h3 className="text-lg font-semibold mb-2 text-gray-300">Transcription</h3>
                <div className="flex-1 w-full overflow-y-auto">
                    {isLoading && <p className="text-gray-400">Transcribing audio...</p>}
                    {!isLoading && transcription && (
                        <p className="text-gray-200 whitespace-pre-wrap">{transcription}</p>
                    )}
                    {!isLoading && !transcription && (
                        <p className="text-gray-500">Your transcribed text will appear here.</p>
                    )}
                </div>
            </div>
        </div>
    );
};
