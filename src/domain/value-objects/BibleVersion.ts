import { ValidationError } from '../errors/DomainError';

export interface BibleVersionInfo {
  readonly code: string;
  readonly name: string;
  readonly language: 'es' | 'en' | 'pt' | 'de' | 'fr' | 'la';
  readonly isOffline: boolean;
  readonly licenseNotice: string;
}

export const OFFLINE_DEFAULT_VERSION = 'RVR1909';

export const BIBLE_VERSION_CATALOG: readonly BibleVersionInfo[] = Object.freeze([
  Object.freeze({
    code: 'RVR1909',
    name: 'Reina-Valera 1909',
    language: 'es',
    isOffline: true,
    licenseNotice: 'Dominio Público Universal — Disponible 100% offline sin conexión.',
  }),
  Object.freeze({
    code: 'RVR1960',
    name: 'Reina-Valera 1960',
    language: 'es',
    isOffline: false,
    licenseNotice: '© Sociedades Bíblicas Unidas (1960) — Consulta online vía API con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'NTV',
    name: 'Nueva Traducción Viviente',
    language: 'es',
    isOffline: false,
    licenseNotice: '© Tyndale House Foundation — Consulta online vía API con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'LBLA',
    name: 'La Biblia de las Américas',
    language: 'es',
    isOffline: false,
    licenseNotice: '© The Lockman Foundation — Consulta online vía API con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'NVI',
    name: 'Nueva Versión Internacional',
    language: 'es',
    isOffline: false,
    licenseNotice: '© Biblica, Inc. — Consulta online vía API con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'PDT',
    name: 'Palabra de Dios para Todos',
    language: 'es',
    isOffline: false,
    licenseNotice: '© WBTC — Consulta online vía API con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'DHH',
    name: 'Dios Habla Hoy',
    language: 'es',
    isOffline: false,
    licenseNotice: '© Sociedades Bíblicas Unidas — Consulta online vía API con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'TLA',
    name: 'Traducción en Lenguaje Actual',
    language: 'es',
    isOffline: false,
    licenseNotice: '© Sociedades Bíblicas Unidas — Consulta online vía API con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'BEAR1569',
    name: 'Biblia del Oso (1569)',
    language: 'es',
    isOffline: false,
    licenseNotice: 'Dominio Público Histórico (Casiodoro de Reina, 1569) — Consulta online con caché LRU.',
  }),
  Object.freeze({
    code: 'VULGATA',
    name: 'Vulgata Latina',
    language: 'la',
    isOffline: false,
    licenseNotice: 'Dominio Público Histórico — Consulta online con caché LRU.',
  }),
  Object.freeze({
    code: 'KJV',
    name: 'King James Version (1769)',
    language: 'en',
    isOffline: false,
    licenseNotice: 'Public Domain — Consulta online con caché LRU.',
  }),
  Object.freeze({
    code: 'ESV',
    name: 'English Standard Version',
    language: 'en',
    isOffline: false,
    licenseNotice: '© Crossway — Consulta online vía API con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'NASB',
    name: 'New American Standard Bible',
    language: 'en',
    isOffline: false,
    licenseNotice: '© The Lockman Foundation — Consulta online vía API con caché temporal LRU.',
  }),
]);

export class BibleVersion {
  public readonly info: BibleVersionInfo;

  private constructor(info: BibleVersionInfo) {
    this.info = info;
    Object.freeze(this);
  }

  public static fromCode(code: string): BibleVersion {
    const normalized = code.trim().toUpperCase();
    const found = BIBLE_VERSION_CATALOG.find((v) => v.code === normalized);
    if (!found) {
      throw new ValidationError(`Versión bíblica no soportada: "${code}"`);
    }
    return new BibleVersion(found);
  }

  public static defaultOffline(): BibleVersion {
    return BibleVersion.fromCode(OFFLINE_DEFAULT_VERSION);
  }
}
