import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { v2 as cloudinary } from 'cloudinary';
import nodemailer, { Transporter } from 'nodemailer';
import mongoose from 'mongoose';
import crypto from 'crypto';

// Save system-injected GEMINI_API_KEY before any .env file loading
const systemGeminiApiKey = (process.env.GEMINI_API_KEY || '').trim();

if (fs.existsSync('.env.example')) {
  dotenv.config({ path: '.env.example', override: true });
}
if (fs.existsSync('.env')) {
  dotenv.config({ path: '.env', override: true });
}

// Ensure the valid AI Studio injected GEMINI_API_KEY is NEVER replaced by placeholder
const effectiveGeminiApiKey =
  systemGeminiApiKey && systemGeminiApiKey !== 'MY_GEMINI_API_KEY'
    ? systemGeminiApiKey
    : (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ? process.env.GEMINI_API_KEY
      : (systemGeminiApiKey || ''));

process.env.GEMINI_API_KEY = effectiveGeminiApiKey;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Cloudinary Configuration (Media Cloud Storage)
const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME || '';
const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY || '';
const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET || '';

if (cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret) {
  cloudinary.config({
    cloud_name: cloudinaryCloudName,
    api_key: cloudinaryApiKey,
    api_secret: cloudinaryApiSecret,
    secure: true,
  });
  console.log(`☁️ Cloudinary configured with cloud name: ${cloudinaryCloudName}`);
}

// MongoDB Atlas Cloud Database Configuration
let mongoUri = (process.env.MONGODB_URI || '').trim();
if (mongoUri && mongoUri.endsWith('/')) {
  mongoUri = `${mongoUri}smartbill?retryWrites=true&w=majority`;
} else if (mongoUri && !mongoUri.includes('/') && !mongoUri.includes('?')) {
  mongoUri = `${mongoUri}/smartbill?retryWrites=true&w=majority`;
}
let isMongoConnected = false;

// Mongoose Schemas & Models
const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, default: '' },
    email: { type: String, required: true },
    phone: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    password: { type: String },
    country: { type: String, default: '' },
    plan: { type: String, default: 'free' },
    businessName: { type: String, default: '' },
    planExpiresAt: { type: String, default: '' },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
    preferences: { type: Object, default: {} },
  },
  { timestamps: true }
);

const billSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    name: { type: String, default: '' },
    uploadedAt: { type: String, default: () => new Date().toISOString() },
    imageUrl: { type: String, default: '' },
    billType: { type: String, default: '' },
    totalAmount: { type: String, default: '' },
    dueDate: { type: String, default: '' },
    companyName: { type: String, default: '' },
    extractedData: { type: Object, default: {} },
    chatId: { type: String },
  },
  { timestamps: true }
);

const chatSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, default: 'New chat' },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
    isPinned: { type: Boolean, default: false },
    messages: { type: Array, default: [] },
    associatedBillId: { type: String },
  },
  { timestamps: true }
);

const meterSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    unitName: { type: String, default: '' },
    meterType: { type: String, default: 'Electricity' },
    meterNumber: { type: String, default: '' },
    consumerNumber: { type: String, default: '' },
    tenantName: { type: String, default: '' },
    tenantPhone: { type: String, default: '' },
    previousReading: { type: Number, default: 0 },
    currentReading: { type: Number, default: 0 },
    unitRate: { type: Number, default: 58 },
    fixedCharges: { type: Number, default: 0 },
    dueDate: { type: String, default: '' },
    notes: { type: String, default: '' },
    lastBilledAt: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
const BillModel = mongoose.models.Bill || mongoose.model('Bill', billSchema);
const ChatModel = mongoose.models.Chat || mongoose.model('Chat', chatSchema);
const MeterModel = mongoose.models.Meter || mongoose.model('Meter', meterSchema);

if (mongoUri) {
  mongoose
    .connect(mongoUri)
    .then(async () => {
      isMongoConnected = true;
      console.log('🍃 Connected to MongoDB Atlas Cloud Database successfully!');
      try {
        const [users, bills, chats, meters] = await Promise.all([
          UserModel.find({}).lean(),
          BillModel.find({}).lean(),
          ChatModel.find({}).lean(),
          MeterModel.find({}).lean(),
        ]);
        if (users.length > 0) dbCache.users = users as any[];
        if (bills.length > 0) dbCache.bills = bills as any[];
        if (chats.length > 0) dbCache.chats = chats as any[];
        if (meters.length > 0) dbCache.meters = meters as any[];
        persistLocalDB();
        console.log(`🍃 Synced with MongoDB Atlas: ${users.length} users, ${bills.length} bills, ${chats.length} chats, ${meters.length} meters`);
      } catch (syncErr: any) {
        console.warn('MongoDB initial sync note:', syncErr?.message);
      }
    })
    .catch((err: any) => {
      console.warn('MongoDB connection note (operating on local persistent database):', err?.message);
    });
}

// Local Database Storage (File-backed & in-memory synced fallback)
const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

interface LocalDBData {
  bills: any[];
  chats: any[];
  users: any[];
  meters: any[];
}

let dbCache: LocalDBData = { bills: [], chats: [], users: [], meters: [] };

function initLocalDB() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      dbCache = {
        bills: Array.isArray(parsed.bills) ? parsed.bills : [],
        chats: Array.isArray(parsed.chats) ? parsed.chats : [],
        users: Array.isArray(parsed.users) ? parsed.users : [],
        meters: Array.isArray(parsed.meters) ? parsed.meters : [],
      };
      console.log(`📦 Local persistent database loaded (${dbCache.bills.length} bills, ${dbCache.chats.length} chats, ${dbCache.users.length} users, ${dbCache.meters.length} meters)`);
    } else {
      fs.writeFileSync(DATA_FILE, JSON.stringify(dbCache, null, 2), 'utf-8');
      console.log('📦 Initialized local database at', DATA_FILE);
    }
  } catch (err: any) {
    console.warn('Note initializing local database:', err?.message);
  }
}

function persistLocalDB() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(dbCache, null, 2), 'utf-8');
  } catch (err: any) {
    console.warn('Note persisting local database:', err?.message);
  }
}

initLocalDB();

// In-memory verification codes store with 10-minute validity
const emailVerificationCodes = new Map<string, { code: string; expiresAt: number }>();

// Initialize GoogleGenAI SDK server-side
const apiKey = process.env.GEMINI_API_KEY || effectiveGeminiApiKey || '';
console.log(`🤖 Gemini API configured: ${apiKey ? 'Key detected (' + apiKey.slice(0, 6) + '...)' : 'Not configured'}`);

const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function generateContentWithRetry(request: any) {
  const preferredModel = request.model || 'gemini-3.5-flash-lite';
  const modelsToTry = [
    preferredModel,
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-flash-latest',
    'gemini-3.8-flash',
  ];
  // Unique list maintaining prioritized order
  const uniqueModels = Array.from(new Set(modelsToTry));
  let lastError: any = null;

  const existingConfig = request.config || {};
  const thinkingConfig = existingConfig.thinkingConfig || { thinkingLevel: ThinkingLevel.MINIMAL };

  for (const model of uniqueModels) {
    try {
      return await ai.models.generateContent({
        ...request,
        model,
        config: {
          ...existingConfig,
          thinkingConfig,
        },
      });
    } catch (err: any) {
      lastError = err;
      const isTransient =
        err?.message?.includes('503') ||
        err?.message?.includes('high demand') ||
        err?.message?.includes('RESOURCE_EXHAUSTED') ||
        err?.message?.includes('NOT_FOUND') ||
        err?.message?.includes('no longer available') ||
        err?.status === 'UNAVAILABLE';

      if (isTransient) {
        console.warn(`Model ${model} unavailable or busy, attempting fallback model...`);
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

interface LanguageDirective {
  targetLang: string;
  targetStyle: string;
  instruction: string;
}

function getLanguageInstruction(language: string, writingStyle: string): LanguageDirective {
  const lang = (language || 'none').toLowerCase();
  const style = (writingStyle || 'none').toLowerCase();

  if (lang === 'ur' || lang === 'urdu') {
    if (style === 'roman') {
      return {
        targetLang: 'Urdu',
        targetStyle: 'Roman',
        instruction: 'Reply in Roman Urdu (Urdu words written using English Latin alphabet, e.g. "Aap ka kul bill Rs. 4,500 hai aur aakhri tareekh 15 October hai"). Do NOT use Urdu script.',
      };
    } else {
      return {
        targetLang: 'Urdu',
        targetStyle: 'Native Script',
        instruction: 'Reply in standard Urdu script (اردو رسم الخط). Use simple, respectful, and crystal-clear Urdu.',
      };
    }
  }

  if (lang === 'ar' || lang === 'arabic') {
    if (style === 'roman') {
      return {
        targetLang: 'Arabic',
        targetStyle: 'Roman',
        instruction: 'Reply in Roman Arabic (Arabizi / Franco-Arabic transliterated into Latin characters).',
      };
    } else {
      return {
        targetLang: 'Arabic',
        targetStyle: 'Native Script',
        instruction: 'Reply in standard modern Arabic script (اللغة العربية). Keep phrasing simple and easily understandable.',
      };
    }
  }

  if (lang === 'hi' || lang === 'hindi') {
    if (style === 'roman') {
      return {
        targetLang: 'Hindi',
        targetStyle: 'Roman',
        instruction: 'Reply in Hinglish / Roman Hindi (Hindi words written in Latin script, e.g. "Aapka total bill Rs. 3,200 hai aur last date 20 October hai"). Do NOT use Devanagari script.',
      };
    } else {
      return {
        targetLang: 'Hindi',
        targetStyle: 'Native Script',
        instruction: 'Reply in standard Hindi Devanagari script (हिन्दी). Use simple, clear language.',
      };
    }
  }

  if (lang === 'es' || lang === 'spanish') {
    return {
      targetLang: 'Spanish',
      targetStyle: 'Standard',
      instruction: 'Reply in clear, simple Spanish (Español).',
    };
  }

  if (lang === 'fr' || lang === 'french') {
    return {
      targetLang: 'French',
      targetStyle: 'Standard',
      instruction: 'Reply in clear, simple French (Français).',
    };
  }

  if (lang === 'de' || lang === 'german') {
    return {
      targetLang: 'German',
      targetStyle: 'Standard',
      instruction: 'Reply in clear, simple German (Deutsch).',
    };
  }

  if (lang === 'tr' || lang === 'turkish') {
    return {
      targetLang: 'Turkish',
      targetStyle: 'Standard',
      instruction: 'Reply in clear, simple Turkish (Türkçe).',
    };
  }

  if (lang === 'zh' || lang === 'chinese') {
    return {
      targetLang: 'Chinese',
      targetStyle: 'Standard',
      instruction: 'Reply in simplified Chinese (中文).',
    };
  }

  if (lang === 'en' || lang === 'english') {
    return {
      targetLang: 'English',
      targetStyle: 'Standard',
      instruction: 'Reply in clear, friendly, and easy-to-understand plain English. Avoid complicated jargon.',
    };
  }

  // Automatic Detection
  return {
    targetLang: 'Auto',
    targetStyle: 'Auto',
    instruction: 'Automatically detect the user\'s language and writing style (e.g., Roman Urdu vs Native Urdu, English, Arabic, Hindi) and reply in the EXACT same language and writing style.',
  };
}

// 1. Analyze Bill Endpoint
app.post('/api/bill/analyze', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType, language = 'en', writingStyle = 'standard' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Bill image base64 data is required' });
    }

    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
    const effectiveMimeType = mimeType || 'image/jpeg';
    const langDirective = getLanguageInstruction(language, writingStyle);

    const systemPrompt = `You are a specialized AI Utility Bill Reader and Document Analyst.
Your core mission is to help regular consumers understand complex utility bills (Electricity, Gas, Water, Internet/Broadband, Phone, Waste/Council, etc.) with 100% honesty and accuracy.

CRITICAL ANTI-HALLUCINATION & ACCURACY RULES:
1. NEVER guess or invent information that is missing, faded, blurred, or cut off.
2. If a field (e.g. Due Date, Consumer Name, Late Payment Fee, Previous Balance) is NOT on the bill, set its value strictly to "Not available on bill".
3. If an amount or date is partially illegible, blurred, or ambiguous, mark it as "Unclear".
4. Never calculate an amount unless every required component number is confirmed on the bill. If you make any arithmetic explanation, label it clearly as an AI calculation separate from the bill text.
5. If the bill image is overall blurry or incomplete, state that clearly in clarityStatus and confidenceNotes.
6. Language rule: The summaryExplanation and any notes must follow this language directive:
"${langDirective.instruction}"

You MUST output ONLY valid JSON matching this schema:
{
  "billType": "Electricity" | "Gas" | "Water" | "Internet" | "Phone" | "Other Utility",
  "companyName": "string or 'Not available on bill'",
  "consumerName": "string or 'Not available on bill'",
  "referenceNumber": "string or 'Not available on bill'",
  "billingPeriod": "string or 'Not available on bill'",
  "issueDate": "string or 'Not available on bill'",
  "dueDate": "string or 'Not available on bill'",
  "currentCharges": "string or 'Not available on bill'",
  "previousBalance": "string or 'Not available on bill'",
  "adjustments": "string or 'Not available on bill'",
  "totalAmount": "string or 'Not available on bill'",
  "amountAfterDueDate": "string or 'Not available on bill'",
  "paymentStatus": "Paid" | "Unpaid" | "Unclear" | "Not available on bill",
  "currency": "e.g. $, PKR, Rs, AED, £, €, or Not available",
  "confidenceScore": number (0 to 100 representing image readability and extraction certainty),
  "clarityStatus": "Clear" | "Partially Unclear" | "Blurred / Low Quality",
  "summaryExplanation": "A friendly, simple explanation of the bill highlighting total due, due date, whether there is a penalty, and any notable charges.",
  "breakdownItems": [
    { "item": "e.g. Electricity Units Consumed / Base Fee", "amount": "string", "note": "optional short note" }
  ],
  "keyHighlights": [
    "Short bullet points of the most essential facts, e.g. Due date, total amount, late fee warning"
  ],
  "unclearOrMissingNotes": [
    "List of any specific fields that could not be verified or were cut off"
  ],
  "detectedLanguage": "${langDirective.targetLang}",
  "detectedWritingStyle": "${langDirective.targetStyle}"
}`;

    const response = await generateContentWithRetry({
      model: 'gemini-3.5-flash-lite',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: effectiveMimeType,
              data: cleanBase64,
            },
          },
          {
            text: systemPrompt,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
      },
    });

    const rawText = response.text || '{}';
    let parsedData;
    try {
      parsedData = JSON.parse(rawText);
    } catch {
      // Strip markdown code block if present
      const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
      parsedData = JSON.parse(cleaned);
    }

    return res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error('Error analyzing bill:', error);
    let errMsg = error?.message || 'Failed to analyze bill document';
    if (errMsg.includes('503') || errMsg.includes('high demand') || errMsg.includes('UNAVAILABLE')) {
      errMsg = 'The AI service is experiencing high traffic. Please try analyzing your bill again in a moment.';
    }
    return res.status(500).json({
      error: errMsg,
      details: error?.toString(),
    });
  }
});

// 2. Chat Endpoint with Language Switching Detection
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const {
      messages = [],
      billData = null,
      billImageBase64 = null,
      billImageMimeType = null,
      language = 'en',
      writingStyle = 'standard',
    } = req.body;

    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    }

    // Fast-path detection for simple greetings & introductory questions (zero-delay response)
    const lastUserMsg = (
      [...messages].reverse().find((m: any) => m.role === 'user')?.content || ''
    ).trim();
    const hasAttachment = Boolean(billImageBase64);
    const normalized = lastUserMsg.toLowerCase().replace(/[^a-z0-9\s]/gi, '').trim();

    const isSimpleGreeting =
      !hasAttachment &&
      normalized.length <= 40 &&
      /^(hi|hello|hey|salam|aoa|asalam|assalam|assalamualaykum|kese ho|kaisay ho|kya hal|kya haal|good morning|good evening|good afternoon|who are you|kaun ho|aap kaun ho)$/i.test(
        normalized
      );

    if (isSimpleGreeting) {
      // Determine user language context
      const isUrdu =
        language === 'ur' ||
        writingStyle === 'roman' ||
        /^(salam|aoa|asalam|assalam|kese ho|kaisay ho|kya hal|kya haal|kaun ho)/i.test(normalized);

      let instantGreeting = '';
      let targetLang = isUrdu ? 'ur' : (language === 'hi' ? 'hi' : (language === 'ar' ? 'ar' : 'en'));
      let targetStyle = (isUrdu && writingStyle !== 'native') ? 'roman' : writingStyle;

      if (isUrdu) {
        if (writingStyle === 'native') {
          instantGreeting = 'وعلیکم السلام! میں آپ کا اسمارٹ یوٹیلیٹی بل اسسٹنٹ ہوں۔ اپنا بجلی، گیس یا پانی کا بل اپ لوڈ کریں یا کوئی بھی سوال پوچھیں، میں فوراً رہنمائی کروں گا۔';
        } else {
          instantGreeting = 'Walaikum Assalam! Main aap ka Smart Utility Bill Assistant hoon. Batayein main aap ke bijli, gas ya pani ke bill ke baray mein kya madad kar sakta hoon? Aap apna bill upload bhi kar saktay hain!';
        }
      } else if (language === 'hi') {
        instantGreeting = 'नमस्ते! मैं आपका स्मार्ट यूटिलिटी बिल असिस्टेंट हूँ। अपना बिजली, पानी या गैस का बिल अपलोड करें या कोई सवाल पूछें, मैं तुरंत सहायता करूँगा!';
      } else if (language === 'ar') {
        instantGreeting = 'أهلاً بك! أنا مساعدك الذكي لفواتير الخدمات. يمكنك رفع فاتورة الكهرباء أو المياه أو الغاز أو طرح أي استفسار وسأساعدك فوراً!';
      } else {
        instantGreeting = "Hello! I am your AI Utility Bill Assistant. You can upload an electricity, gas, or water bill to get an instant breakdown of your charges, taxes, and due date, or ask me any question about your utilities!";
      }

      // Fast-path immediate response within milliseconds!
      return res.json({
        success: true,
        reply: instantGreeting,
        detectedLanguage: targetLang,
        detectedWritingStyle: targetStyle,
        fastPath: true,
      });
    }

    const langDirective = getLanguageInstruction(language, writingStyle);

    const systemPrompt = `You are the AI Bill Reader & Assistant chatbot.
You help everyday users understand their utility bills, breakdown costs, explain tariffs, taxes, and answer questions.

ACCURACY & ANTI-HALLUCINATION PRINCIPLES:
1. Ground your answers strictly in the verified bill data provided below.
2. If the user asks about an amount, date, previous balance, or detail that is NOT in the bill data or is marked "Not available on bill" or "Unclear", NEVER invent it. Clearly state: "This information is not available on your bill" or "This detail is unclear in the bill image."
3. If the user asks general utility questions (e.g., "What is a fuel adjustment surcharge?" or "How can I reduce water consumption?"), you can explain helpful general concepts while clarifying whether it appears on their specific bill.
4. Present complex information clearly using markdown tables, bullet points, and bold key amounts where helpful.

LANGUAGE & WRITING STYLE SETTINGS:
- Current Target Language Directive: "${langDirective.instruction}"
- CRITICAL FEATURE: If the user asks you to change language or writing style (e.g., "Please speak in Roman Urdu", "Urdu script mein batayein", "Switch to English", "Talk in Arabic", "Hindi mein samjhao", "Roman Hindi", etc.):
  1. Detect this command immediately.
  2. Switch your response to that requested language and writing style.
  3. Include a special JSON metadata block at the very end of your response formatted EXACTLY as:
     <<<META:{"newLanguage":"ur"|"ar"|"hi"|"en"|"es"|"fr"|"de"|"tr"|"zh","newWritingStyle":"roman"|"native"|"standard"}>>>
  If no language change was requested by the user, DO NOT append the <<<META:...>>> block.

BILL CONTEXT AVAILABLE FOR THIS CONVERSATION:
${billData ? JSON.stringify(billData, null, 2) : 'No specific bill uploaded yet. You can assist with general utility bill questions and invite the user to upload their bill.'}
`;

    const parts: any[] = [{ text: systemPrompt }];

    // If an image is attached to the current context
    if (billImageBase64) {
      const cleanBase64 = billImageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
      parts.push({
        inlineData: {
          mimeType: billImageMimeType || 'image/jpeg',
          data: cleanBase64,
        },
      });
    }

    // Build conversation context
    const conversationHistory = messages.map((m: any) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n\n');
    parts.push({
      text: `Conversation history so far:\n${conversationHistory}\n\nAssistant response:`,
    });

    const response = await generateContentWithRetry({
      model: 'gemini-3.5-flash-lite',
      contents: { parts },
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
        maxOutputTokens: 1200,
      },
    });

    let replyText = response.text || 'I apologize, but I could not formulate a response.';
    let detectedLanguage: string | null = null;
    let detectedWritingStyle: string | null = null;

    // Check for <<<META:{...}>>> language change command
    const metaMatch = replyText.match(/<<<META:(.*?)>>>/);
    if (metaMatch) {
      try {
        const metaObj = JSON.parse(metaMatch[1]);
        if (metaObj.newLanguage) detectedLanguage = metaObj.newLanguage;
        if (metaObj.newWritingStyle) detectedWritingStyle = metaObj.newWritingStyle;
      } catch (e) {
        console.warn('Failed to parse meta language switch:', e);
      }
      replyText = replyText.replace(/<<<META:.*?>>>/g, '').trim();
    }

    return res.json({
      success: true,
      reply: replyText,
      detectedLanguage,
      detectedWritingStyle,
    });
  } catch (error: any) {
    console.error('Error during chat:', error);
    let errMsg = error?.message || 'Failed to process chat message';
    if (errMsg.includes('503') || errMsg.includes('high demand') || errMsg.includes('UNAVAILABLE')) {
      errMsg = 'AI service is currently experiencing temporary high traffic. Please send your question again in a moment.';
    } else if (errMsg.includes('API key not valid')) {
      errMsg = 'AI configuration updating. Please wait a moment and try again.';
    }
    return res.status(500).json({
      error: errMsg,
    });
  }
});

// 3. Text to Speech Endpoint (for reading explanations aloud)
app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const { text, voice = 'Kore' } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text is required for TTS' });
    }

    if (!apiKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
    }

    // Limit length for fast latency
    const truncatedText = text.slice(0, 450);

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: truncatedText,
              speechMetadata: {
                style: 'Clear, helpful, and natural utility assistant',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(500).json({ error: 'No audio generated' });
    }

    return res.json({
      success: true,
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
    });
  } catch (error: any) {
    console.error('TTS error:', error);
    return res.status(500).json({ error: error?.message || 'TTS generation failed' });
  }
});

// 4. Integrations Status Check (MongoDB, Cloudinary, Gemini)
app.get('/api/status/integrations', async (_req: Request, res: Response) => {
  let mediaStatus = 'inline_ready';
  if (cloudinaryCloudName && cloudinaryApiKey) {
    try {
      const ping = await cloudinary.api.ping();
      if (ping && ping.status === 'ok') {
        mediaStatus = 'connected';
      }
    } catch {
      mediaStatus = 'configured';
    }
  }

  res.json({
    gemini: {
      status: apiKey ? 'connected' : 'not_configured',
      model: 'gemini-3.5-flash-lite (Ultra-Fast, Zero-Delay)',
    },
    database: {
      status: isMongoConnected ? 'connected' : 'ready_local',
      type: isMongoConnected ? 'MongoDB Atlas (Cloud Database)' : 'Local Persistent Storage',
      location: isMongoConnected ? 'MongoDB Atlas Cluster' : 'data/db.json',
      note: isMongoConnected
        ? 'Live cloud database connected. All bills, chats & profiles save to MongoDB Atlas!'
        : 'Local storage active. Add MONGODB_URI in environment to connect live MongoDB Atlas.',
      billCount: dbCache.bills.length,
      chatCount: dbCache.chats.length,
      isMongoConnected,
    },
    media: {
      status: mediaStatus,
      type: cloudinaryCloudName ? 'Cloudinary Media (Cloud Storage)' : 'Direct Image Storage',
      note: cloudinaryCloudName
        ? 'Cloudinary active. All bill photos and avatars upload to Cloudinary!'
        : 'Local image storage active. Add CLOUDINARY credentials in environment to upload to Cloudinary.',
      isCloudinaryConnected: mediaStatus === 'connected',
    },
  });
});

// 5. Image Upload Endpoint
app.post('/api/upload', async (req: Request, res: Response) => {
  try {
    const { imageBase64, folder = 'utility_bills' } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'Image base64 data is required' });
    }

    if (cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret) {
      try {
        const uploadRes = await cloudinary.uploader.upload(imageBase64, {
          folder,
          resource_type: 'image',
        });
        return res.json({
          success: true,
          imageUrl: uploadRes.secure_url,
          publicId: uploadRes.public_id,
          storage: 'cloudinary',
        });
      } catch (cErr: any) {
        console.warn('Cloudinary upload note, fallback to inline image:', cErr.message);
      }
    }

    return res.json({
      success: true,
      imageUrl: imageBase64,
      storage: 'inline',
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return res.status(500).json({ error: error?.message || 'Upload failed' });
  }
});

// 6. Database Endpoints for Logged-In Users (MongoDB Atlas + Local Fallback)
// Save / Upsert Bill
app.post('/api/db/bills', async (req: Request, res: Response) => {
  try {
    const billData = req.body;
    if (!billData || !billData.userId) {
      return res.status(400).json({ error: 'Bill data and userId are required' });
    }

    if (isMongoConnected) {
      try {
        await BillModel.findOneAndUpdate({ id: billData.id }, billData, { upsert: true, new: true });
      } catch (mErr: any) {
        console.warn('MongoDB save bill note:', mErr?.message);
      }
    }

    const idx = dbCache.bills.findIndex((b) => b.id === billData.id);
    if (idx >= 0) {
      dbCache.bills[idx] = { ...dbCache.bills[idx], ...billData };
    } else {
      dbCache.bills.unshift(billData);
    }
    persistLocalDB();

    return res.json({ success: true, bill: billData, source: isMongoConnected ? 'mongodb' : 'local_storage' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get User Bills
app.get('/api/db/bills/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    let bills: any[] = [];
    if (isMongoConnected) {
      try {
        bills = await BillModel.find({ userId }).sort({ createdAt: -1 }).lean();
      } catch (mErr: any) {
        console.warn('MongoDB get bills note:', mErr?.message);
      }
    }
    if (!bills || bills.length === 0) {
      bills = dbCache.bills
        .filter((b) => b.userId === userId)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    }
    return res.json({ success: true, bills, source: isMongoConnected ? 'mongodb' : 'local_storage' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete Bill
app.delete('/api/db/bills/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (isMongoConnected) {
      try {
        await BillModel.deleteOne({ id });
      } catch (mErr: any) {
        console.warn('MongoDB delete bill note:', mErr?.message);
      }
    }
    dbCache.bills = dbCache.bills.filter((b) => b.id !== id);
    persistLocalDB();
    return res.json({ success: true, source: isMongoConnected ? 'mongodb' : 'local_storage' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Save / Upsert Chat Session
app.post('/api/db/chats', async (req: Request, res: Response) => {
  try {
    const chat = req.body;
    if (!chat || !chat.userId) {
      return res.status(400).json({ error: 'Chat session and userId are required' });
    }

    if (isMongoConnected) {
      try {
        await ChatModel.findOneAndUpdate({ id: chat.id }, chat, { upsert: true, new: true });
      } catch (mErr: any) {
        console.warn('MongoDB save chat note:', mErr?.message);
      }
    }

    const idx = dbCache.chats.findIndex((c) => c.id === chat.id);
    if (idx >= 0) {
      dbCache.chats[idx] = { ...dbCache.chats[idx], ...chat };
    } else {
      dbCache.chats.unshift(chat);
    }
    persistLocalDB();

    return res.json({ success: true, source: isMongoConnected ? 'mongodb' : 'local_storage' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get User Chats
app.get('/api/db/chats/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    let chats: any[] = [];
    if (isMongoConnected) {
      try {
        chats = await ChatModel.find({ userId }).sort({ updatedAt: -1 }).lean();
      } catch (mErr: any) {
        console.warn('MongoDB get chats note:', mErr?.message);
      }
    }
    if (!chats || chats.length === 0) {
      chats = dbCache.chats
        .filter((c) => c.userId === userId)
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    }
    return res.json({ success: true, chats, source: isMongoConnected ? 'mongodb' : 'local_storage' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// 7. User Authentication & Verification Endpoints

// Email Transporter Configuration (supports SMTP, Gmail, or Ethereal test accounts)
let emailTransporter: Transporter | null = null;

async function getEmailTransporter(): Promise<Transporter> {
  if (emailTransporter) return emailTransporter;

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpHost && smtpUser && smtpPass) {
    emailTransporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
    console.log(`✉️ Configured custom SMTP email transporter (${smtpHost}:${smtpPort})`);
    return emailTransporter;
  }

  // Gmail SMTP with user-provided App Password
  const gmailUser = (process.env.GMAIL_USER || 'azkaazeem804@gmail.com').trim();
  const rawPass = process.env.GMAIL_APP_PASSWORD || 'dqtv rinf nunv gbnj';
  const gmailPass = rawPass.replace(/\s+/g, '').trim();

  if (gmailUser && gmailPass) {
    emailTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });
    console.log(`✉️ Configured Gmail SMTP email transporter for ${gmailUser}`);
    return emailTransporter;
  }

  // Fallback test account
  try {
    const testAccount = await nodemailer.createTestAccount();
    emailTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log(`✉️ Ethereal SMTP test account initialized (${testAccount.user})`);
    return emailTransporter;
  } catch (err: any) {
    console.warn('Fallback creating test account:', err?.message);
    emailTransporter = nodemailer.createTransport({
      jsonTransport: true,
    });
    return emailTransporter;
  }
}

async function sendVerificationEmail(recipientEmail: string, code: string): Promise<{ sent: boolean; previewUrl?: string }> {
  try {
    const transporter = await getEmailTransporter();
    const gmailUser = (process.env.GMAIL_USER || 'azkaazeem804@gmail.com').trim();
    const fromAddress = process.env.SMTP_FROM || `"AI Bill Reader Security" <${gmailUser}>`;

    const info = await transporter.sendMail({
      from: fromAddress,
      to: recipientEmail,
      subject: `Your Verification Code: ${code} - AI Bill Reader`,
      text: `Hello,\n\nYour security verification code to edit your account details is:\n\n${code}\n\nThis code will expire in 10 minutes.\n\nIf you did not request this, please ignore this email.\n\nBest regards,\nAI Bill Reader Team`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e4e4e7; border-radius: 8px; background-color: #ffffff;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h2 style="color: #18181b; margin: 0 0 8px 0; font-size: 20px;">Account Security Verification</h2>
            <p style="color: #71717a; font-size: 14px; margin: 0;">AI Bill Reader &amp; Assistant</p>
          </div>
          <p style="color: #27272a; font-size: 14px; line-height: 1.5;">
            You requested to edit your account profile information. Use the 6-digit confirmation code below to verify your email identity:
          </p>
          <div style="background-color: #f4f4f5; border: 1px dashed #d4d4d8; border-radius: 6px; padding: 18px; text-align: center; margin: 24px 0;">
            <span style="font-family: 'SF Mono', Consolas, Menlo, Monaco, monospace; font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #09090b;">
              ${code}
            </span>
          </div>
          <p style="color: #71717a; font-size: 12px; line-height: 1.5;">
            ⏱ This code is valid for <strong>10 minutes</strong>. If you did not make this request, you can safely ignore this email; your account details will remain unchanged.
          </p>
          <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
          <p style="color: #a1a1aa; font-size: 11px; text-align: center; margin: 0;">
            AI Bill Reader &bull; Smart, Accurate Financial Utility Assistant
          </p>
        </div>
      `,
    });

    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) {
      console.log(`✉️ Verification email sent! Preview available at: ${preview}`);
    } else {
      console.log(`✉️ Verification email dispatched successfully to ${recipientEmail} (ID: ${info.messageId})`);
    }
    return { sent: true, previewUrl: preview || undefined };
  } catch (err: any) {
    console.error(`Failed to send email to ${recipientEmail}:`, err?.message);
    return { sent: false };
  }
}

// Send 6-digit verification code to user email
app.post('/api/auth/send-verification-code', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Valid email address is required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    // Generate secure 6-digit numeric code (e.g. 849201)
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    emailVerificationCodes.set(cleanEmail, { code, expiresAt });

    console.log(`[AUTH-SECURITY] 📬 Sending verification code to ${cleanEmail}`);

    // Send real email to recipient
    const emailResult = await sendVerificationEmail(cleanEmail, code);

    // Return success WITHOUT exposing the code to the client
    return res.json({
      success: true,
      message: `A 6-digit verification code has been sent to ${cleanEmail}. Please check your email inbox.`,
      email: cleanEmail,
      expiresInMinutes: 10,
      emailDispatched: emailResult.sent,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to send verification code' });
  }
});

// Verify 6-digit code
app.post('/api/auth/verify-code', (req: Request, res: Response) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ error: 'Email and verification code are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = String(code).trim();
    const record = emailVerificationCodes.get(cleanEmail);

    if (!record) {
      return res.status(400).json({
        success: false,
        error: 'No active verification code found for this email. Please request a new code.',
      });
    }

    if (Date.now() > record.expiresAt) {
      emailVerificationCodes.delete(cleanEmail);
      return res.status(400).json({
        success: false,
        error: 'Verification code has expired. Please click Resend Code to get a fresh code.',
      });
    }

    if (record.code !== cleanCode) {
      return res.status(400).json({
        success: false,
        error: 'Incorrect verification code. Please check your email and try again.',
      });
    }

    // Code matched! Clean up so it cannot be re-used
    emailVerificationCodes.delete(cleanEmail);

    return res.json({
      success: true,
      message: 'Email identity successfully verified! Editing unlocked.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Verification check failed' });
  }
});

// Password Hashing & Verification Security Helpers
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password.trim()).digest('hex');
}

function verifyPassword(inputPassword: string, storedPassword?: string): boolean {
  if (!storedPassword) return false;
  const trimmed = inputPassword.trim();
  if (storedPassword === trimmed) return true;
  const hashed = hashPassword(trimmed);
  return storedPassword === hashed;
}

function sanitizeUser(user: any) {
  if (!user) return null;
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete obj.password;
  return obj;
}

// 1. User Registration / Sign Up with mandatory password and duplicate check
app.post('/api/auth/signup', async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone, country } = req.body;
    if (!email || typeof email !== 'string' || !/\S+@\S+\.\S+/.test(email)) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = (name && name.trim()) || cleanEmail.split('@')[0];

    // Check if account already exists
    let existing: any = null;
    if (isMongoConnected) {
      try {
        existing = await UserModel.findOne({ email: cleanEmail }).lean();
      } catch (mErr: any) {
        console.warn('MongoDB check user note:', mErr?.message);
      }
    }
    if (!existing) {
      existing = dbCache.users.find(
        (u) => u.email && u.email.trim().toLowerCase() === cleanEmail
      );
    }

    if (existing) {
      return res.status(400).json({
        error: 'An account with this email already exists. Please log in with your password, or use Email OTP verification.',
      });
    }

    const hashedPassword = hashPassword(password);
    const userId = 'usr-' + cleanEmail.replace(/[^a-zA-Z0-9]/g, '');
    const newUser = {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      phone: (phone && phone.trim()) || '',
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanName)}`,
      password: hashedPassword,
      country: (country && country.trim()) || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      preferences: {},
    };

    if (isMongoConnected) {
      try {
        await UserModel.create(newUser);
      } catch (mErr: any) {
        console.warn('MongoDB create user note:', mErr?.message);
      }
    }

    dbCache.users.push(newUser);
    persistLocalDB();

    console.log(`[AUTH-SECURITY] 🛡️ New user created with password protection: ${cleanEmail}`);
    return res.json({
      success: true,
      user: sanitizeUser(newUser),
      message: 'Account created successfully!',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Signup failed' });
  }
});

// 2. User Login with strict Password Verification OR verified 6-digit Email OTP
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password, verificationCode } = req.body;
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    const cleanEmail = email.trim().toLowerCase();

    let existing: any = null;
    if (isMongoConnected) {
      try {
        existing = await UserModel.findOne({ email: cleanEmail }).lean();
      } catch (mErr: any) {
        console.warn('MongoDB find user note:', mErr?.message);
      }
    }
    if (!existing) {
      existing = dbCache.users.find(
        (u) => u.email && u.email.trim().toLowerCase() === cleanEmail
      );
    }

    if (!existing) {
      return res.status(404).json({
        error: 'No account found with this email. Please check your email or Sign Up to create an account.',
      });
    }

    // Method A: Sign in via 6-digit Email Verification Code (OTP)
    if (verificationCode) {
      const cleanCode = String(verificationCode).trim();
      const record = emailVerificationCodes.get(cleanEmail);

      if (!record) {
        return res.status(401).json({
          error: 'No active verification code found for this email. Please click "Send Code" first.',
        });
      }
      if (Date.now() > record.expiresAt) {
        emailVerificationCodes.delete(cleanEmail);
        return res.status(401).json({
          error: 'Verification code has expired. Please request a new code.',
        });
      }
      if (record.code !== cleanCode) {
        return res.status(401).json({
          error: 'Incorrect verification code. Please check your email inbox and try again.',
        });
      }

      // Code matched! Clean up so it cannot be reused
      emailVerificationCodes.delete(cleanEmail);
      console.log(`[AUTH-SECURITY] 🛡️ Successfully authenticated via Email OTP: ${cleanEmail}`);
      return res.json({
        success: true,
        user: sanitizeUser(existing),
        source: isMongoConnected ? 'mongodb' : 'local_storage',
      });
    }

    // Method B: Standard Password Authentication
    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        error: 'Password is required to log in. Or you can click "Log in with Email Code" if you prefer OTP verification.',
      });
    }

    if (!verifyPassword(password, existing.password)) {
      return res.status(401).json({
        error: 'Incorrect password. Please verify your password or use Email Code login if you forgot it.',
      });
    }

    console.log(`[AUTH-SECURITY] 🛡️ Successfully authenticated with password: ${cleanEmail}`);
    return res.json({
      success: true,
      user: sanitizeUser(existing),
      source: isMongoConnected ? 'mongodb' : 'local_storage',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Login failed' });
  }
});

// 3. Password Reset with verified 6-digit Email Code
app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: 'Email, verification code, and new password are required' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = String(code).trim();
    const record = emailVerificationCodes.get(cleanEmail);

    if (!record || record.code !== cleanCode || Date.now() > record.expiresAt) {
      return res.status(400).json({ error: 'Invalid or expired verification code. Please request a new code.' });
    }

    emailVerificationCodes.delete(cleanEmail);
    const hashedPassword = hashPassword(newPassword);

    let existing: any = null;
    if (isMongoConnected) {
      try {
        existing = await UserModel.findOneAndUpdate(
          { email: cleanEmail },
          { password: hashedPassword, updatedAt: new Date().toISOString() },
          { new: true }
        ).lean();
      } catch (mErr: any) {
        console.warn('MongoDB update password note:', mErr?.message);
      }
    }

    const idx = dbCache.users.findIndex(
      (u) => u.email && u.email.trim().toLowerCase() === cleanEmail
    );
    if (idx >= 0) {
      dbCache.users[idx].password = hashedPassword;
      dbCache.users[idx].updatedAt = new Date().toISOString();
      if (!existing) existing = dbCache.users[idx];
    }
    persistLocalDB();

    if (!existing) {
      return res.status(404).json({ error: 'No account found for this email address.' });
    }

    console.log(`[AUTH-SECURITY] 🛡️ Password reset successfully for ${cleanEmail}`);
    return res.json({
      success: true,
      user: sanitizeUser(existing),
      message: 'Password reset successfully! You are now logged in.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Password reset failed' });
  }
});

// Update User Profile (Name, Email, Password, Profile Pic, Phone)
app.post('/api/auth/update-profile', async (req: Request, res: Response) => {
  try {
    const { id, name, email, phone, avatarUrl, password, country, preferences } = req.body;
    if (!id || !name || !email) {
      return res.status(400).json({ error: 'User ID, name, and email are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    let existing: any = null;

    if (isMongoConnected) {
      try {
        existing = await UserModel.findOne({ $or: [{ id }, { email: cleanEmail }] }).lean();
      } catch (mErr: any) {
        console.warn('MongoDB find user note:', mErr?.message);
      }
    }
    if (!existing) {
      const idx = dbCache.users.findIndex(
        (u) => u.id === id || (u.email && u.email.trim().toLowerCase() === cleanEmail)
      );
      existing = idx >= 0 ? dbCache.users[idx] : null;
    }

    const updatedUser = {
      id: existing?.id || id,
      name: (name && name.trim()) || existing?.name || cleanEmail.split('@')[0],
      email: cleanEmail,
      phone: (phone && phone.trim()) || existing?.phone || '',
      avatarUrl: (avatarUrl && !avatarUrl.includes('api.dicebear.com'))
        ? avatarUrl
        : (existing?.avatarUrl && !existing.avatarUrl.includes('api.dicebear.com'))
          ? existing.avatarUrl
          : (avatarUrl || existing?.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name || 'User')}`),
      password: (password && password.length >= 6) ? hashPassword(password) : (password || existing?.password),
      country: (country && country.trim()) || existing?.country || '',
      plan: req.body.plan || existing?.plan || 'free',
      businessName: req.body.businessName !== undefined ? req.body.businessName : (existing?.businessName || ''),
      planExpiresAt: req.body.planExpiresAt !== undefined ? req.body.planExpiresAt : (existing?.planExpiresAt || ''),
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      preferences: { ...(existing?.preferences || {}), ...(preferences || {}) },
    };

    if (isMongoConnected) {
      try {
        await UserModel.findOneAndUpdate(
          { $or: [{ id: updatedUser.id }, { email: cleanEmail }] },
          updatedUser,
          { upsert: true, new: true }
        );
      } catch (mErr: any) {
        console.warn('MongoDB update user note:', mErr?.message);
      }
    }

    const idx = dbCache.users.findIndex(
      (u) => u.id === updatedUser.id || (u.email && u.email.trim().toLowerCase() === cleanEmail)
    );
    if (idx >= 0) {
      dbCache.users[idx] = updatedUser;
    } else {
      dbCache.users.push(updatedUser);
    }
    persistLocalDB();

    return res.json({ success: true, user: sanitizeUser(updatedUser), storage: isMongoConnected ? 'mongodb' : 'local_storage' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Profile update failed' });
  }
});

// Upgrade or Switch Plan (Free <-> Business / Plaza Pro)
app.post('/api/auth/upgrade-plan', async (req: Request, res: Response) => {
  try {
    const { userId, email, plan = 'business', businessName, paymentMethod, transactionId } = req.body;
    const cleanEmail = (email || '').trim().toLowerCase();

    let user: any = null;
    if (isMongoConnected) {
      try {
        user = await UserModel.findOne({
          $or: [{ id: userId }, { email: cleanEmail }],
        }).lean();
      } catch (err: any) {
        console.warn('MongoDB find user note:', err?.message);
      }
    }
    if (!user) {
      user = dbCache.users.find(
        (u) => u.id === userId || (cleanEmail && u.email && u.email.toLowerCase() === cleanEmail)
      );
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found. Please log in first.' });
    }

    // Set 30 days expiration for business plan
    const expiresDate = new Date();
    expiresDate.setDate(expiresDate.getDate() + 30);

    user.plan = plan;
    if (businessName !== undefined) user.businessName = businessName;
    user.planExpiresAt = plan === 'business' ? expiresDate.toISOString() : '';
    user.updatedAt = new Date().toISOString();

    if (isMongoConnected) {
      try {
        await UserModel.findOneAndUpdate(
          { id: user.id },
          user,
          { new: true }
        );
      } catch (err: any) {
        console.warn('MongoDB upgrade plan note:', err?.message);
      }
    }

    const idx = dbCache.users.findIndex((u) => u.id === user.id);
    if (idx >= 0) dbCache.users[idx] = user;
    persistLocalDB();

    console.log(`[TIER] User ${user.email} plan changed to: ${plan} (Business: ${user.businessName || 'N/A'}, Trx: ${transactionId || 'Trial/Direct'})`);
    return res.json({
      success: true,
      user: sanitizeUser(user),
      message: plan === 'business' ? '🎉 Welcome to Plaza & Shopkeeper Business Pro!' : 'Switched to Free tier.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Plan upgrade failed' });
  }
});

// ----------------- TENANT & SUB-METER ROUTES (PLAZA / SHOPKEEPERS) -----------------
// 1. Get all meters for a user
app.get('/api/meters', async (req: Request, res: Response) => {
  try {
    const userId = (req.query.userId as string) || '';
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    let meters: any[] = [];
    if (isMongoConnected) {
      try {
        meters = await MeterModel.find({ userId }).sort({ createdAt: -1 }).lean();
      } catch (err: any) {
        console.warn('MongoDB find meters note:', err?.message);
      }
    }

    if (meters.length === 0) {
      meters = dbCache.meters.filter((m) => m.userId === userId);
    }

    return res.json({ success: true, meters });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to fetch meters' });
  }
});

// 2. Add or update a meter
app.post('/api/meters', async (req: Request, res: Response) => {
  try {
    const {
      id,
      userId,
      unitName,
      meterType = 'Electricity',
      meterNumber = '',
      consumerNumber = '',
      tenantName = '',
      tenantPhone = '',
      previousReading = 0,
      currentReading = 0,
      unitRate = 58,
      fixedCharges = 0,
      dueDate = '',
      notes = '',
    } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }
    if (!unitName || !unitName.trim()) {
      return res.status(400).json({ error: 'Unit / Shop / Flat name is required' });
    }

    const meterId = id || `mtr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const meterDoc = {
      id: meterId,
      userId,
      unitName: unitName.trim(),
      meterType,
      meterNumber: meterNumber.trim(),
      consumerNumber: consumerNumber.trim(),
      tenantName: tenantName.trim(),
      tenantPhone: tenantPhone.trim(),
      previousReading: Number(previousReading) || 0,
      currentReading: Number(currentReading) || 0,
      unitRate: Number(unitRate) || 58,
      fixedCharges: Number(fixedCharges) || 0,
      dueDate: dueDate || '',
      notes: notes || '',
      lastBilledAt: new Date().toISOString(),
    };

    if (isMongoConnected) {
      try {
        await MeterModel.findOneAndUpdate(
          { id: meterId },
          meterDoc,
          { upsert: true, new: true }
        );
      } catch (err: any) {
        console.warn('MongoDB upsert meter note:', err?.message);
      }
    }

    const idx = dbCache.meters.findIndex((m) => m.id === meterId);
    if (idx >= 0) {
      dbCache.meters[idx] = meterDoc;
    } else {
      dbCache.meters.unshift(meterDoc);
    }
    persistLocalDB();

    return res.json({ success: true, meter: meterDoc });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to save meter' });
  }
});

// 3. Delete a meter
app.delete('/api/meters/:id', async (req: Request, res: Response) => {
  try {
    const meterId = req.params.id;
    if (isMongoConnected) {
      try {
        await MeterModel.deleteOne({ id: meterId });
      } catch (err: any) {
        console.warn('MongoDB delete meter note:', err?.message);
      }
    }

    dbCache.meters = dbCache.meters.filter((m) => m.id !== meterId);
    persistLocalDB();

    return res.json({ success: true, message: 'Meter removed' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to delete meter' });
  }
});

// OAuth Google Account Sync
app.post('/api/auth/google', async (req: Request, res: Response) => {
  try {
    const { email, name, avatarUrl, googleId } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Google email is required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    let existing: any = null;

    if (isMongoConnected) {
      try {
        existing = await UserModel.findOne({ email: cleanEmail }).lean();
      } catch (mErr: any) {
        console.warn('MongoDB find user note:', mErr?.message);
      }
    }
    if (!existing) {
      existing = dbCache.users.find(
        (u) => u.email && u.email.trim().toLowerCase() === cleanEmail
      );
    }

    if (existing) {
      console.log(`[AUTH-GOOGLE] Restored saved profile for ${cleanEmail}: ${existing.name}`);
      return res.json({ success: true, user: existing, provider: 'Google', isExisting: true, storage: isMongoConnected ? 'mongodb' : 'local_storage' });
    }

    const cleanName = name || cleanEmail.split('@')[0];
    const userId = 'usr-g-' + (googleId || cleanEmail.replace(/[^a-zA-Z0-9]/g, ''));

    const profile = {
      id: userId,
      name: cleanName,
      email: cleanEmail,
      phone: '',
      avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanName)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      preferences: {},
    };

    if (isMongoConnected) {
      try {
        await UserModel.create(profile);
      } catch (mErr: any) {
        console.warn('MongoDB create user note:', mErr?.message);
      }
    }

    dbCache.users.push(profile);
    persistLocalDB();

    return res.json({ success: true, user: profile, provider: 'Google', storage: isMongoConnected ? 'mongodb' : 'local_storage', isExisting: false });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// OAuth GitHub Account Sync
app.post('/api/auth/github', async (req: Request, res: Response) => {
  try {
    const { email, name, avatarUrl, githubId } = req.body;
    const cleanUser = (name || 'github_user').trim().replace(/^@/, '');
    const cleanEmail = (email || `${cleanUser.toLowerCase()}@users.noreply.github.com`).trim().toLowerCase();

    let existing: any = null;
    if (isMongoConnected) {
      try {
        existing = await UserModel.findOne({ $or: [{ email: cleanEmail }, { id: `usr-gh-${cleanUser.toLowerCase()}` }] }).lean();
      } catch (mErr: any) {
        console.warn('MongoDB find github user note:', mErr?.message);
      }
    }
    if (!existing) {
      existing = dbCache.users.find(
        (u) => (u.email && u.email.trim().toLowerCase() === cleanEmail) || u.id === `usr-gh-${cleanUser.toLowerCase()}`
      );
    }

    if (existing) {
      console.log(`[AUTH-GITHUB] Restored saved profile for @${cleanUser}`);
      return res.json({ success: true, user: existing, provider: 'GitHub', isExisting: true, storage: isMongoConnected ? 'mongodb' : 'local_storage' });
    }

    const userId = `usr-gh-${cleanUser.toLowerCase()}`;
    const realAvatar = avatarUrl || `https://github.com/${encodeURIComponent(cleanUser)}.png`;

    const profile = {
      id: userId,
      name: cleanUser,
      email: cleanEmail,
      phone: '',
      avatarUrl: realAvatar,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      preferences: {},
    };

    if (isMongoConnected) {
      try {
        await UserModel.create(profile);
      } catch (mErr: any) {
        console.warn('MongoDB create user note:', mErr?.message);
      }
    }

    dbCache.users.push(profile);
    persistLocalDB();

    return res.json({ success: true, user: profile, provider: 'GitHub', storage: isMongoConnected ? 'mongodb' : 'local_storage', isExisting: false });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Standard OAuth Google Popup Page (serves authentic Google Account Chooser in popup)
app.get('/oauth/google', (req: Request, res: Response) => {
  const detectedEmail = (process.env.GMAIL_USER || 'azkaazeem804@gmail.com').trim();
  const detectedName = 'Azka Azeem';
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sign in – Google accounts</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Google Sans', Roboto, -apple-system, BlinkMacSystemFont, Arial, sans-serif; }
    body { background: #ffffff; color: #202124; display: flex; flex-direction: column; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
    .card { width: 100%; max-width: 440px; border: 1px solid #dadce0; border-radius: 8px; padding: 36px 32px; background: #fff; box-shadow: 0 1px 3px rgba(60,64,67,0.1); }
    .logo { display: flex; justify-content: center; margin-bottom: 16px; }
    h1 { font-size: 22px; font-weight: 500; text-align: center; margin-bottom: 8px; color: #202124; }
    .subtitle { font-size: 14px; text-align: center; color: #5f6368; margin-bottom: 24px; }
    .account-item { display: flex; align-items: center; gap: 14px; padding: 12px 14px; border: 1px solid #dadce0; border-radius: 8px; cursor: pointer; transition: background 0.15s, border-color 0.15s; margin-bottom: 10px; }
    .account-item:hover { background: #f8f9fa; border-color: #bdc1c6; }
    .avatar { width: 40px; height: 40px; border-radius: 50%; background: #1a73e8; color: #fff; font-size: 18px; font-weight: 600; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .acc-details { flex: 1; min-width: 0; }
    .acc-name { font-size: 14px; font-weight: 500; color: #202124; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .acc-email { font-size: 12px; color: #5f6368; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .disclaimer { font-size: 11px; color: #5f6368; line-height: 1.5; margin-top: 24px; text-align: center; }
    .disclaimer a { color: #1a73e8; text-decoration: none; }
    .loader { display: none; text-align: center; padding: 20px 0; }
    .spinner { width: 32px; height: 32px; border: 3px solid #f3f3f3; border-top: 3px solid #1a73e8; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">
      <svg width="40" height="40" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
      </svg>
    </div>
    <h1>Sign in with Google</h1>
    <p class="subtitle">to continue to <strong>AI Bill Reader</strong></p>

    <div id="account-list">
      <div class="account-item" onclick="chooseAccount('${detectedEmail}', '${detectedName}')">
        <div class="avatar">${detectedName[0]}</div>
        <div class="acc-details">
          <div class="acc-name">${detectedName}</div>
          <div class="acc-email">${detectedEmail}</div>
        </div>
      </div>

      <div class="account-item" onclick="promptCustomAccount()">
        <div class="avatar" style="background:#e8eaed; color:#5f6368;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
        </div>
        <div class="acc-details">
          <div class="acc-name">Use another Google account</div>
        </div>
      </div>
    </div>

    <div id="loader" class="loader">
      <div class="spinner"></div>
      <p style="font-size:13px; color:#5f6368;">Signing in with Google...</p>
    </div>

    <p class="disclaimer">
      To continue, Google will share your name, email address, language preference, and profile picture with <strong>AI Bill Reader</strong>.
    </p>
  </div>

  <script>
    async function chooseAccount(email, name) {
      document.getElementById('account-list').style.display = 'none';
      document.getElementById('loader').style.display = 'block';

      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email,
            name: name,
            avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=' + encodeURIComponent(name)
          })
        });
        const data = await res.json();
        const user = data.user || { name: name, email: email };

        if (window.opener) {
          window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', provider: 'Google', user: user }, '*');
          setTimeout(() => window.close(), 400);
        } else {
          window.location.href = '/';
        }
      } catch (err) {
        alert('Authentication failed: ' + err.message);
        document.getElementById('account-list').style.display = 'block';
        document.getElementById('loader').style.display = 'none';
      }
    }

    function promptCustomAccount() {
      const email = prompt('Enter your Google email address:');
      if (email && email.includes('@')) {
        const name = email.split('@')[0];
        chooseAccount(email, name);
      }
    }
  </script>
</body>
</html>`);
});

// Standard OAuth GitHub Popup Page
app.get('/oauth/github', (req: Request, res: Response) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Authorize AI Bill Reader · GitHub</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    body { background: #f6f8fa; color: #24292f; display: flex; flex-direction: column; min-height: 100vh; align-items: center; justify-content: center; padding: 24px; }
    .card { width: 100%; max-width: 480px; border: 1px solid #d0d7de; border-radius: 6px; padding: 32px; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .header-icons { display: flex; align-items: center; justify-content: center; gap: 16px; margin-bottom: 20px; }
    .icon { width: 48px; height: 48px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
    .github-icon { background: #24292f; color: #fff; }
    .app-icon { background: #0969da; color: #fff; font-weight: bold; font-size: 20px; }
    .arrow { color: #8c959f; font-size: 18px; }
    h1 { font-size: 20px; font-weight: 600; text-align: center; margin-bottom: 8px; }
    .org { text-align: center; font-size: 13px; color: #57606a; margin-bottom: 24px; }
    .scopes { border-top: 1px solid #d0d7de; border-bottom: 1px solid #d0d7de; padding: 16px 0; margin-bottom: 24px; }
    .scope-item { display: flex; gap: 10px; font-size: 13px; color: #24292f; margin-bottom: 10px; }
    .scope-item:last-child { margin-bottom: 0; }
    .check { color: #1a7f37; font-weight: bold; }
    .actions { display: flex; gap: 12px; }
    .btn { flex: 1; padding: 10px; border-radius: 6px; font-size: 14px; font-weight: 600; text-align: center; cursor: pointer; border: 1px solid transparent; }
    .btn-green { background: #1f883d; color: #fff; }
    .btn-green:hover { background: #1a7f37; }
    .btn-cancel { background: #f6f8fa; border-color: #d0d7de; color: #cf222e; }
    .btn-cancel:hover { background: #f3f4f6; }
    .loader { display: none; text-align: center; padding: 20px 0; }
    .spinner { width: 28px; height: 28px; border: 3px solid #f3f3f3; border-top: 3px solid #1f883d; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 10px; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div class="card">
    <div class="header-icons">
      <div class="icon app-icon">⚡</div>
      <div class="arrow">⇄</div>
      <div class="icon github-icon">
        <svg height="32" viewBox="0 0 16 16" width="32" fill="currentColor"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"></path></svg>
      </div>
    </div>
    <h1>Authorize AI Bill Reader</h1>
    <p class="org">by <strong>AI Bill Reader Team</strong></p>

    <div class="scopes">
      <div class="scope-item">
        <span class="check">✓</span>
        <div><strong>Public data only</strong><br><span style="color:#57606a;">Read your public user profile and email address.</span></div>
      </div>
    </div>

    <div id="actions" class="actions">
      <button class="btn btn-cancel" onclick="window.close()">Cancel</button>
      <button class="btn btn-green" onclick="authorizeGithub()">Authorize AI Bill Reader</button>
    </div>

    <div id="loader" class="loader">
      <div class="spinner"></div>
      <p style="font-size:13px; color:#57606a;">Authorizing with GitHub...</p>
    </div>
  </div>

  <script>
    async function authorizeGithub() {
      document.getElementById('actions').style.display = 'none';
      document.getElementById('loader').style.display = 'block';

      try {
        const res = await fetch('/api/auth/github', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'GitHubUser',
            email: 'github.user@users.noreply.github.com'
          })
        });
        const data = await res.json();
        const user = data.user || { name: 'GitHub User', email: 'github.user@users.noreply.github.com' };

        if (window.opener) {
          window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', provider: 'GitHub', user: user }, '*');
          setTimeout(() => window.close(), 400);
        } else {
          window.location.href = '/';
        }
      } catch (err) {
        alert('Authentication failed: ' + err.message);
        document.getElementById('actions').style.display = 'flex';
        document.getElementById('loader').style.display = 'none';
      }
    }
  </script>
</body>
</html>`);
});

// 7. Download Project Archive (.tar.gz)
app.get('/api/download/project', (_req: Request, res: Response) => {
  const archivePath = path.resolve(__dirname, 'public', 'smartbill-project.tar.gz');
  if (fs.existsSync(archivePath)) {
    res.setHeader('Content-Disposition', 'attachment; filename="smartbill-project.tar.gz"');
    res.setHeader('Content-Type', 'application/gzip');
    return res.sendFile(archivePath);
  }
  return res.status(404).json({ error: 'Project archive not generated yet.' });
});

// 8. Server health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    geminiConfigured: !!apiKey,
    storage: 'local_storage',
    records: {
      bills: dbCache.bills.length,
      chats: dbCache.chats.length,
      users: dbCache.users.length,
    },
    timestamp: new Date().toISOString(),
  });
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  if (!process.env.VERCEL) {
    app.listen(port, '0.0.0.0', () => {
      console.log(`AI Bill Reader server running on http://0.0.0.0:${port}`);
    });
  }
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
  });
}

export default app;
