import type { Locale } from '@werunners/core';

/**
 * Copy for /es/support and /en/support. Every statement here must match what the code does
 * (see the privacy page): no webhook yet, Strava cache of 7 days at most, no printed piece yet.
 *
 * Inline markup, rendered by Rich in page.tsx: **bold**, [text](url) and {email}.
 */
export type Block = { p: string } | { ol: string[] } | { ul: string[] };
export type Section = { id: string; title: string; blocks: Block[] };
export type SupportCopy = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: Section[];
  disclaimer: string;
  updated: string;
};

export const UPDATED = { es: '18 de diciembre de 2026', en: 'December 18, 2026' };

const es: SupportCopy = {
  eyebrow: 'We Runners 2026 Stats',
  title: 'Ayuda',
  intro: '¿Dudas con We Runners 2026 Stats? Aquí está todo lo que necesitas saber. Si no encuentras tu respuesta, escríbenos a {email}.',
  sections: [
    {
      id: 'conectar',
      title: 'Cómo conectar tu cuenta de Strava',
      blocks: [
        {
          ol: [
            'Entra a [stats.w3runn3rs.com](/) y toca **Connect with Strava**.',
            'Inicia sesión en Strava si te lo pide.',
            'Revisa los permisos y toca **Autorizar**. Pedimos leer tu perfil y tus actividades, incluidas las privadas, para que cuenten en tus totales. Nunca publicamos ni modificamos nada en tu cuenta.',
            'Te regresamos a We Runners 2026 Stats mientras calculamos tus números. Si tienes muchas actividades, los mejores tiempos pueden tardar unos minutos.',
          ],
        },
        { p: 'Solo contamos actividades de running: carrera, trail, caminadora y carrera virtual.' },
      ],
    },
    {
      id: 'datos',
      title: 'Qué datos usamos',
      blocks: [
        {
          ul: [
            'Tus actividades de running de 2026, y las de 2025 para comparar: distancia, tiempo, desnivel, fecha y hora, y tus mejores esfuerzos (5K, 10K, medio maratón y maratón).',
            'El punto de inicio de cada carrera, para saber en qué ciudades y países corriste, y el trazo resumido de tus rutas, para el mapa de calor. Nunca mostramos calles ni coordenadas.',
            'Con eso calculamos tus totales del año. Tus estadísticas solo las ves tú; nadie más puede verlas a menos que tú compartas tu tarjeta.',
            'No vendemos ni compartimos tus datos con anunciantes ni terceros, y no los usamos con inteligencia artificial.',
          ],
        },
        { p: 'El detalle completo está en nuestra [política de privacidad](/privacy).' },
      ],
    },
    {
      id: 'retencion',
      title: 'Cuánto tiempo los guardamos',
      blocks: [
        {
          ul: [
            'Los datos que leemos de Strava se usan para calcular tus números y no se guardan más de 7 días.',
            'Tu sesión con Strava vive en una cookie cifrada en tu navegador y expira sola.',
          ],
        },
      ],
    },
    {
      id: 'desconectar',
      title: 'Cómo desconectar Strava',
      blocks: [
        { p: 'Puedes quitarnos el acceso cuando quieras, de dos formas:' },
        {
          ul: [
            '**Desde el sitio:** en la [página de inicio](/), toca **Desconectar Strava**. Revocamos el acceso en Strava y borramos tus datos al momento.',
            '**Desde Strava:** ve a **Configuración → Mis aplicaciones** (en la web: [strava.com/settings/apps](https://www.strava.com/settings/apps)), busca **We Runners Stats** y toca **Revocar acceso**. Dejamos de leer tus actividades y la copia temporal de tus datos se borra sola en máximo 7 días.',
          ],
        },
      ],
    },
    {
      id: 'borrar',
      title: 'Borrar tus datos',
      blocks: [
        {
          p: 'Desconectar la app borra tus datos: al momento si lo haces desde el sitio, o en máximo 7 días si revocas el acceso desde Strava. Para cualquier otra solicitud sobre tus datos, escríbenos a {email}.',
        },
      ],
    },
    {
      id: 'problemas',
      title: 'Problemas frecuentes',
      blocks: [
        {
          ul: [
            '**No aparecen todas mis actividades.** Solo contamos running de 2026. Revisa que estén marcadas como carrera, trail o carrera virtual en Strava, y que hayas aceptado el permiso de actividades privadas si quieres incluirlas.',
            '**Mis mejores tiempos dicen «—».** Strava no registró esa distancia en ninguna actividad de 2026, o todavía estamos calculándolos.',
            '**Mis números siguen cargando.** Strava limita cuántas consultas podemos hacer cada 15 minutos y cada día. Regresa en un rato; lo que ya cargamos se guarda.',
            '**Dice que el cupo está lleno.** Por ahora Strava nos permite un número limitado de atletas. Estamos abriendo más lugares; regresa pronto.',
            '**Toqué «Cancelar» al autorizar.** Vuelve a tocar **Connect with Strava**.',
          ],
        },
      ],
    },
    {
      id: 'contacto',
      title: 'Contacto',
      blocks: [{ p: '{email}. Respondemos en español e inglés.' }],
    },
  ],
  disclaimer: 'We Runners 2026 Stats es un proyecto de We Runners. No está patrocinado ni respaldado por Strava.',
  updated: `Última actualización: ${UPDATED.es}`,
};

const en: SupportCopy = {
  eyebrow: 'We Runners 2026 Stats',
  title: 'Help',
  intro: "Questions about We Runners 2026 Stats? Here's everything you need to know. If you can't find your answer, email us at {email}.",
  sections: [
    {
      id: 'connect',
      title: 'How to connect your Strava account',
      blocks: [
        {
          ol: [
            'Go to [stats.w3runn3rs.com](/) and tap **Connect with Strava**.',
            'Log in to Strava if asked.',
            'Review the permissions and tap **Authorize**. We ask to read your profile and your activities, including private ones, so they count toward your totals. We never post or change anything in your account.',
            'We bring you back to We Runners 2026 Stats while we calculate your numbers. If you have lots of activities, best times can take a few minutes.',
          ],
        },
        { p: 'We only count running activities: run, trail run, treadmill and virtual run.' },
      ],
    },
    {
      id: 'data',
      title: 'What data we use',
      blocks: [
        {
          ul: [
            'Your 2026 running activities, and your 2025 ones to compare: distance, time, elevation, date and time, and your best efforts (5K, 10K, half marathon and marathon).',
            'The start point of each run, to know which cities and countries you ran in, and the summary line of your routes, for the heatmap. We never show streets or coordinates.',
            'We use them to calculate your yearly totals. Only you can see your stats, unless you choose to share your card.',
            'We never sell or share your data with advertisers or third parties, and we never use it with artificial intelligence.',
          ],
        },
        { p: 'All the details are in our [privacy policy](/privacy).' },
      ],
    },
    {
      id: 'retention',
      title: 'How long we keep it',
      blocks: [
        {
          ul: [
            'Data we read from Strava is used to calculate your numbers and is kept for no more than 7 days.',
            'Your Strava session lives in an encrypted cookie in your browser and expires on its own.',
          ],
        },
      ],
    },
    {
      id: 'disconnect',
      title: 'How to disconnect Strava',
      blocks: [
        { p: 'You can remove our access at any time, in two ways:' },
        {
          ul: [
            '**From the site:** on the [home page](/), tap **Disconnect Strava**. We revoke access on Strava and delete your data right away.',
            '**From Strava:** go to **Settings → My Apps** (on the web: [strava.com/settings/apps](https://www.strava.com/settings/apps)), find **We Runners Stats** and tap **Revoke Access**. We stop reading your activities and the temporary copy of your data deletes itself within 7 days.',
          ],
        },
      ],
    },
    {
      id: 'delete',
      title: 'Delete your data',
      blocks: [
        {
          p: 'Disconnecting the app deletes your data: right away if you do it from the site, or within 7 days if you revoke access from Strava. For any other request about your data, email {email}.',
        },
      ],
    },
    {
      id: 'issues',
      title: 'Common issues',
      blocks: [
        {
          ul: [
            "**Some of my activities are missing.** We only count 2026 runs. Make sure they're set as run, trail run or virtual run in Strava, and that you allowed private activities if you want them included.",
            "**My best times show “—”.** Strava didn't record that distance in any 2026 activity, or we're still calculating it.",
            '**My numbers are still loading.** Strava limits how many requests we can make every 15 minutes and every day. Come back in a bit; what we already loaded is saved.',
            "**It says we're full.** For now Strava allows us a limited number of athletes. We're opening more spots; come back soon.",
            '**I tapped “Cancel” when authorizing.** Just tap **Connect with Strava** again.',
          ],
        },
      ],
    },
    {
      id: 'contact',
      title: 'Contact',
      blocks: [{ p: '{email}. We answer in Spanish and English.' }],
    },
  ],
  disclaimer: 'We Runners 2026 Stats is a We Runners project. It is not sponsored or endorsed by Strava.',
  updated: `Last updated: ${UPDATED.en}`,
};

export const SUPPORT: Record<Locale, SupportCopy> = { es, en };

/** Same section in the other language, so the language switch keeps the anchor. */
export const ANCHORS: Record<string, string> = Object.fromEntries(
  es.sections.flatMap((s, i) => {
    const other = en.sections[i]?.id ?? s.id;
    return [
      [s.id, other],
      [other, s.id],
    ];
  }),
);
