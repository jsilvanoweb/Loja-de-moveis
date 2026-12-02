import { INITIAL_SEEDED_MEDIA } from '../data/appearanceSeed';
import type {
  CustomerReviewRecord,
  InstitutionalPage,
  MediaAssetRecord,
  MediaFolder,
  MediaUsageReference,
  StoreAppearanceConfig,
} from '../types/appearance';

const DB_NAME = 'meular_media_library_v1';
const DB_VERSION = 1;
const STORE_NAME = 'assets';
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

let memoryFallbackAssets: MediaAssetRecord[] | null = null;

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste navegador.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Erro ao abrir IndexedDB.'));
  });
}

async function readAllFromIdb(): Promise<MediaAssetRecord[]> {
  try {
    const db = await openMediaDb();
    return await new Promise<MediaAssetRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as MediaAssetRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    if (!memoryFallbackAssets) {
      memoryFallbackAssets = [...INITIAL_SEEDED_MEDIA];
    }
    return [...memoryFallbackAssets];
  }
}

async function putAssetToIdb(asset: MediaAssetRecord): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(asset);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const list = memoryFallbackAssets ?? [...INITIAL_SEEDED_MEDIA];
    const idx = list.findIndex((a) => a.id === asset.id);
    if (idx >= 0) list[idx] = asset;
    else list.unshift(asset);
    memoryFallbackAssets = list;
  }
}

async function deleteAssetFromIdb(id: string): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    if (memoryFallbackAssets) {
      memoryFallbackAssets = memoryFallbackAssets.filter((a) => a.id !== id);
    }
  }
}

async function ensureSeeded(): Promise<MediaAssetRecord[]> {
  const existing = await readAllFromIdb();
  if (existing.length === 0) {
    for (const seed of INITIAL_SEEDED_MEDIA) {
      await putAssetToIdb(seed);
    }
    return [...INITIAL_SEEDED_MEDIA];
  }
  return existing.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Não foi possível ler o arquivo enviado.'));
      }
    };
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
    reader.readAsDataURL(file);
  });
}

function measureImageDimensions(src: string): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({});
    img.src = src;
  });
}

function sanitizeFileName(name: string): string {
  return name
    .trim()
    .replace(/[^\w.\-\s]/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 80);
}

export const MEDIA_FOLDERS: MediaFolder[] = [
  'Logotipos',
  'Banners',
  'Produtos',
  'Categorias',
  'Campanhas',
  'Institucional',
  'Redes Sociais',
];

export const MediaService = {
  async listAssets(): Promise<MediaAssetRecord[]> {
    return ensureSeeded();
  },

  async uploadImageFile(
    file: File,
    folder: MediaFolder,
    altText?: string
  ): Promise<MediaAssetRecord> {
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      throw new Error(
        'Formato não suportado. Envie imagens JPG, PNG, WebP, ICO ou SVG seguro.'
      );
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('Arquivo excede o limite de 2 MB para o ambiente de demonstração.');
    }

    const dataUrl = await readFileAsDataUrl(file);
    if (file.type === 'image/svg+xml' && /<script|onload=|onerror=/i.test(atobOrRaw(dataUrl))) {
      throw new Error('Arquivo SVG bloqueado por conter código potencialmente inseguro.');
    }

    const dimensions = await measureImageDimensions(dataUrl);
    const cleanName = sanitizeFileName(file.name || 'imagem.png');
    const now = new Date().toISOString();
    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const record: MediaAssetRecord = {
      id,
      name: cleanName,
      internalRef: `media://${folder.toLowerCase().replace(/\s+/g, '-')}/${cleanName}`,
      urlOrData: dataUrl,
      folder,
      mimeType: file.type,
      sizeBytes: file.size,
      width: dimensions.width,
      height: dimensions.height,
      altText: altText?.trim() || cleanName.replace(/\.[^/.]+$/, ''),
      isSeeded: false,
      createdAt: now,
      updatedAt: now,
    };

    await putAssetToIdb(record);
    return record;
  },

  async updateAssetMetadata(
    id: string,
    updates: Partial<Pick<MediaAssetRecord, 'name' | 'altText' | 'folder'>>
  ): Promise<MediaAssetRecord | null> {
    const all = await ensureSeeded();
    const target = all.find((a) => a.id === id);
    if (!target) return null;

    const updated: MediaAssetRecord = {
      ...target,
      name: updates.name ? sanitizeFileName(updates.name) : target.name,
      altText: updates.altText !== undefined ? updates.altText.trim() : target.altText,
      folder: updates.folder ?? target.folder,
      updatedAt: new Date().toISOString(),
    };

    await putAssetToIdb(updated);
    return updated;
  },

  getAssetUsage(
    asset: MediaAssetRecord,
    config: StoreAppearanceConfig,
    pages: InstitutionalPage[],
    reviews: CustomerReviewRecord[]
  ): MediaUsageReference[] {
    const matches = (candidate?: string) =>
      Boolean(candidate && (candidate === asset.urlOrData || candidate === asset.internalRef));

    const refs: MediaUsageReference[] = [];
    if (matches(config.brand.mainLogo)) refs.push({ area: 'Marca', label: 'Logotipo Principal' });
    if (matches(config.brand.altLogo)) refs.push({ area: 'Marca', label: 'Logotipo Alternativo' });
    if (matches(config.brand.darkLogo)) refs.push({ area: 'Marca', label: 'Logotipo Fundo Escuro' });
    if (matches(config.brand.favicon)) refs.push({ area: 'Marca', label: 'Favicon' });
    if (matches(config.brand.ogShareImage)) refs.push({ area: 'Marca', label: 'Imagem OG Social' });
    if (matches(config.seo.ogImage)) refs.push({ area: 'Marca', label: 'Imagem SEO OpenGraph' });

    for (const banner of config.banners) {
      if (
        matches(banner.desktopImage) ||
        matches(banner.tabletImage) ||
        matches(banner.mobileImage)
      ) {
        refs.push({ area: 'Banner', label: banner.title || banner.id });
      }
    }

    for (const sec of config.sections) {
      const usedInItems = sec.collectionItems?.some((item) => matches(item.image));
      if (matches(sec.image) || usedInItems) {
        refs.push({ area: 'Seção da Home', label: sec.name });
      }
    }

    for (const page of pages) {
      if (matches(page.featuredImage)) {
        refs.push({ area: 'Página Institucional', label: page.title });
      }
    }

    for (const rev of reviews) {
      if (matches(rev.avatar)) {
        refs.push({ area: 'Depoimento', label: rev.customerName });
      }
    }

    return refs;
  },

  async deleteAssetIfUnused(
    asset: MediaAssetRecord,
    config: StoreAppearanceConfig,
    pages: InstitutionalPage[],
    reviews: CustomerReviewRecord[]
  ): Promise<void> {
    const usage = this.getAssetUsage(asset, config, pages, reviews);
    if (usage.length > 0) {
      const places = usage.map((u) => `${u.area}: ${u.label}`).join(', ');
      throw new Error(`Esta imagem está em uso (${places}). Substitua antes de excluir.`);
    }
    await deleteAssetFromIdb(asset.id);
  },

  formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  },
};

function atobOrRaw(dataUrl: string): string {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return dataUrl;
    const header = dataUrl.slice(0, commaIdx);
    const payload = dataUrl.slice(commaIdx + 1);
    if (header.includes('base64')) {
      return atob(payload);
    }
    return decodeURIComponent(payload);
  } catch {
    return dataUrl;
  }
}
