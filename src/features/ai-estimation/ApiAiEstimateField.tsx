import { useEffect, useRef, useState } from 'react'
import { estimateDraft } from '../../api/estimates'
import type { DraftEstimateInput } from '../../api/estimates'
import { ApiError } from '../../api/client'
import './AiEstimateField.css'

type Props = {
  input: DraftEstimateInput
  price: string
  onPriceChange: (price: string) => void
  disabled?: boolean
  previousEstimate?: number | null
}
type Result = { type: 'idle' | 'loading' } | { type: 'success'; value: number } | { type: 'error'; message: string }

export function ApiAiEstimateField(props: Props) {
  return <EstimateControls key={JSON.stringify(props.input)} {...props} />
}
function EstimateControls({ input, price, onPriceChange, disabled, previousEstimate }: Props) {
  const [result, setResult] = useState<Result>({ type: 'idle' })
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  const ready = Boolean(input.title.trim() && input.description.trim() && input.categoryName)
  const loading = result.type === 'loading'
  async function estimate() {
    if (!ready || disabled || request.current) return
    const controller = new AbortController()
    request.current = controller
    setResult({ type: 'loading' })
    try {
      const value = await estimateDraft(input, controller.signal)
      if (!controller.signal.aborted) setResult({ type: 'success', value })
    } catch (error) {
      if (!controller.signal.aborted) setResult({ type: 'error', message: error instanceof ApiError ? `Ошибка сервера (HTTP ${error.status}).` : 'Проверьте соединение и попробуйте ещё раз.' })
    } finally { if (request.current === controller) request.current = null }
  }
  return <div className="ai-estimate create-lot-page__field-group">
    <label className="ai-estimate__label" htmlFor="api-lot-price">Ориентировочная стоимость, ₽</label>
    <div className="ai-estimate__row">
      <input id="api-lot-price" type="number" min="1" step="0.01" value={price} placeholder="Например, 1 000" disabled={disabled} onChange={event => onPriceChange(event.target.value)} />
      <button type="button" className={`ai-estimate__trigger ${ready && result.type === 'idle' ? 'ai-estimate__trigger--ready' : ''} ${result.type === 'success' || result.type === 'error' ? 'ai-estimate__trigger--complete' : ''}`} disabled={!ready || loading || disabled} onClick={() => void estimate()}>
        {loading && <span className="ai-estimate__spinner" aria-hidden="true" />}<span aria-hidden="true">✦</span> Оценить с помощью ИИ
      </button>
    </div>
    <div aria-live="polite" aria-busy={loading}>
      {result.type === 'idle' && <div className="ai-estimate__panel ai-estimate__hint">{previousEstimate != null && previousEstimate > 0 ? `Сохранённая ИИ-оценка: ${previousEstimate.toLocaleString('ru-RU')} ₽. Можно запросить новую.` : ready ? 'ИИ предложит примерную стоимость по данным формы.' : 'Заполните название, описание и категорию.'}</div>}
      {loading && <div className="ai-estimate__panel ai-estimate__loading"><strong><span className="ai-estimate__spinner ai-estimate__spinner--accent" aria-hidden="true" />Запрашиваем оценку…</strong></div>}
      {result.type === 'success' && (result.value > 0
        ? <div className="ai-estimate__panel ai-estimate__result"><div><span>ИИ-оценка</span><strong>{result.value.toLocaleString('ru-RU')} ₽</strong></div><button type="button" className="ai-estimate__apply" disabled={disabled} onClick={() => onPriceChange(String(Math.max(1, Math.round(result.value * 100) / 100)))}>Применить цену</button></div>
        : <div className="ai-estimate__panel ai-estimate__hint">Сервер пока не вернул реальную оценку. Укажите стоимость вручную.</div>)}
      {result.type === 'error' && <div className="ai-estimate__panel ai-estimate__error"><div><strong>Не удалось получить оценку</strong><span>{result.message}</span></div><button type="button" disabled={disabled} onClick={() => void estimate()}>Повторить</button></div>}
    </div>
  </div>
}
