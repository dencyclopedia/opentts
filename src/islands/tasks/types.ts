export interface TaskVoice {
  modelId: string;
  modelName: string;
  voiceId: string;
  voiceName: string;
  /** Language label, e.g. "English". */
  language: string;
  commercial: boolean;
}
