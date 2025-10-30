import { GoogleGenAI, Modality, Type, GenerateContentResponse, LiveSession, LiveServerMessage } from '@google/genai';
import { fileToBase64 } from '../utils/fileUtils';
import { decode, encode, decodeAudioData, createPcmBlob } from '../utils/audioUtils';

// Helper to get a new AI instance
const getAi = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// Text Generation
export async function generateTextStream(
  prompt: string,
  model: 'gemini-2.5-flash' | 'gemini-2.5-pro' | 'gemini-2.5-flash-lite',
  options: {
    useThinking?: boolean;
    useSearch?: boolean;
    location?: { latitude: number; longitude: number };
  }
) {
  const ai = getAi();
  let config: any = {};
  if (options.useThinking) {
    config.thinkingConfig = { thinkingBudget: 32768 };
  }
  if (options.useSearch) {
    config.tools = [{ googleSearch: {} }];
  }
  
  const response = await ai.models.generateContentStream({
    model,
    contents: prompt,
    config,
  });
  
  async function* stream() {
    for await (const chunk of response) {
      yield {
        text: chunk.text,
        grounding: chunk.candidates?.[0]?.groundingMetadata?.groundingChunks
      };
    }
  }
  return stream();
}

export async function generateText(
    prompt: string,
    model: 'gemini-2.5-flash' | 'gemini-2.5-pro',
    options: {
      useThinking?: boolean;
      useMaps?: boolean;
      location?: { latitude: number; longitude: number };
    }
): Promise<{text: string, grounding?: any[]}> {
    const ai = getAi();
    let config: any = {};
    if (options.useMaps) {
        config.tools = [{ googleMaps: {} }];
        if (options.location) {
            config.toolConfig = { retrievalConfig: { latLng: options.location } };
        }
    }
    const response = await ai.models.generateContent({ model, contents: prompt, config });
    return {
      text: response.text,
      grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks
    };
}


// Image Generation
export async function generateImage(prompt: string, aspectRatio: string): Promise<string> {
  const ai = getAi();
  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt,
    config: {
      numberOfImages: 1,
      outputMimeType: 'image/jpeg',
      aspectRatio,
    },
  });

  const generatedImage = response.generatedImages?.[0];
  if (!generatedImage?.image?.imageBytes) {
    throw new Error('Could not generate an image for the prompt. Please try rephrasing your request.');
  }

  const base64ImageBytes = generatedImage.image.imageBytes;
  return `data:image/jpeg;base64,${base64ImageBytes}`;
}

// Image Editing
export async function editImage(prompt: string, image: { mimeType: string, data: string }): Promise<string> {
  const ai = getAi();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: image.data, mimeType: image.mimeType } },
        { text: prompt },
      ],
    },
    config: { responseModalities: [Modality.IMAGE] },
  });
  const part = response.candidates?.[0]?.content?.parts?.[0];
  if (part?.inlineData) {
    return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
  }
  throw new Error('No image was generated.');
}

// Image Analysis
export async function analyzeImage(prompt: string, image: { mimeType: string, data: string }): Promise<string> {
  const ai = getAi();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [{ inlineData: { data: image.data, mimeType: image.mimeType } }, { text: prompt }] },
  });
  return response.text;
}

// Video Generation
export async function generateVideo(
  prompt: string,
  aspectRatio: '16:9' | '9:16',
  image?: { mimeType: string, data: string }
): Promise<string> {
  // Veo requires a new instance each time to pick up the latest selected key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const payload: any = {
    model: 'veo-3.1-fast-generate-preview',
    prompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio,
    },
  };
  if (image) {
    payload.image = { imageBytes: image.data, mimeType: image.mimeType };
  }
  let operation = await ai.models.generateVideos(payload);

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 10000));
    operation = await ai.operations.getVideosOperation({ operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) {
    throw new Error('Video generation failed to produce a download link.');
  }
  
  const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  if (!response.ok) {
    throw new Error(`Failed to download video: ${response.statusText}`);
  }
  const videoBlob = await response.blob();
  return URL.createObjectURL(videoBlob);
}

// Live Conversation
export async function connectLive(
    mediaStream: MediaStream, 
    onMessageCallback: (user: string, model: string, turnComplete: boolean) => void,
    onErrorCallback: (e: ErrorEvent) => void
): Promise<{session: LiveSession, context: AudioContext, processor: ScriptProcessorNode}> {
    const ai = getAi();
    let currentInputTranscription = '';
    let currentOutputTranscription = '';

    const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const outputNode = outputAudioContext.createGain();
    outputNode.connect(outputAudioContext.destination);
    
    let nextStartTime = 0;
    const sources = new Set<AudioBufferSourceNode>();

    const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
            onopen: () => console.log('Live session opened.'),
            onmessage: async (message: LiveServerMessage) => {
                let userText = '';
                let modelText = '';

                if (message.serverContent?.inputTranscription) {
                    userText = message.serverContent.inputTranscription.text;
                    currentInputTranscription += userText;
                }
                if (message.serverContent?.outputTranscription) {
                    modelText = message.serverContent.outputTranscription.text;
                    currentOutputTranscription += modelText;
                }
                
                const isTurnComplete = !!message.serverContent?.turnComplete;
                if(isTurnComplete) {
                   onMessageCallback(currentInputTranscription, currentOutputTranscription, true);
                   currentInputTranscription = '';
                   currentOutputTranscription = '';
                } else if (userText || modelText) {
                   onMessageCallback(userText, modelText, false);
                }

                const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                if (audioData) {
                    nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime);
                    const audioBuffer = await decodeAudioData(decode(audioData), outputAudioContext, 24000, 1);
                    const source = outputAudioContext.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(outputNode);
                    source.addEventListener('ended', () => sources.delete(source));
                    source.start(nextStartTime);
                    nextStartTime += audioBuffer.duration;
                    sources.add(source);
                }
            },
            onerror: onErrorCallback,
            onclose: () => console.log('Live session closed.'),
        },
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
        }
    });

    const source = inputAudioContext.createMediaStreamSource(mediaStream);
    const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
    scriptProcessor.onaudioprocess = (event) => {
        const inputData = event.inputBuffer.getChannelData(0);
        const pcmBlob = createPcmBlob(inputData);
        sessionPromise.then((session) => session.sendRealtimeInput({ media: pcmBlob }));
    };
    source.connect(scriptProcessor);
    scriptProcessor.connect(inputAudioContext.destination);

    return { session: await sessionPromise, context: inputAudioContext, processor: scriptProcessor };
}

// Audio Transcription
export async function transcribeAudio(audioBlob: Blob): Promise<string> {
    const ai = getAi();
    const base64Data = await fileToBase64(audioBlob);
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [{
                inlineData: {
                    mimeType: audioBlob.type,
                    data: base64Data,
                }
            }, {
                text: "Transcribe this audio."
            }]
        }
    });
    return response.text;
}


// Text-to-Speech
export async function textToSpeech(text: string): Promise<void> {
  const ai = getAi();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-preview-tts',
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error('No audio data received.');
  
  const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
  const source = outputAudioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(outputAudioContext.destination);
  source.start();
}