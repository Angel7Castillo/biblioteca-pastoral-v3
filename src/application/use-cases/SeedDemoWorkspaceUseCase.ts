import { ManageBibleNotesUseCase } from './ManageBibleNotesUseCase';
import { ManageSeriesUseCase } from './ManageSeriesUseCase';
import { ManageTeachingsUseCase } from './ManageTeachingsUseCase';
import { CreateBibleNoteInput, CreateSeriesInput, CreateTeachingInput } from '../dtos/InputDTOs';

export interface SeedDemoResult {
  readonly seeded: boolean;
  readonly seriesCount: number;
  readonly teachingsCount: number;
  readonly notesCount: number;
}

const DEMO_SERIES: readonly Omit<CreateSeriesInput, 'userId'>[] = Object.freeze([
  {
    title: 'Epístola a los Romanos — Vida en la Gracia',
    description: 'Serie expositiva sobre la justificación por la fe, los dones espirituales y el servicio cristiano.',
    color: '#1D4ED8',
    startDate: '2026-04-05',
    endDate: '2026-05-31',
  },
  {
    title: 'Salmos de Confianza y Consuelo',
    description: 'Estudios pastorales para fortalecer la fe de la congregación en tiempos de prueba.',
    color: '#0F766E',
    startDate: '2026-06-07',
    endDate: '2026-06-28',
  },
]);

function buildDemoTeachings(
  userId: string,
  romanosSeriesId: string,
  salmosSeriesId: string,
): readonly CreateTeachingInput[] {
  return [
    {
      userId,
      title: 'El Servicio Según la Medida de la Fe',
      summary: 'Cómo ejercer los dones que Dios concede por gracia para edificación fiel de la iglesia.',
      biblicalReferences: ['Romanos 12:6-8'],
      tags: ['dones', 'servicio', 'romanos', 'ministerio'],
      seriesId: romanosSeriesId,
      seriesOrder: 1,
      status: 'COMPLETED',
      preachDate: '2026-04-12',
      isFavorite: true,
      content:
        '<h2>Introducción</h2>' +
        '<p>En Romanos 12, el apóstol Pablo une la doctrina de la gracia con la práctica diaria del cuerpo de Cristo. Los dones no nacen del mérito humano, sino de la gracia soberana de Dios.</p>' +
        '<blockquote><strong>Nota Strong G5485 (χάρις / charis):</strong> Gracia divina que capacita al creyente para el ejercicio fiel del ministerio.</blockquote>' +
        '<h2>I. El Origen de los Dones en la Gracia</h2>' +
        '<p>Todo servicio en la congregación procede del mismo Señor. Reconocer el origen divino del don elimina la competencia y cultiva la humildad pastoral.</p>' +
        '<h2>II. La Fidelidad en la Enseñanza Bíblica</h2>' +
        '<p>Quien enseña debe ocuparse con diligencia en la hermenéutica sana y en la exposición clara del texto sagrado, sirviendo como puente entre la Escritura y la iglesia.</p>' +
        '<h2>III. Aplicación Pastoral a la Congregación</h2>' +
        '<ul><li>Identifica el don que Dios ha confiado a tu vida.</li><li>Ejércelo con constancia, sobriedad y amor hacia los hermanos.</li></ul>',
    },
    {
      userId,
      title: 'Jehová es mi Pastor: Confianza en Todo Valle',
      summary: 'Exposición del Salmo 23 sobre el cuidado personal, la dirección y la presencia constante de Dios.',
      biblicalReferences: ['Salmos 23:1-6'],
      tags: ['salmos', 'consuelo', 'confianza', 'pastorado'],
      seriesId: salmosSeriesId,
      seriesOrder: 1,
      status: 'COMPLETED',
      preachDate: '2026-06-07',
      isFavorite: true,
      content:
        '<h2>Introducción</h2>' +
        '<p>David escribe desde la experiencia dual del pastor de ovejas y del creyente dependiente del Señor. La seguridad del creyente no depende de la ausencia de valles, sino de la presencia del Pastor.</p>' +
        '<blockquote><strong>Nota Strong H7462 (רָעָה / ra&#39;ah):</strong> Pastorear, apacentar, cuidar y guiar personalmente al rebaño.</blockquote>' +
        '<h2>I. Provisión y Descanso en el Pastor (vv. 1-3)</h2>' +
        '<p>El Señor restaura el alma fatigada y guía por sendas de justicia por amor de su nombre.</p>' +
        '<h2>II. Presencia Fiel en el Valle de Sombra (v. 4)</h2>' +
        '<p>El cambio de tercera a segunda persona («tú estarás conmigo») revela intimidad en medio de la prueba.</p>' +
        '<h2>III. Esperanza Eterna en la Casa del Señor (vv. 5-6)</h2>' +
        '<p>El bien y la misericordia acompañan al creyente cada día hasta morar para siempre con Dios.</p>',
    },
    {
      userId,
      title: 'La Gracia que Salva y Prepara para Buenas Obras',
      summary: 'Estudio expositivo sobre la salvación por gracia mediante la fe y su fruto práctico en el servicio.',
      biblicalReferences: ['Efesios 2:8-10'],
      tags: ['gracia', 'salvación', 'fe', 'obras'],
      seriesId: romanosSeriesId,
      seriesOrder: 2,
      status: 'IN_PROGRESS',
      preachDate: '2026-04-19',
      isFavorite: false,
      content:
        '<h2>Introducción</h2>' +
        '<p>La salvación es completamente obra de Dios: recibida por fe, nunca comprada por mérito humano, y diseñada para producir una vida transformada.</p>' +
        '<h2>I. Salvados por Gracia por Medio de la Fe (v. 8)</h2>' +
        '<p>La fe es el instrumento que recibe el regalo de Dios; toda la gloria pertenece al Señor.</p>' +
        '<h2>II. Sin Jactancia Humana (v. 9)</h2>' +
        '<p>La gracia derriba el orgullo espiritual y nos reúne en igualdad al pie de la cruz.</p>' +
        '<h2>III. Hechura Suya para Buenas Obras (v. 10)</h2>' +
        '<p>No obramos para ser salvos, sino porque ya hemos sido renovados en Cristo Jesús.</p>',
    },
    {
      userId,
      title: 'Permanecer en la Vid para Llevar Mucho Fruto',
      summary: 'Enseñanza para discipulado sobre la comunión diaria con Cristo como fuente de fruto espiritual.',
      biblicalReferences: ['Juan 15:1-8'],
      tags: ['discipulado', 'evangelios', 'fruto', 'comunión'],
      seriesId: null,
      seriesOrder: null,
      status: 'IN_PROGRESS',
      preachDate: '2026-05-03',
      isFavorite: false,
      content:
        '<h2>Introducción</h2>' +
        '<p>En el aposento alto, Jesús prepara a sus discípulos con una imagen agrícola clara: el pámpano no produce fruto por esfuerzo aislado, sino por su unión vital con la Vid.</p>' +
        '<blockquote><strong>Nota Strong G3306 (μένω / meno):</strong> Permanecer, morar, continuar habitando de manera estable.</blockquote>' +
        '<h2>I. El Cuidado del Labrador (vv. 1-3)</h2>' +
        '<p>La poda de Dios no busca destruir, sino limpiar nuestra vida para una mayor fecundidad espiritual.</p>' +
        '<h2>II. La Necesidad Absoluta de Permanecer (vv. 4-5)</h2>' +
        '<p>«Separados de mí nada podéis hacer»: toda obra ministerial verdadera nace de la comunión íntima con Cristo.</p>' +
        '<h2>III. Fruto que Glorifica al Padre (vv. 7-8)</h2>' +
        '<p>Cuando su Palabra permanece en nosotros, nuestra oración y testimonio reflejan su carácter.</p>',
    },
    {
      userId,
      title: 'Fidelidad y Perseverancia en la Predicación de la Palabra',
      summary: 'Borrador pastoral para retiro de líderes sobre el encargo de predicar la Palabra a tiempo y fuera de tiempo.',
      biblicalReferences: ['2 Timoteo 4:1-5'],
      tags: ['predicación', 'liderazgo', 'homilética', 'pastoral'],
      seriesId: null,
      seriesOrder: null,
      status: 'DRAFT',
      preachDate: '2026-05-17',
      isFavorite: false,
      content:
        '<h2>Propósito del Mensaje</h2>' +
        '<p>Animar a pastores, maestros y líderes a mantener la centralidad de las Escrituras en toda estación ministerial.</p>' +
        '<h2>I. El Encargo Solemne Delante de Dios (v. 1)</h2>' +
        '<p>El ministerio se ejerce delante de la presencia de Dios y con la mirada puesta en la venida de Cristo.</p>' +
        '<h2>II. Predicar la Palabra con Paciencia y Doctrina (v. 2)</h2>' +
        '<p>Redargüir, reprender y exhortar siempre con paciencia, claridad bíblica y amor pastoral.</p>' +
        '<h2>III. Sobriedad y Constancia en el Llamado (v. 5)</h2>' +
        '<p>Cumplir con fidelidad el ministerio encomendado sin ceder ante el desánimo ni las modas pasajeras.</p>',
    },
  ];
}

function buildDemoNotes(userId: string): readonly CreateBibleNoteInput[] {
  return [
    {
      userId,
      reference: 'Romanos 12:6',
      content:
        'Strong G5485 (χάρις / charis): La gracia no solo perdona, sino que capacita activamente para servir con los dones en la iglesia.',
      tags: ['strong', 'gracia', 'dones'],
    },
    {
      userId,
      reference: 'Salmos 23:1',
      content:
        'Strong H7462 (רָעָה / ra\'ah): Imagen del pastor cercano que conoce, alimenta y defiende personalmente a cada oveja.',
      tags: ['strong', 'salmos', 'consuelo'],
    },
    {
      userId,
      reference: 'Juan 15:5',
      content:
        'Strong G3306 (μένω / meno): Permanecer implica comunión continua en la Palabra y la oración, no visitas ocasionales.',
      tags: ['strong', 'discipulado', 'fruto'],
    },
  ];
}

export class SeedDemoWorkspaceUseCase {
  public constructor(
    private readonly series: ManageSeriesUseCase,
    private readonly teachings: ManageTeachingsUseCase,
    private readonly notes: ManageBibleNotesUseCase,
  ) {}

  public async execute(userId: string): Promise<SeedDemoResult> {
    const existingTeachings = await this.teachings.list({ userId });
    const existingSeries = await this.series.listByUser(userId);
    if (existingTeachings.length > 0 || existingSeries.length > 0) {
      return { seeded: false, seriesCount: 0, teachingsCount: 0, notesCount: 0 };
    }

    const createdSeries = [];
    for (const item of DEMO_SERIES) {
      createdSeries.push(await this.series.create({ ...item, userId }));
    }

    const firstSeries = createdSeries[0];
    const secondSeries = createdSeries[1];
    if (!firstSeries || !secondSeries) {
      return { seeded: false, seriesCount: createdSeries.length, teachingsCount: 0, notesCount: 0 };
    }

    const demoTeachings = buildDemoTeachings(
      userId,
      firstSeries.id,
      secondSeries.id,
    );
    for (const item of demoTeachings) {
      await this.teachings.create(item);
    }

    const demoNotes = buildDemoNotes(userId);
    for (const item of demoNotes) {
      await this.notes.create(item);
    }

    return {
      seeded: true,
      seriesCount: createdSeries.length,
      teachingsCount: demoTeachings.length,
      notesCount: demoNotes.length,
    };
  }
}
