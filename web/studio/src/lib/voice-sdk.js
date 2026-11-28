// Samples, saved care and the body atlas work without the WebRTC client.
let pending;
export function loadVoiceSdk() {
  if (window.LivekitClient?.Room) return Promise.resolve();
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    function fail() {
      clearTimeout(timer);
      script.onload = script.onerror = null;
      script.remove();
      pending = undefined;
      reject(new Error('Could not load voice. Please try again.'));
    }
    const timer = setTimeout(fail, 12000);
    script.onload = () => {
      if (!window.LivekitClient?.Room) return fail();
      clearTimeout(timer);
      resolve();
    };
    script.onerror = fail;
    script.src = new URL('vendor/livekit-client-2.25.0.umd.js', document.baseURI).href;
    document.head.append(script);
  });
  return pending;
}
