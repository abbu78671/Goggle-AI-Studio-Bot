
import React, { useState } from 'react';
import { textToSpeech } from '../services/geminiService';
import { Button } from './common/Button';

export const TextToSpeech: React.FC = () => {
  const [text, setText] = useState('Hello! Have a wonderful day!');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      await textToSpeech(text);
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
        <h1 className="text-2xl font-bold text-white">Text-to-Speech</h1>
        <p className="text-sm text-gray-400">Convert text into natural-sounding speech.</p>
      </div>
      <div className="w-full max-w-lg space-y-4">
        <div>
          <label htmlFor="tts-text" className="block text-sm font-medium text-gray-300 mb-1">Text to Synthesize</label>
          <textarea
            id="tts-text"
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full bg-gray-800 border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500"
            placeholder="Enter text to generate audio..."
            disabled={isLoading}
          />
        </div>
        <Button onClick={handleSubmit} isLoading={isLoading} disabled={!text.trim()}>
          Generate and Play Audio
        </Button>
        {error && <p className="text-red-400 text-sm">{error}</p>}
      </div>
    </div>
  );
};
