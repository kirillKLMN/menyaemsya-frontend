import type { ComponentProps } from 'react'
import { getLots } from '../api/lots'
import { useResource } from '../api/useResource'
import { Link } from 'react-router'
import { LotCard } from './LotCard'
import './FreshLots.css'

type FreshLotsProps = {
  lots: ComponentProps<typeof LotCard>['lot'][]
}

function FreshLots({ lots }: FreshLotsProps) {
  return (
    <section
      className="fresh-lots"
      id="catalog"
      aria-labelledby="fresh-lots-title"
    >
      <div className="fresh-lots__container">
        <div className="fresh-lots__header">
          <h2 className="fresh-lots__title" id="fresh-lots-title">
            Свежие лоты
          </h2>

          <Link to="/catalog" className="fresh-lots__catalog fresh-lots__catalog--desktop">
            Весь каталог →
          </Link>
        </div>

        <div className="fresh-lots__grid">
          {lots.map((lot) => (
            <LotCard key={lot.id} lot={lot} />
          ))}
        </div>

        <Link to="/catalog" className="fresh-lots__catalog fresh-lots__catalog--mobile">
          Весь каталог →
        </Link>
      </div>
    </section>
  )
}

export function ApiFreshLots() {
  const result = useResource(getLots)
  if (result.status !== 'ready' || !result.data.length) return null
  return <FreshLots lots={result.data.slice().sort((a,b) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt)).slice(0,3).map(lot => ({
    id: lot.id, title: lot.title, description: lot.description, type: lot.type === 0 ? 'product' : 'service',
    imageUrls: lot.imageUrls ?? [], imagesUnavailable: lot.imagesUnavailable, estimatedPrice: lot.estimatedValue, desiredExchange: lot.desiredExchange
  }))} />
}
export { FreshLots }
