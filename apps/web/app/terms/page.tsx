import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { getLocale } from '@/lib/locale';
import { CONTACT_EMAIL } from '@/lib/site';

export const metadata: Metadata = { title: 'Terms · We Runners 2026 Stats' };

const UPDATED = { es: '12 de diciembre de 2026', en: 'December 12, 2026' };

/** Terms of use for stats.w3runn3rs.com only. Plain language; must match what the service does. */
export default async function TermsPage() {
  const locale = await getLocale();
  const es = locale === 'es';
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  const privacy = <Link href="/privacy">{es ? 'Política de privacidad' : 'Privacy Policy'}</Link>;
  return (
    <>
      <Header locale={locale} />
      <main className="prose">
        <p className="section__eyebrow">We Runners 2026 Stats</p>
        <h1>{es ? 'Términos de uso' : 'Terms of Use'}</h1>
        <p className="site-muted">{es ? `Última actualización: ${UPDATED.es}` : `Last updated: ${UPDATED.en}`}</p>

        {es ? (
          <>
            <p>
              Estos términos aplican a We Runners 2026 Stats (stats.w3runn3rs.com), un servicio gratuito de We Runners que arma un resumen de tu año
              corriendo a partir de tu cuenta de Strava. Al conectar tu Strava aceptas estos términos y nuestra {privacy}.
            </p>
            <h2>1. Qué necesitas</h2>
            <ul>
              <li>Una cuenta de Strava propia. Solo puedes conectar tu cuenta, no la de otra persona.</li>
              <li>Cumplir con la edad mínima que pide Strava para tener cuenta.</li>
            </ul>
            <h2>2. Cómo puedes usarlo</h2>
            <ul>
              <li>Para ver y compartir tus propias estadísticas, de forma personal y sin fines comerciales.</li>
              <li>No intentes acceder a los datos de otras personas, saturar el servicio con peticiones automáticas ni copiar o revender lo que muestra.</li>
              <li>Podemos suspender el acceso a quien haga mal uso del servicio.</li>
            </ul>
            <h2>3. Tus datos</h2>
            <ul>
              <li>Tus actividades siguen siendo tuyas. Las leemos solo para calcular tu resumen, como explica la {privacy}.</li>
              <li>Si compartes tus tarjetas, tú decides con quién y dónde.</li>
              <li>Puedes desconectar tu Strava cuando quieras desde la página de inicio.</li>
            </ul>
            <h2>4. Los números</h2>
            <ul>
              <li>Calculamos todo con lo que Strava nos entrega. Si una actividad está mal registrada en Strava, también lo estará aquí.</li>
              <li>Los resultados pueden diferir de los que muestran Strava u otras apps por redondeos o por cómo se cuentan las actividades.</li>
              <li>Es un resumen para disfrutar tu año, no un consejo médico ni de entrenamiento.</li>
            </ul>
            <h2>5. Disponibilidad</h2>
            <p>
              El servicio está en beta y tiene cupo limitado. Puede cambiar, pausarse o terminar sin aviso previo. Lo ofrecemos tal cual, sin garantías,
              y en la medida que permita la ley no somos responsables por daños derivados de su uso.
            </p>
            <h2>6. Strava</h2>
            <p>
              Este servicio usa la API de Strava. No está patrocinado ni respaldado por Strava. Tu cuenta de Strava se rige por los términos de Strava.
            </p>
            <h2>7. Cambios</h2>
            <p>Si cambiamos estos términos, actualizamos la fecha de arriba. Seguir usando el servicio significa que aceptas la versión vigente.</p>
            <h2>8. Ley aplicable</h2>
            <p>Estos términos se rigen por las leyes de México, con jurisdicción en la Ciudad de México.</p>
            <h2>9. Contacto</h2>
            <p>¿Dudas? Escríbenos a {mail}.</p>
          </>
        ) : (
          <>
            <p>
              These terms apply to We Runners 2026 Stats (stats.w3runn3rs.com), a free We Runners service that builds a summary of your running year
              from your Strava account. By connecting your Strava you accept these terms and our {privacy}.
            </p>
            <h2>1. What you need</h2>
            <ul>
              <li>Your own Strava account. You can only connect your account, not someone else&apos;s.</li>
              <li>To meet the minimum age Strava requires to have an account.</li>
            </ul>
            <h2>2. How you can use it</h2>
            <ul>
              <li>To see and share your own stats, for personal and non-commercial use.</li>
              <li>Do not try to access other people&apos;s data, flood the service with automated requests, or copy or resell what it shows.</li>
              <li>We may suspend access for anyone who misuses the service.</li>
            </ul>
            <h2>3. Your data</h2>
            <ul>
              <li>Your activities are still yours. We read them only to build your summary, as the {privacy} explains.</li>
              <li>If you share your cards, you decide with whom and where.</li>
              <li>You can disconnect your Strava any time from the home page.</li>
            </ul>
            <h2>4. The numbers</h2>
            <ul>
              <li>We calculate everything from what Strava gives us. If an activity is recorded wrong on Strava, it will be wrong here too.</li>
              <li>Results may differ from Strava or other apps because of rounding or how activities are counted.</li>
              <li>It is a summary to enjoy your year, not medical or training advice.</li>
            </ul>
            <h2>5. Availability</h2>
            <p>
              The service is in beta with limited spots. It may change, pause or end without notice. We offer it as is, without warranties, and to the
              extent the law allows we are not liable for damages arising from its use.
            </p>
            <h2>6. Strava</h2>
            <p>This service uses the Strava API. It is not sponsored or endorsed by Strava. Your Strava account is governed by Strava&apos;s terms.</p>
            <h2>7. Changes</h2>
            <p>If we change these terms, we update the date above. Continuing to use the service means you accept the current version.</p>
            <h2>8. Governing law</h2>
            <p>These terms are governed by the laws of Mexico, with jurisdiction in Mexico City.</p>
            <h2>9. Contact</h2>
            <p>Questions? Email us at {mail}.</p>
          </>
        )}
      </main>
      <Footer locale={locale} />
    </>
  );
}
