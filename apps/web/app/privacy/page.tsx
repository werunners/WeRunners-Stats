import type { Metadata } from 'next';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { getLocale } from '@/lib/locale';
import { DATA_EMAIL } from '@/lib/site';

export const metadata: Metadata = { title: 'Privacy · We Runners 2026 Stats' };

const UPDATED = { es: '12 de diciembre de 2026', en: 'December 12, 2026' };

/** Privacy policy for stats.w3runn3rs.com. Every statement here must match what the code does. */
export default async function PrivacyPage() {
  const locale = await getLocale();
  const es = locale === 'es';
  const mail = <a href={`mailto:${DATA_EMAIL}`}>{DATA_EMAIL}</a>;
  return (
    <>
      <Header locale={locale} />
      <main className="prose">
        <p className="section__eyebrow">We Runners 2026 Stats</p>
        <h1>{es ? 'Privacidad' : 'Privacy'}</h1>
        <p className="site-muted">{es ? `Última actualización: ${UPDATED.es}` : `Last updated: ${UPDATED.en}`}</p>

        {es ? (
          <>
            <p>
              We Runners 2026 Stats (stats.w3runn3rs.com) es un servicio de We Runners que arma un resumen de tu año corriendo a partir de tu cuenta de
              Strava. Aquí explicamos qué leemos, qué guardamos y cómo lo borras.
            </p>
            <h2>Qué leemos de Strava</h2>
            <ul>
              <li>Permisos que pedimos: lectura de tu perfil y de tus actividades, incluidas las privadas (<code>read</code>, <code>activity:read_all</code>). Nunca pedimos permiso para escribir.</li>
              <li>Tu identificador de atleta y tu nombre de usuario de Strava.</li>
              <li>La lista de tus actividades de 2025 y 2026: tipo, fecha y hora local, distancia, tiempo, desnivel, punto de inicio y el trazo resumido del mapa.</li>
              <li>De tus carreras de 2026 que pueden incluir un 5K o más, también leemos el detalle, solo para obtener tus mejores tiempos (5K, 10K, medio maratón y maratón). Todas tus carreras, de cualquier distancia, cuentan para tus estadísticas.</li>
            </ul>
            <h2>Qué hacemos con eso</h2>
            <ul>
              <li>Calculamos tus números del año y los mostramos solo a ti, en tu navegador.</li>
              <li>Solo contamos actividades de running: carrera, trail, caminadora y carrera virtual. Las demás se descartan.</li>
              <li>Con el punto de inicio de cada carrera calculamos en qué ciudad y país corriste, usando una base de ciudades de <a href="https://www.geonames.org">GeoNames</a> (CC BY 4.0) que vive en nuestro servidor; no se envía a ningún servicio externo. Solo guardamos el nombre de la ciudad, el país y cuántas carreras hiciste ahí, nunca el punto exacto.</li>
              <li>Tus tarjetas no incluyen nombres ni descripciones de actividades, calles ni coordenadas. El mapa de rutas es una imagen de intensidad sin mapa base ni ubicaciones.</li>
              <li>No vendemos tus datos, no los compartimos con otras personas y no los usamos para entrenar modelos de inteligencia artificial.</li>
              <li>La imagen para compartir se genera en tu navegador y no pasa por nuestro servidor. Tú decides si la publicas y dónde; no lleva tu nombre, tu ciudad ni coordenadas.</li>
            </ul>
            <h2>Qué guardamos y por cuánto tiempo</h2>
            <ul>
              <li>Tu sesión con Strava se guarda en una cookie cifrada en tu navegador. Expira sola y la borramos cuando te desconectas.</li>
              <li>Otra cookie recuerda la versión de esta política y de los <a href="/terms">Términos de uso</a> que aceptaste, para no pedírtelo de nuevo mientras no cambien.</li>
              <li>Para no repetir consultas a Strava, guardamos una copia temporal de las respuestas de Strava por un máximo de 7 días.</li>
              <li>Cuando te desconectas, revocamos el acceso en Strava y borramos esa copia.</li>
            </ul>
            <h2>Analítica</h2>
            <p>
              Usamos Google Analytics para medir visitas y uso del sitio (páginas vistas, dispositivo, país aproximado). Nunca
              enviamos tus datos de Strava a estas herramientas.
            </p>
            <h2>Cómo desconectarte y borrar tus datos</h2>
            <ul>
              <li>En la página de inicio, usa «Desconectar Strava».</li>
              <li>También puedes revocar el acceso desde Strava: Configuración → Mis aplicaciones.</li>
              <li>Para cualquier solicitud sobre tus datos, escríbenos a {mail}.</li>
            </ul>
            <h2>Strava</h2>
            <p>
              Este servicio usa la API de Strava. No está patrocinado ni respaldado por Strava. El uso que Strava hace de tus datos se rige por su
              propia política de privacidad.
            </p>
          </>
        ) : (
          <>
            <p>
              We Runners 2026 Stats (stats.w3runn3rs.com) is a We Runners service that builds a summary of your running year from your Strava account.
              Here is what we read, what we keep and how you delete it.
            </p>
            <h2>What we read from Strava</h2>
            <ul>
              <li>Permissions we ask for: read your profile and your activities, including private ones (<code>read</code>, <code>activity:read_all</code>). We never ask for write access.</li>
              <li>Your athlete ID and Strava username.</li>
              <li>The list of your 2025 and 2026 activities: type, local date and time, distance, time, elevation gain, start point and the summary map line.</li>
              <li>For your 2026 runs long enough to include a 5K or more, we also read the detail, only to get your best times (5K, 10K, half marathon and marathon). Every run, of any distance, counts toward your stats.</li>
            </ul>
            <h2>What we do with it</h2>
            <ul>
              <li>We calculate your numbers for the year and show them only to you, in your browser.</li>
              <li>We only count running activities: road, trail, treadmill and virtual runs. Everything else is discarded.</li>
              <li>From each run&apos;s start point we work out the city and country where you ran, using a <a href="https://www.geonames.org">GeoNames</a> city list (CC BY 4.0) that lives on our server; nothing is sent to an outside service. We keep only the city name, the country and how many runs you did there, never the exact point.</li>
              <li>Your cards include no activity names or descriptions, streets or coordinates. The routes map is an intensity image with no base map or locations.</li>
              <li>We never sell your data, share it with other people or use it to train artificial intelligence models.</li>
              <li>The share image is made in your browser and never goes through our server. You decide whether and where to post it; it carries no name, city or coordinates.</li>
            </ul>
            <h2>What we keep and for how long</h2>
            <ul>
              <li>Your Strava session is kept in an encrypted cookie in your browser. It expires on its own and we delete it when you disconnect.</li>
              <li>Another cookie remembers which version of this policy and the <a href="/terms">Terms of Use</a> you accepted, so we do not ask again until they change.</li>
              <li>To avoid repeating requests to Strava, we keep a temporary copy of Strava&apos;s responses for up to 7 days.</li>
              <li>When you disconnect, we revoke access on Strava and delete that copy.</li>
            </ul>
            <h2>Analytics</h2>
            <p>
              We use Google Analytics to measure visits and site use (pages viewed, device, approximate country). We never send
              your Strava data to these tools.
            </p>
            <h2>How to disconnect and delete your data</h2>
            <ul>
              <li>On the home page, use “Disconnect Strava”.</li>
              <li>You can also revoke access from Strava: Settings → My Apps.</li>
              <li>For any request about your data, email us at {mail}.</li>
            </ul>
            <h2>Strava</h2>
            <p>
              This service uses the Strava API. It is not sponsored or endorsed by Strava. Strava&apos;s use of your data is governed by its own privacy
              policy.
            </p>
          </>
        )}
      </main>
      <Footer locale={locale} />
    </>
  );
}
