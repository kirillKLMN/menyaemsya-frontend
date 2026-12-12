import { Link } from 'react-router'
import heroIllustration from '../assets/figma/hero-swap.png'
import heroIllustrationDark from '../assets/figma/hero-swap-dark.png'
import { useAppSelector } from '../app/hooks'
import './Hero.css'

function Hero() {
  const dark = useAppSelector((state) => state.theme.mode === 'dark')
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__inner">
        <div className="hero__content">
          <h1 className="hero__title" id="hero-title">
            Меняйте вещи и услуги — система найдёт обмен{' '}
            <span className="hero__title-accent">
              за вас
            </span>
          </h1>

          <div className="hero__bottom">
            <p className="hero__description">
              Разместите лот, укажите, что хотите получить,
              и «Меняемся» подберёт взаимовыгодные варианты.
              ИИ подскажет ориентировочную стоимость.
            </p>

            <div className="hero__actions">
              <Link
                className="hero__button hero__button--primary"
                to="/lots/new"
              >
                Создать лот
              </Link>

              <Link
                className="hero__button hero__button--secondary"
                to="/catalog"
              >
                Смотреть каталог
              </Link>
            </div>
          </div>
        </div>

        <img
          className="hero__illustration"
          src={dark ? heroIllustrationDark : heroIllustration}
          alt=""
          width={dark ? 617 : 654}
          height={dark ? 494 : 524}
        />
      </div>
    </section>
  )
}

export { Hero }
