/** Official "Connect with Strava" button (Strava Brand Guidelines), 48 px tall. */
export function ConnectWithStrava() {
  return (
    <a href="/api/strava/connect" aria-label="Connect with Strava" style={{ display: 'inline-block', lineHeight: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/strava/btn_strava_connect_with_orange.svg" alt="Connect with Strava" width={237} height={48} />
    </a>
  );
}
