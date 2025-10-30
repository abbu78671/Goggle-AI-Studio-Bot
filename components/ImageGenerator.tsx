
import React, { useState } from 'react';
import { generateImage } from '../services/geminiService';
import { Button } from './common/Button';

type AspectRatio = "1:1" | "16:9" | "9:16" | "4:3" | "3:4";

export const ImageGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    setIsLoading(true);
    setError(null);
    setImageUrl(null);
    try {
      const generatedImageUrl = await generateImage(prompt, aspectRatio);
      setImageUrl(generatedImageUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-white">Image Generator</h1>
        <p className="text-sm text-gray-400">Create high-quality images from text prompts using Imagen 4.</p>
      </div>
      <div className="flex flex-col md:flex-row gap-6 flex-1">
        {/* Controls Panel */}
        <div className="w-full md:w-1/3 space-y-4">
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-1">Prompt</label>
            <textarea
              id="prompt"
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full bg-gray-800 border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500"
              placeholder="e.g., A photorealistic image of a cat wearing a wizard hat"
              disabled={isLoading}
            />
          </div>
          <div>
            <label htmlFor="aspectRatio" className="block text-sm font-medium text-gray-300 mb-1">Aspect Ratio</label>
            <select
              id="aspectRatio"
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
              className="w-full bg-gray-800 border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500 text-white"
              disabled={isLoading}
            >
              <option value="1:1">1:1 (Square)</option>
              <option value="16:9">16:9 (Landscape)</option>
              <option value="9:16">9:16 (Portrait)</option>
              <option value="4:3">4:3 (Standard)</option>
              <option value="3:4">3:4 (Vertical)</option>
            </select>
          </div>
          <Button onClick={handleSubmit} isLoading={isLoading} disabled={!prompt.trim()}>
            Generate
          </Button>
          {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>

        {/* Image Display Panel */}
        <div className="w-full md:w-2/3 bg-gray-950 rounded-lg flex items-center justify-center p-4">
          {isLoading && (
            <div className="text-center">
              <svg className="animate-spin mx-auto h-10 w-10 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <p className="mt-2 text-gray-400">Generating image...</p>
            </div>
          )}
          {!isLoading && imageUrl && (
            <img src={imageUrl} alt="Generated" className="max-w-full max-h-full object-contain rounded-md" />
          )}
          {!isLoading && !imageUrl && (
            <div className="text-center text-gray-500">
              <ImageIcon />
              <p>Your generated image will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
const ImageIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 mx-auto mb-2 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>;
