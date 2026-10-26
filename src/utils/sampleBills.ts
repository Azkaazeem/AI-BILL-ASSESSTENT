import { ExtractedBillData } from '../types';

export interface SampleBillItem {
  id: string;
  name: string;
  description: string;
  billType: string;
  imageUrl: string;
  presetData: ExtractedBillData;
}

// All sample bills removed as per user instruction
export const SAMPLE_BILLS: SampleBillItem[] = [];
