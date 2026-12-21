/**
 * Encodes and decodes Prism scripts into compact UTF-8 safe URL hash links
 * so shared links open and render immediately in Prism Studio without copy-pasting.
 */

export function encodePrismCode(code: string): string {
  const bytes = new TextEncoder().encode(code);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodePrismCode(encoded: string): string | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function buildLiveRenderUrl(code: string, options: { baseUrl?: string; play?: boolean } = {}): string {
  const fallbackOrigin =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const base = (options.baseUrl ?? fallbackOrigin).replace(/#.*$/, '').replace(/\?.*$/, '');
  const encoded = encodePrismCode(code);
  const playSuffix = options.play ? '&play=1' : '';
  return `${base}#prism=${encoded}${playSuffix}`;
}

export function readPrismCodeFromUrl(): { code: string; autoPlay: boolean } | null {
  if (typeof window === 'undefined') return null;

  const hash = window.location.hash;
  if (hash && hash.includes('prism=')) {
    const match = hash.match(/prism=([A-Za-z0-9_-]+)/);
    if (match?.[1]) {
      const decoded = decodePrismCode(match[1]);
      if (decoded) {
        return {
          code: decoded,
          autoPlay: /(?:^|[&?#])play=1\b/.test(hash),
        };
      }
    }
  }

  const params = new URLSearchParams(window.location.search);
  const rawParam = params.get('code');
  if (rawParam) {
    return {
      code: rawParam,
      autoPlay: params.get('play') === '1',
    };
  }

  const encodedParam = params.get('prism');
  if (encodedParam) {
    const decoded = decodePrismCode(encodedParam);
    if (decoded) {
      return {
        code: decoded,
        autoPlay: params.get('play') === '1',
      };
    }
  }

  return null;
}
