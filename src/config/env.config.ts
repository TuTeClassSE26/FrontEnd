const apiUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '')

export const env = {
  apiUrl,
  signalRUrl: (import.meta.env.VITE_SIGNALR_URL || apiUrl).replace(/\/$/, ''),
  enableMocks: import.meta.env.VITE_ENABLE_MOCKS === 'true',
  examMaxUploadMb: Number(import.meta.env.VITE_EXAM_MAX_UPLOAD_MB || 20),
} as const
