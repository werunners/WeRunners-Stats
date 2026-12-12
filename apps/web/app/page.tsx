import { cookies } from 'next/headers';
import { ConnectWithStrava } from '@/components/ConnectWithStrava';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { getLocale } from '@/lib/locale';
import { readSession } from '@/lib/session';
import { appUrl, MARKETING_URL, TERMS_COOKIE, TERMS_VERSION } from '@/lib/site';

const ERRORS = {
  es: {
    access_denied: 'No diste acceso a Strava. Sin él no podemos leer tus actividades.',
    missing_scope: 'Necesitamos permiso para ver todas tus actividades, incluidas las privadas. Vuelve a conectar y deja marcada esa casilla.',
    state_mismatch: 'La conexión expiró o no es válida. Inténtalo otra vez.',
    token_error: 'Strava no respondió como esperábamos. Inténtalo otra vez en un momento.',
    full: 'Estamos en beta con cupo limitado y por ahora ya está lleno. Muy pronto abrimos más lugares.',
  },
  en: {
    access_denied: 'You did not give access to Strava. Without it we cannot read your runs.',
    missing_scope: 'We need permission to see all your activities, including private ones. Connect again and leave that box checked.',
    state_mismatch: 'The connection expired or is not valid. Please try again.',
    token_error: 'Strava did not answer as expected. Try again in a moment.',
    full: 'We are in beta with limited spots and they are full for now. We are opening more very soon.',
  },
} as const;

export default async function Home({ searchParams }: { searchParams: Promise<{ strava?: string; reason?: string }> }) {
  const { strava, reason } = await searchParams;
  const error = strava === 'full' ? 'full' : strava === 'error' ? reason : undefined;
  const session = await readSession();
  const acceptedTerms = (await cookies()).get(TERMS_COOKIE)?.value === TERMS_VERSION;
  const locale = await getLocale();
  const es = locale === 'es';
  const errorText = error && error in ERRORS[locale] ? ERRORS[locale][error as keyof (typeof ERRORS)['es']] : null;

  const steps = [
    { title: es ? 'Conecta tu Strava' : 'Connect your Strava', body: es ? 'Solo lectura. No publicamos nada en tu cuenta ni cambiamos tus actividades.' : 'Read only. We never post to your account or change your activities.' },
    { title: es ? 'Calculamos tu año' : 'We crunch your year', body: es ? 'Tomamos tus carreras de 2026 (y las de 2025 para comparar). Tarda unos segundos.' : 'We take your 2026 runs (and 2025 to compare). It takes a few seconds.' },
    {
      title: es ? 'Tus Stats' : 'Your Stats',
      body: es
        ? 'Recibe el detalle de tus estadísticas y, si quieres, pide una figura coleccionable estilo action figure para presumir tu año junto a tu medallero.'
        : 'Get the full breakdown of your stats and, if you like, order a collectible action figure to show off your year next to your medals.',
    },
  ];

  return (
    <>
      <Header locale={locale} />
      <main>
        <section className="hero">
          <div className="hero__bg" aria-hidden />
          <div className="hero__overlay" aria-hidden />
          <div className="hero__content">
            <div>
              <h1 className="hero__title">We Runners</h1>
              <p className="hero__subtitle">{es ? 'Tus Stats 2026' : 'Your 2026 Stats'}</p>
            </div>
            <p className="hero__body">
              {es
                ? 'Conecta tu Strava para ver el detalle de tus actividades y comparar tu año contra el anterior.'
                : 'Connect your Strava to see the detail of your activities and compare your year against the last one.'}
            </p>
            {errorText && (
              <p role="alert" style={{ background: 'var(--off-white)', color: 'var(--navy)', padding: 16, margin: 0, maxWidth: 560 }}>
                {errorText}
              </p>
            )}
            {session ? (
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                <a href="/2026" className="btn btn--neon">{es ? 'Ver mi 2026' : 'See my 2026'}</a>
                <form action="/api/strava/disconnect" method="post">
                  <button type="submit" className="btn btn--ghost">{es ? 'Desconectar Strava' : 'Disconnect Strava'}</button>
                </form>
              </div>
            ) : (
              <ConnectWithStrava placement={errorText ? 'retry' : 'hero'} locale={locale} accepted={acceptedTerms} />
            )}
            <p className="hero__note">
              {es ? 'Solo lectura · puedes desconectarte cuando quieras · ' : 'Read only · disconnect any time · '}
              <a href="/privacy">{es ? 'Privacidad' : 'Privacy'}</a>
              {process.env.NODE_ENV !== 'production' && session && <> · <a href="/debug">Debug</a></>}
            </p>
          </div>
          <a href="#mas" className="hero__scroll" aria-label={es ? 'Bajar' : 'Scroll down'}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M19 9l-7 7-7-7" />
            </svg>
          </a>
        </section>

        <div id="mas" className="banner" role="img" aria-label={es ? 'Corredores cruzando la calle' : 'Runners crossing the street'}>
          <p>{es ? 'Cada kilómetro cuenta' : 'Every mile counts'}</p>
        </div>

        <section className="section section--navy">
          <div className="site-wrap">
            <p className="section__eyebrow">{es ? 'Cómo funciona' : 'How it works'}</p>
            <h2 className="section__title" style={{ marginBottom: 48 }}>{es ? 'Tres pasos, menos de un minuto.' : 'Three steps, under a minute.'}</h2>
            <div className="grid-3">
              {steps.map((s, i) => (
                <div key={s.title} className="step" style={{ display: 'grid', gap: 12 }}>
                  <span className="step__n">0{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section section--alt">
          <div className="site-wrap split">
            <div>
              <p className="section__eyebrow">{es ? 'Tus datos' : 'Your data'}</p>
              <h2 className="section__title">{es ? 'Tus carreras siguen siendo tuyas.' : 'Your runs stay yours.'}</h2>
              <p className="section__lead" style={{ marginBottom: 0 }}>
                {es ? 'Leemos lo justo para armar tus tarjetas y nada más. ' : 'We read just enough to build your cards, nothing more. '}
                <a href="/privacy">{es ? 'Lee la política completa.' : 'Read the full policy.'}</a>
              </p>
            </div>
            <ul className="checklist">
              <li>{es ? 'Solo lectura: nunca publicamos ni editamos nada en tu Strava.' : 'Read only: we never post or edit anything on your Strava.'}</li>
              <li>{es ? 'Tus tarjetas no llevan nombres, descripciones, calles ni coordenadas.' : 'Your cards carry no names, descriptions, streets or coordinates.'}</li>
              <li>{es ? 'No vendemos tus datos ni los usamos para entrenar inteligencia artificial.' : 'We never sell your data or use it to train AI.'}</li>
              <li>{es ? 'Desconectas con un clic y borramos lo que guardamos de ti.' : 'Disconnect with one click and we delete what we kept about you.'}</li>
            </ul>
          </div>
        </section>

        <section className="section section--navy">
          <div className="site-wrap split">
            <div>
              <p className="section__eyebrow">We Runners</p>
              <h2 className="section__title">{es ? 'Elige tu club de running, ¡hazlo valer!' : 'Pick your running club, make it count!'}</h2>
              <p className="section__lead" style={{ marginBottom: 0 }}>
                {es
                  ? 'We Runners es el hub global donde los clubes de running compiten, conectan y crecen. Un runner, un club: cada kilómetro que corres suma solo para el tuyo en leaderboards semanales y mensuales.'
                  : 'We Runners is the global hub where running clubs compete, connect and grow. One runner, one club: every mile you run counts only for yours on weekly and monthly leaderboards.'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <a href={appUrl('home')} className="btn btn--neon">{es ? 'Únete gratis a tu club →' : 'Join your club for free →'}</a>
              <a href={MARKETING_URL} className="btn btn--ghost">{es ? 'Conoce We Runners' : 'About We Runners'}</a>
            </div>
          </div>
        </section>
      </main>
      <Footer locale={locale} />
    </>
  );
}
