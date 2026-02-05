import { z } from 'zod';

export const VoicePackSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  samples: z.array(z.string()),
  createdAt: z.number(),
  engineCompat: z.string(),
  sampleRate: z.number(),
  notes: z.string().optional(),
});

export type VoicePack = z.infer<typeof VoicePackSchema>;

export const TtsRequestSchema = z.object({
  text: z.string().min(1),
  voiceId: z.string(),
  params: z.object({
    temperature: z.number().optional().default(0.7),
    speed: z.number().optional().default(1.0),
  }).optional(),
});

export type TtsRequest = z.infer<typeof TtsRequestSchema>;

export const JobStatusSchema = z.enum(['pending', 'processing', 'completed', 'failed']);
export type JobStatus = z.infer<typeof JobStatusSchema>;

export const JobSchema = z.object({
  id: z.string(),
  type: z.enum(['import', 'build', 'synthesize']),
  status: JobStatusSchema,
  progress: z.number().min(0).max(100),
  result: z.any().optional(),
  error: z.string().optional(),
});

export type Job = z.infer<typeof JobSchema>;

export interface VoiceConstructRequest {
    name: string;
    description?: string;
    files: string[]; // Paths to uploaded/recorded files on server
}

export interface VoiceImportResponse {
    tempPath: string;
    filename: string;
    duration: number;
}
