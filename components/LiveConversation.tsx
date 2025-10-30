
import React, { useState, useRef, useEffect } from 'react';
import type { LiveSession } from '@google/genai';
import { connectLive } from '../services/geminiService';
import { Button } from './common/Button';

export const LiveConversation: React.FC = () => {
    const [isSessionActive, setIsSessionActive] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [transcription, setTranscription] = useState<{ user: string, model: string }[]>([]);
    
    const sessionRef = useRef<LiveSession | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);

    const onMessage = (userText: string, modelText: string, isTurnComplete: boolean) => {
        setTranscription(prev => {
            const newTranscription = [...prev];
            const lastTurn = newTranscription[newTranscription.length - 1];
            if (!lastTurn || isTurnComplete) {
                return [...newTranscription, { user: userText, model: modelText }];
            } else {
                lastTurn.user += userText;
                lastTurn.model += modelText;
                return newTranscription;
            }
        });
    };
    
    const startSession = async () => {
        setIsConnecting(true);
        setError(null);
        setTranscription([]);
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = mediaStream;

            const { session, context, processor } = await connectLive(mediaStream, onMessage, (e) => {
                console.error('Live session error:', e);
                setError('An error occurred during the session.');
                stopSession();
            });

            sessionRef.current = session;
            audioContextRef.current = context;
            scriptProcessorRef.current = processor;

            setIsSessionActive(true);
        } catch (err) {
            console.error('Failed to start session:', err);
            setError(err instanceof Error ? err.message : 'Could not start microphone.');
        } finally {
            setIsConnecting(false);
        }
    };

    const stopSession = () => {
        if (sessionRef.current) {
            sessionRef.current.close();
            sessionRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        setIsSessionActive(false);
    };

    useEffect(() => {
        return () => {
            stopSession();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="p-6 h-full flex flex-col">
            <div className="mb-4">
                <h1 className="text-2xl font-bold text-white">Live Conversation</h1>
                <p className="text-sm text-gray-400">Speak with Gemini in real-time. Start the session and begin talking.</p>
            </div>

            <div className="mb-4">
                {!isSessionActive ? (
                    <Button onClick={startSession} isLoading={isConnecting} disabled={isConnecting}>
                        Start Session
                    </Button>
                ) : (
                    <Button onClick={stopSession} variant="secondary">
                        Stop Session
                    </Button>
                )}
            </div>
            {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

            <div className="flex-1 bg-gray-950 rounded-lg p-4 overflow-y-auto">
                {transcription.length === 0 && (
                    <div className="flex items-center justify-center h-full text-gray-500">
                        {isSessionActive ? "Listening..." : "Conversation log will appear here."}
                    </div>
                )}
                <div className="space-y-4">
                    {transcription.map((turn, index) => (
                        <div key={index}>
                            <p><strong className="text-blue-400">You:</strong> {turn.user}</p>
                            <p><strong className="text-purple-400">Gemini:</strong> {turn.model}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
