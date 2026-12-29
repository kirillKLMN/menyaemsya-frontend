import { apiRequest } from './client.ts'

export type AiEstimate = {
  id: string
  value: number
  estimatedAt: string
}

function readEstimate(value: unknown): AiEstimate {
  if (!value || typeof value !== 'object') {
    throw new Error('Некорректный ответ API')
  }

  const x = value as Record<string, unknown>

  if (
    typeof x.id !== 'string' ||
    typeof x.value !== 'number' ||
    !Number.isFinite(x.value) ||
    typeof x.estimatedAt !== 'string'
  ) {
    throw new Error('Некорректный формат оценки')
  }

  return {
    id: x.id,
    value: x.value,
    estimatedAt: x.estimatedAt,
  }
}

export async function getEstimate(
  lotId: string,
  signal?: AbortSignal,
): Promise<AiEstimate> {
  return readEstimate(
    await apiRequest(
      `/api/lots/${encodeURIComponent(lotId)}/estimate`,
      { signal },
    ),
  )
}

export async function refreshEstimate(
  lotId: string,
  signal?: AbortSignal,
): Promise<AiEstimate> {
  return readEstimate(
    await apiRequest(
      `/api/ai/estimate/${encodeURIComponent(lotId)}`,
      { method: 'POST', signal },
    ),
  )
}
export type DraftEstimateInput = {
  title: string
  description: string
  lotType: 0 | 1
  categoryName: string
}

export async function estimateDraft(input: DraftEstimateInput, signal?: AbortSignal): Promise<number> {
  const response = await apiRequest('/api/ai/estimate', { method: 'POST', json: input, signal })
  if (!response || typeof response !== 'object' || !('estimatedValue' in response) ||
    typeof response.estimatedValue !== 'number' || !Number.isFinite(response.estimatedValue)) {
    throw new Error('Некорректный формат оценки')
  }
  return response.estimatedValue
}
