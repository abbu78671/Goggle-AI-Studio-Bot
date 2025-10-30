
import React, { useState } from 'react';
import { analyzeImage } from '../services/geminiService';
import { Button } from './common/Button';
import { FileUpload } from './common/FileUpload';
import { fileToBase64 } from '../utils/fileUtils';

export const ImageAnalyzer: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (file: File) => {
    setImage({ file, url: URL.createObjectURL(file) });
    setAnalysis(null);
  };

  const handleSubmit = async () => {
    if (!prompt.trim() || !image) return;
    setIsLoading(true);
    setError(null);
    setAnalysis(null);

    try {
      const { file } = image;
      const base64Data = await fileToBase64(file);
      const result = await analyzeImage(prompt, {
        mimeType: file.type,
        data: base64Data,
      });
      setAnalysis(result);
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
        <h1 className="text-2xl font-bold text-white">Image Analyzer</h1>
        <p className="text-sm text-gray-400">Ask questions about an image using Gemini 2.5 Flash.</p>
      </div>
      <div className="flex flex-col md:flex-row gap-6 flex-1 min-h-0">
        <div className="w-full md:w-1/3 flex flex-col space-y-4">
          <FileUpload onFileUpload={handleFileChange} acceptedMimeTypes={['image/jpeg', 'image/png', 'image/webp']} description="Drop image to analyze or" />
          
          <div className="h-48 flex items-center justify-center bg-gray-950 rounded-lg">
            {image ? (
              <img src={image.url} alt="For analysis" className="max-w-full max-h-full object-contain rounded-md" />
            ) : (
              <p className="text-gray-500">Image preview</p>
            )}
          </div>
          
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-1">Question</label>
            <textarea
              id="prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full bg-gray-800 border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500"
              placeholder="e.g., What is in this image?"
              disabled={isLoading || !image}
            />
          </div>
          
          <Button onClick={handleSubmit} isLoading={isLoading} disabled={!prompt.trim() || !image}>
            Analyze Image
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
