
import React, { useState, useEffect, useCallback } from 'react';
import { generateVideo } from '../services/geminiService';
import { Button } from './common/Button';
import { FileUpload } from './common/FileUpload';
import { fileToBase64 } from '../utils/fileUtils';

type AspectRatio = "16:9" | "9:16";
type GenerationMode = "text-to-video" | "image-to-video";

const loadingMessages = [
  "Warming up the digital film crew...",
  "Rendering pixels into motion...",
  "Choreographing digital actors...",
  "This can take a few minutes, please wait...",
  "Applying special effects...",
  "Finalizing the director's cut...",
];

export const VideoGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [mode, setMode] = useState<GenerationMode>('text-to-video');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiKeySelected, setApiKeySelected] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(loadingMessages[0]);
  
  const checkApiKey = useCallback(async () => {
    if(window.aistudio && await window.aistudio.hasSelectedApiKey()) {
        setApiKeySelected(true);
    } else {
        setApiKeySelected(false);
    }
  }, []);
  
  useEffect(() => {
      checkApiKey();
  }, [checkApiKey]);

  useEffect(() => {
    let interval: number;
    if (isLoading) {
      interval = window.setInterval(() => {
        setLoadingMessage(prev => {
          const currentIndex = loadingMessages.indexOf(prev);
          return loadingMessages[(currentIndex + 1) % loadingMessages.length];
        });
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleSelectKey = async () => {
    try {
        await window.aistudio.openSelectKey();
        // Assume success after dialog opens to avoid race condition
        setApiKeySelected(true); 
    } catch(e) {
        console.error("Error opening API key selection", e);
        setError("Could not open API key selection dialog.");
    }
  };

  const handleFileChange = (file: File) => {
    setImage({ file, url: URL.createObjectURL(file) });
  };

  const handleSubmit = async () => {
    if ((mode === 'text-to-video' && !prompt.trim()) || (mode === 'image-to-video' && !image)) return;
    
    setIsLoading(true);
    setError(null);
    setVideoUrl(null);
    setLoadingMessage(loadingMessages[0]);

    try {
      let imagePayload: { mimeType: string, data: string } | undefined;
      if (mode === 'image-to-video' && image) {
        const base64Data = await fileToBase64(image.file);
        imagePayload = { mimeType: image.file.type, data: base64Data };
      }
      
      const generatedVideoUrl = await generateVideo(prompt, aspectRatio, imagePayload);
      setVideoUrl(generatedVideoUrl);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(errorMessage);
      if (errorMessage.includes("Requested entity was not found")) {
          setError("API Key not found or invalid. Please select a valid key.");
          setApiKeySelected(false);
      }
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!apiKeySelected) {
    return (
        <div className="p-6 h-full flex flex-col items-center justify-center text-center">
            <h1 className="text-2xl font-bold text-white mb-2">API Key Required for Veo</h1>
            <p className="text-gray-400 mb-4 max-w-md">Video generation with Veo requires a project with billing enabled. Please select an API key to proceed.</p>
            <p className="text-sm text-gray-500 mb-6">Learn more about <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">billing</a>.</p>
            <Button onClick={handleSelectKey}>Select API Key</Button>
            {error && <p className="text-red-400 text-sm mt-4">{error}</p>}
        </div>
    );
  }

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-white">Video Generator</h1>
        <p className="text-sm text-gray-400">Create videos from text or images using Veo.</p>
      </div>
      <div className="flex flex-col md:flex-row gap-6 flex-1">
        {/* Controls Panel */}
        <div className="w-full md:w-1/3 space-y-4">
          <div className="flex bg-gray-800 rounded-lg p-1">
            <button onClick={() => setMode('text-to-video')} className={`w-1/2 py-2 rounded-md text-sm font-medium transition ${mode === 'text-to-video' ? 'bg-blue-600' : 'hover:bg-gray-700'}`}>Text-to-Video</button>
            <button onClick={() => setMode('image-to-video')} className={`w-1/2 py-2 rounded-md text-sm font-medium transition ${mode === 'image-to-video' ? 'bg-blue-600' : 'hover:bg-gray-700'}`}>Image-to-Video</button>
          </div>
          
          {mode === 'image-to-video' && (
             <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Starting Image</label>
                <FileUpload onFileUpload={handleFileChange} acceptedMimeTypes={['image/jpeg', 'image/png']} description="Drop starting image or" />
                 {image && <img src={image.url} alt="Preview" className="mt-2 rounded-md max-h-24" />}
             </div>
          )}

          <div>
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-1">Prompt {mode === 'image-to-video' && '(optional)'}</label>
            <textarea id="prompt" rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full bg-gray-800 border-gray-600 rounded-md" placeholder="e.g., A futuristic city with flying cars" disabled={isLoading} />
          </div>
          
          <div>
            <label htmlFor="aspectRatio" className="block text-sm font-medium text-gray-300 mb-1">Aspect Ratio</label>
            <select id="aspectRatio" value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as AspectRatio)} className="w-full bg-gray-800 border-gray-600 rounded-md" disabled={isLoading}>
              <option value="16:9">16:9 (Landscape)</option>
              <option value="9:16">9:16 (Portrait)</option>
            </select>
          </div>

          <Button onClick={handleSubmit} isLoading={isLoading} disabled={(mode === 'text-to-video' && !prompt.trim()) || (mode === 'image-to-video' && !image)}>
            Generate Video
          </Button>
          {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>

        {/* Video Display Panel */}
        <div className="w-full md:w-2/3 bg-gray-950 rounded-lg flex items-center justify-center p-4">
          {isLoading && (
            <div className="text-center">
              <svg className="animate-spin mx-auto h-10 w-10 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
              <p className="mt-4 text-gray-300 font-semibold">{loadingMessage}</p>
            </div>
          )}
          {!isLoading && videoUrl && (
            <video src={videoUrl} controls autoPlay loop className="max-w-full max-h-full rounded-md" />
          )}
          {!isLoading && !videoUrl && (
            <div className="text-center text-gray-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 mx-auto mb-2 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9A2.25 2.25 0 004.5 18.75z" /></svg>
                <p>Your generated video will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
