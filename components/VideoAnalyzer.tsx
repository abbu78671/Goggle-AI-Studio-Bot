
import React, { useState } from 'react';
import { generateText } from '../services/geminiService';
import { Button } from './common/Button';

export const VideoAnalyzer: React.FC = () => {
  const [description, setDescription] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!description.trim()) return;
    setIsLoading(true);
    setError(null);
    setAnalysis(null);

    try {
      const prompt = `Analyze the following video based on its description and identify key information. Video Description: "${description}"`;
      const result = await generateText(prompt, 'gemini-2.5-pro', {});
      setAnalysis(result.text);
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
        <h1 className="text-2xl font-bold text-white">Video Analyzer</h1>
        <p className="text-sm text-gray-400">Analyze videos for key information using Gemini Pro. (Note: This feature analyzes your description of the video, not the video file itself).</p>
      </div>
      <div className="flex flex-col md:flex-row gap-6 flex-1 min-h-0">
        <div className="w-full md:w-1/3 flex flex-col space-y-4">
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-1">Video Description</label>
            <textarea
              id="description"
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-gray-800 border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500"
              placeholder="Describe the video content here. e.g., 'A person is skateboarding down a hill in a sunny park.'"
              disabled={isLoading}
            />
          </div>
          
          <Button onClick={handleSubmit} isLoading={isLoading} disabled={!description.trim()}>
            Analyze Video
          </Button>
          
          {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>

        <div className="w-full md:w-2/3 bg-gray-950 rounded-lg flex flex-col p-4">
          <h3 className="text-lg font-semibold mb-2 text-gray-300">Analysis Result</h3>
          <div className="flex-1 w-full overflow-y-auto">
            {isLoading && <p className="text-gray-400">Analyzing...</p>}
            {!isLoading && analysis && (
              <p className="text-gray-200 whitespace-pre-wrap">{analysis}</p>
            )}
            {!isLoading && !analysis && (
              <p className="text-gray-500">Analysis will appear here.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
