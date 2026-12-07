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
    licenseNotice: 'Dominio Público — Disponible 100% offline.',
  }),
  Object.freeze({
    code: 'KJV',
    name: 'King James Version (1769)',
    language: 'en',
    isOffline: false,
    licenseNotice: 'Public Domain — Consulta online con caché local.',
  }),
  Object.freeze({
    code: 'RVR1960',
    name: 'Reina-Valera 1960',
    language: 'es',
    isOffline: false,
    licenseNotice: 'Sociedades Bíblicas Unidas — Solo consulta online con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'NVI',
    name: 'Nueva Versión Internacional',
    language: 'es',
    isOffline: false,
    licenseNotice: 'Biblica — Solo consulta online con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'LBLA',
    name: 'La Biblia de las Américas',
    language: 'es',
    isOffline: false,
    licenseNotice: 'The Lockman Foundation — Solo consulta online con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'NTV',
    name: 'Nueva Traducción Viviente',
    language: 'es',
    isOffline: false,
    licenseNotice: 'Tyndale House Foundation — Solo consulta online con caché temporal LRU.',
  }),
  Object.freeze({
    code: 'ESV',
    name: 'English Standard Version',
    language: 'en',
    isOffline: false,
    licenseNotice: 'Crossway — Solo consulta online con caché temporal LRU.',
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
