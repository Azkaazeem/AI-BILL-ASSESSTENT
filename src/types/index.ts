export type BillType =
  | 'Electricity'
  | 'Gas'
  | 'Water'
  | 'Internet'
  | 'Phone'
  | 'Other Utility'
  | 'Unknown';

export type PaymentStatus = 'Paid' | 'Unpaid' | 'Unclear' | 'Not available on bill';

export type ClarityStatus = 'Clear' | 'Partially Unclear' | 'Blurred / Low Quality';

export interface BreakdownItem {
  item: string;
  amount: string;
  note?: string;
}

export interface ExtractedBillData {
  billType: BillType;
  companyName: string;
  consumerName: string;
  referenceNumber: string;
  billingPeriod: string;
  issueDate: string;
  dueDate: string;
  currentCharges: string;
  previousBalance: string;
  adjustments: string;
  totalAmount: string;
  amountAfterDueDate: string;
  paymentStatus: PaymentStatus;
  currency: string;
  confidenceScore: number;
  clarityStatus: ClarityStatus;
  summaryExplanation: string;
  breakdownItems?: BreakdownItem[];
  keyHighlights?: string[];
  unclearOrMissingNotes?: string[];
  detectedLanguage?: string;
  detectedWritingStyle?: string;
}

export interface SavedBill {
  id: string;
  userId: string;
  name: string;
  uploadedAt: string;
  imageUrl: string; // data URL or path
  billType: BillType;
  totalAmount: string;
  dueDate: string;
  companyName: string;
  extractedData: ExtractedBillData;
  chatId?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  billDataSnapshot?: ExtractedBillData;
  imageAttachment?: string;
  audioGenerated?: boolean;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  isPinned: boolean;
  messages: ChatMessage[];
  associatedBillId?: string;
}

export type SupportedLanguage =
  | 'none'
  | 'en'
  | 'ur'
  | 'ar'
  | 'hi'
  | 'es'
  | 'fr'
  | 'de'
  | 'tr'
  | 'zh';

export type WritingStyle = 'none' | 'roman' | 'native' | 'standard';

export type UserPlan = 'free' | 'business';

export interface TenantMeter {
  id: string;
  userId: string;
  unitName: string; // e.g. "Shop #4 - Mobile Corner" or "Flat 201"
  meterType: BillType;
  meterNumber: string;
  consumerNumber: string;
  tenantName: string;
  tenantPhone: string;
  previousReading: number;
  currentReading: number;
  unitRate: number; // e.g. Rs 58/unit
  fixedCharges: number; // maintenance, taxes, or service charges
  dueDate: string;
  notes?: string;
  lastBilledAt?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  password?: string;
  country?: string;
  plan?: UserPlan;
  businessName?: string;
  planExpiresAt?: string;
  createdAt: string;
  updatedAt?: string;
  preferences?: {
    language?: SupportedLanguage;
    writingStyle?: WritingStyle;
    isDarkMode?: boolean;
  };
}
