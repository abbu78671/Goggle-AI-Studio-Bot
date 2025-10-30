
import React, { useState } from 'react';
import { editImage } from '../services/geminiService';
import { Button } from './common/Button';
import { FileUpload } from './common/FileUpload';
import { fileToBase64 } from '../utils/fileUtils';

export const ImageEditor: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [originalImage, setOriginalImage] = useState<{ file: File; url: string } | null>(null);
  const [editedImageUrl, setEditedImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (file: File) => {
    setOriginalImage({ file, url: URL.createObjectURL(file) });
    setEditedImageUrl(null);
  };

  const handleSubmit = async () => {
    if (!prompt.trim() || !originalImage) return;
    setIsLoading(true);
    setError(null);
    setEditedImageUrl(null);

    try {
      const { file } = originalImage;
      const base64Data = await fileToBase64(file);
      const generatedImageUrl = await editImage(prompt, {
        mimeType: file.type,
        data: base64Data,
      });
      setEditedImageUrl(generatedImageUrl);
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
        <h1 className="text-2xl font-bold text-white">Image Editor</h1>
        <p className="text-sm text-gray-400">Edit an image with a text prompt using Gemini 2.5 Flash Image.</p>
      </div>
      <div className="flex flex-col md:flex-row gap-6 flex-1 min-h-0">
        <div className="w-full md:w-1/3 flex flex-col space-y-4">
          <FileUpload onFileUpload={handleFileChange} acceptedMimeTypes={['image/jpeg', 'image/png', 'image/webp']} description="Drop image here or" />
          
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-1">Edit Instruction</label>
            <textarea
              id="prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full bg-gray-800 border-gray-600 rounded-md focus:ring-blue-500 focus:border-blue-500 text-white placeholder-gray-500"
              placeholder="e.g., Add a retro filter"
              disabled={isLoading || !originalImage}
            />
          </div>

          <Button onClick={handleSubmit} isLoading={isLoading} disabled={!prompt.trim() || !originalImage}>
            Apply Edit
          </Button>

          {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>

        <div className="w-full md:w-2/3 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-950 rounded-lg flex flex-col items-center justify-center p-4">
            <h3 className="text-lg font-semibold mb-2 text-gray-300">Original</h3>
            <div className="flex-1 w-full flex items-center justify-center">
              {originalImage ? (
                <img src={originalImage.url} alt="Original" className="max-w-full max-h-full object-contain rounded-md" />
              ) : (
                <p className="text-gray-500">Upload an image to start</p>
              )}
            </div>
          </div>
          <div className="bg-gray-950 rounded-lg flex flex-col items-center justify-center p-4">
            <h3 className="text-lg font-semibold mb-2 text-gray-300">Edited</h3>
            <div className="flex-1 w-full flex items-center justify-center">
              {isLoading && <div className="text-gray-400">Editing...</div>}
              {!isLoading && editedImageUrl && (
                <img src={editedImageUrl} alt="Edited" className="max-w-full max-h-full object-contain rounded-md" />
              )}
              {!isLoading && !editedImageUrl && <p className="text-gray-500">Result will appear here</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
