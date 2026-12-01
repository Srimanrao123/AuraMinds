import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function metaPixelHtmlPlugin(pixelId: string): Plugin {
  return {
    name: 'inject-meta-pixel-head',
    transformIndexHtml(html) {
      if (!pixelId) {
        return html.replace('<!-- META_PIXEL_SNIPPET -->', '');
      }

      const snippet = `<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${pixelId}');
fbq('track', 'PageView');
fbq('track', 'Lead');
</script>
<noscript><img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1"
/></noscript>
<!-- End Meta Pixel Code -->`;

      return html.replace('<!-- META_PIXEL_SNIPPET -->', snippet);
    },
  };
}

// Booking form endpoint used before env variables existed. Kept as a fallback so the
// "Book Free Trial" form never silently stops saving leads if the env variable is missing.
const DEFAULT_GOOGLE_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxMkLnK86gOHDcyjyO2duiob5eVSnpcAN5ija3et0Uo28IJsJXkTUrAXuWtFtZgrks/exec';

/** Replaces %%NAME%% placeholders in index.html with values from .env (as JSON-safe strings). */
function htmlEnvPlugin(values: Record<string, string>): Plugin {
  return {
    name: 'inject-html-env',
    transformIndexHtml(html) {
      return html.replace(/%%([A-Z0-9_]+)%%/g, (match, key: string) =>
        key in values ? JSON.stringify(values[key]).slice(1, -1) : match,
      );
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['REACT_APP_', 'VITE_']);
  const pixelId =
    env.REACT_APP_FACEBOOK_PIXEL_ID?.trim() ||
    env.VITE_FACEBOOK_PIXEL_ID?.trim() ||
    '';

  const htmlEnv = {
    VITE_GOOGLE_SCRIPT_URL: env.VITE_GOOGLE_SCRIPT_URL?.trim() || DEFAULT_GOOGLE_SCRIPT_URL,
    // Same Apps Script Web App as the booking form once Code.gs is redeployed; empty = chatbot shows a fallback message.
    VITE_CHATBOT_URL: env.VITE_CHATBOT_URL?.trim() || '',
  };

  return {
    plugins: [react(), metaPixelHtmlPlugin(pixelId), htmlEnvPlugin(htmlEnv)],
    envPrefix: ['VITE_', 'REACT_APP_'],
  };
});
