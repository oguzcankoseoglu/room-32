// GitHub Pages caches index.html. An update is always opt-in, even mid-session.
const appBuild = document.querySelector('meta[name=app-build]').content;
function watchForUpdates() {
  if (embeddedReader || !/^https?:$/.test(location.protocol)) return;
  const button = $('checkBuild');
  button.hidden = false;
  button.title = 'Room 32 · ' + appBuild;
  let dismissed,
    checkedAt = 0;
  async function check(manual = false) {
    if (button.disabled || document.hidden || (!manual && Date.now() - checkedAt < 60000)) return;
    checkedAt = Date.now();
    button.disabled = true;
    try {
      const response = await fetch('./version.json?check=' + checkedAt, {
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) throw Error();
      const { version } = await response.json();
      if (typeof version !== 'string' || !/^[a-f0-9]{12}$/.test(version)) throw Error();
      if (version === appBuild) {
        $('update').hidden = true;
        if (manual) notify('You have the latest version of Room 32.');
      } else if (manual || version !== dismissed) {
        const next = new URL(location.href);
        next.searchParams.set('v', version);
        $('reload').href = next.href;
        $('update').hidden = false;
        $('later').onclick = () => {
          dismissed = version;
          $('update').hidden = true;
        };
        if (manual) $('update').scrollIntoView({ block: 'center' });
      }
    } catch {
      if (manual) notify('Could not check for updates. Try again when online.');
    } finally {
      button.disabled = false;
    }
  }
  button.onclick = () => check(true);
  window.addEventListener('pageshow', () => check());
  document.addEventListener('visibilitychange', () => check());
  setInterval(() => check(), 5 * 60 * 1000);
  check();
}
