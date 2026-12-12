import { useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { estimateLot } from './estimateLot'
import type { EstimateInput, EstimateRange } from './estimateLot'
import './AiEstimateField.css'

type Props = {
  input: EstimateInput
  price: string
  onPriceChange: (price: string) => void
}

type Status = { type: 'idle' } | { type: 'loading' } | { type: 'success'; range: EstimateRange } | { type: 'error' }
const formatPrice = (price: number) => price.toLocaleString('ru-RU')

// Remount only the estimate state when the source fields change, not the parent form.
export function AiEstimateField(props: Props) {
  return <EstimateControls key={JSON.stringify(props.input)} {...props} />
}

function EstimateControls({ input, price, onPriceChange }: Props) {
  const id = useId()
  const [params] = useSearchParams()
  const [status, setStatus] = useState<Status>({ type: 'idle' })
  const failedOnce = useRef(false)
  const inFlight = useRef(false)
  const ready = Boolean(input.title.trim() && input.category)
  const loading = status.type === 'loading'

  async function requestEstimate() {
    if (!ready || inFlight.current) return
    inFlight.current = true
    setStatus({ type: 'loading' })
    const simulateError = params.get('demoEstimateError') === '1' && !failedOnce.current
    if (simulateError) failedOnce.current = true
    try {
      const range = await estimateLot(input, simulateError)
      setStatus({ type: 'success', range })
    } catch {
      setStatus({ type: 'error' })
    } finally {
      inFlight.current = false
    }
  }

  return (
    <div className="ai-estimate create-lot-page__field-group">
      <label className="ai-estimate__label" htmlFor={id}>Ориентировочная стоимость, ₽</label>
      <div className="ai-estimate__row">
        <input id={id} inputMode="numeric" value={price} placeholder="Например, 1 000" onChange={(event) => { if (/^\d*$/.test(event.target.value)) onPriceChange(event.target.value) }} />
        <button type="button" className={`ai-estimate__trigger ${ready && status.type === 'idle' ? 'ai-estimate__trigger--ready' : ''} ${status.type === 'success' || status.type === 'error' ? 'ai-estimate__trigger--complete' : ''}`} disabled={!ready || loading} onClick={requestEstimate}>
          {loading && <span className="ai-estimate__spinner" aria-hidden="true" />}
          <span aria-hidden="true">✦</span> Оценить с помощью ИИ
        </button>
      </div>
      <div aria-live="polite" aria-busy={loading}>
        {status.type === 'idle' && <div className="ai-estimate__panel ai-estimate__hint">{ready ? 'Не знаете, сколько стоит товар? ИИ оценит его и предложит ориентировочный диапазон стоимости.' : 'Заполните название и категорию — кнопка оценки станет активной. Результат появится здесь.'}</div>}
        {status.type === 'loading' && <div className="ai-estimate__panel ai-estimate__loading"><strong><span className="ai-estimate__spinner ai-estimate__spinner--accent" aria-hidden="true" />ИИ анализирует лот</strong><span>Обычно это занимает несколько секунд.</span></div>}
        {status.type === 'success' && <div className="ai-estimate__panel ai-estimate__result"><div><span>ИИ-оценка по названию, категории, состоянию и характеристикам</span><strong>{formatPrice(status.range.min)} – {formatPrice(status.range.max)} ₽</strong><small>Демо-оценка, без подключения ИИ</small></div><button type="button" className="ai-estimate__apply" onClick={() => onPriceChange(String(Math.round((status.range.min + status.range.max) / 2)))}>Применить среднюю цену</button></div>}
        {status.type === 'error' && <div className="ai-estimate__panel ai-estimate__error"><div><strong>Не удалось получить оценку</strong><span>Попробуйте еще раз или укажите стоимость вручную.</span></div><button type="button" onClick={requestEstimate}>Повторить</button></div>}
      </div>
    </div>
  )
}
