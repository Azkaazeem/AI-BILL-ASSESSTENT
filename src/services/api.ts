import { ExtractedBillData } from '../types';

export interface AnalyzeBillResponse {
  success: boolean;
  data: ExtractedBillData;
  error?: string;
}

export interface ChatApiResponse {
  success: boolean;
  reply: string;
  detectedLanguage?: string | null;
  detectedWritingStyle?: string | null;
  error?: string;
}

export async function analyzeBillApi(
  imageBase64: string,
  mimeType: string = 'image/jpeg',
  language: string = 'none',
  writingStyle: string = 'none'
): Promise<ExtractedBillData> {
  const response = await fetch('/api/bill/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64,
      mimeType,
      language,
      writingStyle,
    }),
  });

  const resJson: AnalyzeBillResponse = await response.json();

  if (!response.ok || !resJson.success) {
    throw new Error(resJson.error || 'Failed to analyze bill document');
  }

  return resJson.data;
}

export async function sendChatApi(
  messages: { role: 'user' | 'assistant'; content: string }[],
  billData: ExtractedBillData | null,
  billImageBase64?: string | null,
  billImageMimeType?: string | null,
  language: string = 'none',
  writingStyle: string = 'none'
): Promise<ChatApiResponse> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages,
      billData,
      billImageBase64,
      billImageMimeType,
      language,
      writingStyle,
    }),
  });

  const resJson: ChatApiResponse = await response.json();

  if (!response.ok || !resJson.success) {
    throw new Error(resJson.error || 'Failed to process chat message');
  }

  return resJson;
}

export async function generateSpeechApi(text: string): Promise<string | null> {
  try {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) return null;
    const resJson = await response.json();
    return resJson.audioBase64 ? `data:audio/wav;base64,${resJson.audioBase64}` : null;
  } catch (err) {
    console.warn('TTS request error, will fallback to browser speech synthesis:', err);
    return null;
  }
}
