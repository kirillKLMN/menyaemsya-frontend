import { useId, useRef, useState } from 'react'
import { regions } from './location'
import type { LocationValues } from './location'
import './LocationFields.css'

type FieldProps = { label: string; placeholder: string; value: string; options: string[]; onChange: (value: string) => void; disabled?: boolean; required?: boolean; error?: string; search: string }
function LocationSelect({ label, placeholder, value, options, onChange, disabled, required, error, search }: FieldProps) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const filtered = options.filter(option => option.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')))
  function select(option: string) { onChange(option); setOpen(false); setQuery(''); button.current?.focus() }
  return <div className="lot-location__field" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }} onKeyDown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); button.current?.focus() } }}>
    <span id={`${id}-label`} className="lot-location__label">{label}{required && <span className="lot-location__required"> *</span>}</span>
    <button ref={button} type="button" className={`lot-location__trigger${error ? ' is-invalid' : ''}`} aria-labelledby={`${id}-label ${id}-value`} aria-expanded={open && !disabled} aria-controls={`${id}-options`} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} disabled={disabled} onClick={() => { setOpen(!open); setQuery('') }}><span id={`${id}-value`}>{value || placeholder}</span><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={open ? 'm3 10 5-5 5 5' : 'm3 6 5 5 5-5'} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
    {open && !disabled && <div className="lot-location__dropdown" id={`${id}-options`}><input aria-label={search} placeholder={search} value={query} onChange={event => setQuery(event.target.value)} /><div className="lot-location__options">{!required && <button type="button" onClick={() => select('')}>Не указан</button>}{filtered.map(option => <button type="button" key={option} className={option === value ? 'is-selected' : ''} onClick={() => select(option)}>{option}{option === value && <span aria-hidden="true">✓</span>}</button>)}{!filtered.length && <p>Ничего не найдено</p>}</div></div>}
    {error && <p id={`${id}-error`} className="create-lot-page__error" role="alert">{error}</p>}
  </div>
}
export function LocationFields({ value, onChange, errors }: { value: LocationValues; onChange: (value: LocationValues) => void; errors: { region?: string; city?: string } }) {
  const cities = Object.keys(regions[value.region] ?? {})
  const districts = regions[value.region]?.[value.city] ?? []
  return <section className="create-lot-page__card lot-location" aria-label="Местоположение">
    <h2>Местоположение</h2><p className="create-lot-page__section-note">Укажите, где находится товар. Поля со <span className="lot-location__required">*</span> обязательные.</p>
    <div className="lot-location__grid">
      <LocationSelect label="Регион" required placeholder="Выберите регион" search="Поиск региона" value={value.region} options={Object.keys(regions)} error={errors.region} onChange={region => onChange({ region, city: '', district: '' })}/>
      <LocationSelect key={value.region} label="Город" required placeholder={value.region ? 'Выберите город' : 'Сначала выберите регион'} search="Поиск города" value={value.city} options={cities} disabled={!value.region} error={errors.city} onChange={city => onChange({ ...value, city, district: '' })}/>
      <LocationSelect key={`${value.region}-${value.city}`} label="Район (необязательно)" placeholder={!value.city ? 'Сначала выберите город' : districts.length ? 'Выберите район' : 'Нет районов в справочнике'} search="Поиск района" value={value.district} options={districts} disabled={!value.city || !districts.length} onChange={district => onChange({ ...value, district })}/>
    </div>
  </section>
}
