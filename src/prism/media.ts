/**
 * Client-side real media asset registry (`<img>` and `<video>`) for Prism v4.
 * Loads, caches, and tracks user-uploaded or URL-referenced photographs and
 * video clips so canvas rendering and exports composite real pixels at 60fps.
 */

export interface MediaAssetEntry {
  url: string;
  kind: 'image' | 'video';
  label?: string;
  status: 'loading' | 'ready' | 'error';
  image?: HTMLImageElement;
  video?: HTMLVideoElement;
  naturalWidth: number;
  naturalHeight: number;
  duration?: number;
  objectUrl?: string;
}

type ReadyListener = (url: string) => void;

export class PrismMediaRegistry {
  private entries = new Map<string, MediaAssetEntry>();
  private listeners = new Set<ReadyListener>();
  private aliases = new Map<string, string>(); // e.g. 'slot-1' or shot name -> blob url

  subscribe(listener: ReadyListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(url: string): void {
    for (const fn of this.listeners) fn(url);
  }

  registerAlias(alias: string, url: string): void {
    this.aliases.set(alias.toLowerCase(), url);
    this.emit(url);
  }

  resolveUrl(urlOrAlias: string): string {
    return this.aliases.get(urlOrAlias.toLowerCase()) ?? urlOrAlias;
  }

  isVideoUrl(url: string): boolean {
    if (url.startsWith('data:video/')) return true;
    const entry = this.entries.get(this.resolveUrl(url));
    if (entry) return entry.kind === 'video';
    return /\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i.test(url);
  }

  registerUploadedFile(file: File): { url: string; kind: 'image' | 'video'; label: string } {
    const kind: 'image' | 'video' = file.type.startsWith('video/') ? 'video' : 'image';
    const objectUrl = URL.createObjectURL(file);
    this.load(objectUrl, kind, file.name, objectUrl);
    return { url: objectUrl, kind, label: file.name };
  }

  get(urlOrAlias: string): MediaAssetEntry | undefined {
    const key = this.resolveUrl(urlOrAlias);
    return this.entries.get(key);
  }

  ensureLoaded(urlOrAlias: string, hintKind?: 'image' | 'video'): MediaAssetEntry | undefined {
    if (typeof document === 'undefined' || !urlOrAlias) return undefined;
    const url = this.resolveUrl(urlOrAlias);
    const existing = this.entries.get(url);
    if (existing) return existing;
    const kind: 'image' | 'video' =
      hintKind ??
      (/\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i.test(url) || url.startsWith('data:video/')
        ? 'video'
        : 'image');
    return this.load(url, kind);
  }

  private load(
    url: string,
    kind: 'image' | 'video',
    label?: string,
    objectUrl?: string
  ): MediaAssetEntry {
    const entry: MediaAssetEntry = {
      url,
      kind,
      label,
      status: 'loading',
      naturalWidth: 0,
      naturalHeight: 0,
      objectUrl,
    };
    this.entries.set(url, entry);

    if (kind === 'image') {
      const img = new Image();
      if (/^https?:\/\//i.test(url)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        entry.status = 'ready';
        entry.image = img;
        entry.naturalWidth = img.naturalWidth || img.width;
        entry.naturalHeight = img.naturalHeight || img.height;
        this.emit(url);
      };
      img.onerror = () => {
        entry.status = 'error';
        this.emit(url);
      };
      img.src = url;
      entry.image = img;
    } else {
      const video = document.createElement('video');
      if (/^https?:\/\//i.test(url)) {
        video.crossOrigin = 'anonymous';
      }
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.loop = true;
      video.onloadeddata = () => {
        entry.status = 'ready';
        entry.video = video;
        entry.naturalWidth = video.videoWidth;
        entry.naturalHeight = video.videoHeight;
        entry.duration = Number.isFinite(video.duration) ? video.duration : undefined;
        this.emit(url);
      };
      video.onseeked = () => {
        this.emit(url);
      };
      video.onerror = () => {
        entry.status = 'error';
        this.emit(url);
      };
      video.src = url;
      video.load();
      entry.video = video;
    }

    return entry;
  }

  /**
   * Synchronously get a drawable image/video element for canvas rendering,
   * seeking video clips deterministically when time changes.
   */
  getDrawable(
    urlOrAlias: string,
    hintKind?: 'image' | 'video',
    desiredVideoTime?: number
  ): {
    status: 'loading' | 'ready' | 'error';
    source?: HTMLImageElement | HTMLVideoElement;
    width: number;
    height: number;
    label?: string;
  } {
    const entry = this.ensureLoaded(urlOrAlias, hintKind);
    if (!entry) return { status: 'loading', width: 0, height: 0 };

    if (entry.kind === 'image') {
      if (entry.status === 'ready' && entry.image) {
        return {
          status: 'ready',
          source: entry.image,
          width: entry.naturalWidth,
          height: entry.naturalHeight,
          label: entry.label,
        };
      }
      return { status: entry.status, width: 0, height: 0, label: entry.label };
    }

    // Video clip
    const video = entry.video;
    if (entry.status === 'ready' && video) {
      if (desiredVideoTime !== undefined && entry.duration && entry.duration > 0) {
        const target = ((desiredVideoTime % entry.duration) + entry.duration) % entry.duration;
        if (Math.abs(video.currentTime - target) > 0.08) {
          try {
            video.currentTime = target;
          } catch {
            // Ignore seek errors while buffering
          }
        }
      }
      return {
        status: 'ready',
        source: video,
        width: entry.naturalWidth,
        height: entry.naturalHeight,
        label: entry.label,
      };
    }

    return { status: entry.status, width: 0, height: 0, label: entry.label };
  }

  listUploaded(): MediaAssetEntry[] {
    return Array.from(this.entries.values()).filter((e) => Boolean(e.objectUrl));
  }

  dispose(): void {
    for (const entry of this.entries.values()) {
      if (entry.objectUrl) {
        URL.revokeObjectURL(entry.objectUrl);
      }
    }
    this.entries.clear();
    this.aliases.clear();
    this.listeners.clear();
  }
}

export const sharedMediaRegistry = new PrismMediaRegistry();
