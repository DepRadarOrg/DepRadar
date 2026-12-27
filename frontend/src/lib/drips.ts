import { DRIPS_PROJECT_URL as PROJECT_URL } from "../config";

export interface DripsSplit {
  recipient: string;
  weight: number;
}

export const DRIPS_PROJECT_URL = PROJECT_URL;

export async function getDripsSplits(): Promise<DripsSplit[]> {
  return [];
}
