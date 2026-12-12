export type EstimateInput = {
  title: string
  category: string
  type: 'product' | 'service'
  condition: string
  characteristics: Record<string, string>
  description: string
}

export type EstimateRange = { min: number; max: number }

const categoryExamples: Record<string, number> = {
  services: 5000,
  home: 10000,
  electronics: 15000,
  tools: 6000,
  children: 4000,
  sport: 12000,
}

// Local demonstration only. Replace this adapter with the real API later.
export async function estimateLot(input: EstimateInput, simulateError = false): Promise<EstimateRange> {
  await new Promise<void>((resolve) => setTimeout(resolve, 1100))
  if (simulateError || !input.title.trim() || !input.category) {
    throw new Error('Estimate unavailable')
  }
  if (input.type === 'product' && /велосипед/i.test(input.title)) {
    return { min: 11500, max: 13000 }
  }
  const base = categoryExamples[input.category] ?? 5000
  return { min: Math.round(base * 0.9 / 100) * 100, max: Math.round(base * 1.1 / 100) * 100 }
}
