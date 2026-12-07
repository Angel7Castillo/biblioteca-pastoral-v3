import { jsPDF } from 'jspdf';
import { MinisterProfile } from '@domain/entities/MinisterProfile';
import { Series } from '@domain/entities/Series';
import { Teaching } from '@domain/entities/Teaching';

export interface PdfContentBlock {
  readonly kind: 'h1' | 'h2' | 'h3' | 'quote' | 'bullet' | 'paragraph';
  readonly text: string;
}

const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;
const MARGIN_X_MM = 18;
const MARGIN_TOP_MM = 18;
const MARGIN_BOTTOM_MM = 20;
const CONTENT_WIDTH_MM = PAGE_WIDTH_MM - MARGIN_X_MM * 2;
const MAX_Y_MM = PAGE_HEIGHT_MM - MARGIN_BOTTOM_MM;

const COLOR_NAVY: readonly [number, number, number] = [15, 23, 42];
const COLOR_SAPPHIRE: readonly [number, number, number] = [30, 58, 138];
const COLOR_GOLD: readonly [number, number, number] = [180, 83, 9];
const COLOR_BODY: readonly [number, number, number] = [31, 41, 55];
const COLOR_MUTED: readonly [number, number, number] = [71, 85, 105];
const COLOR_BORDER: readonly [number, number, number] = [203, 213, 225];
const COLOR_AUTHOR_BG: readonly [number, number, number] = [248, 250, 252];
const COLOR_QUOTE_BG: readonly [number, number, number] = [255, 251, 235];

interface Cursor {
  y: number;
}

function ensureSpace(doc: jsPDF, cursor: Cursor, neededMm: number): void {
  if (cursor.y + neededMm <= MAX_Y_MM) return;
  doc.addPage('a4', 'portrait');
  cursor.y = MARGIN_TOP_MM;
}

function drawWrappedLines(
  doc: jsPDF,
  cursor: Cursor,
  lines: readonly string[],
  x: number,
  lineHeightMm: number,
): void {
  for (const line of lines) {
    ensureSpace(doc, cursor, lineHeightMm);
    doc.text(line, x, cursor.y);
    cursor.y += lineHeightMm;
  }
}

function drawHeaderAndTitle(doc: jsPDF, cursor: Cursor, title: string): void {
  doc.setFillColor(...COLOR_SAPPHIRE);
  doc.rect(MARGIN_X_MM, 10, CONTENT_WIDTH_MM * 0.72, 1.4, 'F');
  doc.setFillColor(...COLOR_GOLD);
  doc.rect(MARGIN_X_MM + CONTENT_WIDTH_MM * 0.72, 10, CONTENT_WIDTH_MM * 0.28, 1.4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...COLOR_NAVY);
  const titleLines = doc.splitTextToSize(title, CONTENT_WIDTH_MM) as string[];
  drawWrappedLines(doc, cursor, titleLines, MARGIN_X_MM, 7.5);
  cursor.y += 2;
}

function drawAuthorCard(doc: jsPDF, cursor: Cursor, author: MinisterProfile): void {
  const primary = [author.name, author.role].filter(Boolean).join(' - ');
  const contact = [
    author.churchName,
    author.phone ? `Tel: ${author.phone}` : null,
    author.email,
  ]
    .filter(Boolean)
    .join(' · ');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const primaryLines = doc.splitTextToSize(`Autor: ${primary}`, CONTENT_WIDTH_MM - 8) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const contactLines = contact
    ? (doc.splitTextToSize(contact, CONTENT_WIDTH_MM - 8) as string[])
    : [];

  const boxHeight = 6 + primaryLines.length * 4.5 + contactLines.length * 4.2;
  ensureSpace(doc, cursor, boxHeight + 4);

  const boxTop = cursor.y - 3.5;
  doc.setFillColor(...COLOR_AUTHOR_BG);
  doc.rect(MARGIN_X_MM, boxTop, CONTENT_WIDTH_MM, boxHeight, 'F');
  doc.setFillColor(...COLOR_SAPPHIRE);
  doc.rect(MARGIN_X_MM, boxTop, 1.4, boxHeight, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_NAVY);
  cursor.y += 1;
  drawWrappedLines(doc, cursor, primaryLines, MARGIN_X_MM + 4.5, 4.5);

  if (contactLines.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_MUTED);
    drawWrappedLines(doc, cursor, contactLines, MARGIN_X_MM + 4.5, 4.2);
  }
  cursor.y += 4;
}

function drawMetadata(
  doc: jsPDF,
  cursor: Cursor,
  teaching: Teaching,
  series?: Series | null,
): void {
  const metaParts: string[] = [];
  if (series) metaParts.push(`Serie: ${series.title}`);
  if (teaching.preachDate) metaParts.push(`Fecha: ${teaching.preachDate}`);
  if (teaching.biblicalReferences.length > 0) {
    metaParts.push(
      `Pasajes: ${teaching.biblicalReferences.map((r) => r.toCanonical()).join(', ')}`,
    );
  }
  if (metaParts.length === 0) return;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLOR_MUTED);
  const lines = doc.splitTextToSize(metaParts.join('   |   '), CONTENT_WIDTH_MM) as string[];
  drawWrappedLines(doc, cursor, lines, MARGIN_X_MM, 4.6);

  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_X_MM, cursor.y, MARGIN_X_MM + CONTENT_WIDTH_MM, cursor.y);
  cursor.y += 6;
}

function drawBlock(doc: jsPDF, cursor: Cursor, block: PdfContentBlock): void {
  if (block.kind === 'h1' || block.kind === 'h2' || block.kind === 'h3') {
    const fontSize = block.kind === 'h1' ? 14 : block.kind === 'h2' ? 12.5 : 11;
    const lineHeight = block.kind === 'h1' ? 6.5 : 5.8;
    cursor.y += 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize);
    doc.setTextColor(...COLOR_NAVY);
    const lines = doc.splitTextToSize(block.text, CONTENT_WIDTH_MM) as string[];
    drawWrappedLines(doc, cursor, lines, MARGIN_X_MM, lineHeight);
    cursor.y += 1.5;
    return;
  }

  if (block.kind === 'quote') {
    doc.setFont('times', 'italic');
    doc.setFontSize(10.5);
    const lines = doc.splitTextToSize(block.text, CONTENT_WIDTH_MM - 10) as string[];
    const boxHeight = lines.length * 5.2 + 4;
    ensureSpace(doc, cursor, boxHeight + 3);
    const boxTop = cursor.y - 3.5;
    doc.setFillColor(...COLOR_QUOTE_BG);
    doc.rect(MARGIN_X_MM, boxTop, CONTENT_WIDTH_MM, boxHeight, 'F');
    doc.setFillColor(...COLOR_GOLD);
    doc.rect(MARGIN_X_MM, boxTop, 1.4, boxHeight, 'F');
    doc.setTextColor(...COLOR_BODY);
    cursor.y += 0.5;
    drawWrappedLines(doc, cursor, lines, MARGIN_X_MM + 5, 5.2);
    cursor.y += 3.5;
    return;
  }

  if (block.kind === 'bullet') {
    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(...COLOR_BODY);
    const lines = doc.splitTextToSize(`- ${block.text}`, CONTENT_WIDTH_MM - 6) as string[];
    drawWrappedLines(doc, cursor, lines, MARGIN_X_MM + 4, 5.4);
    cursor.y += 1;
    return;
  }

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...COLOR_BODY);
  const lines = doc.splitTextToSize(block.text, CONTENT_WIDTH_MM) as string[];
  drawWrappedLines(doc, cursor, lines, MARGIN_X_MM, 5.5);
  cursor.y += 2.5;
}

function drawFooters(doc: jsPDF): void {
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X_MM, PAGE_HEIGHT_MM - 14, MARGIN_X_MM + CONTENT_WIDTH_MM, PAGE_HEIGHT_MM - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR_MUTED);
    doc.text('Biblioteca Pastoral', MARGIN_X_MM, PAGE_HEIGHT_MM - 9.5);
    doc.text(
      `Página ${page} de ${totalPages}`,
      MARGIN_X_MM + CONTENT_WIDTH_MM,
      PAGE_HEIGHT_MM - 9.5,
      { align: 'right' },
    );
  }
}

export function buildTeachingA4Pdf(
  teaching: Teaching,
  blocks: readonly PdfContentBlock[],
  series?: Series | null,
  author?: MinisterProfile | null,
): Uint8Array {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: false,
  });

  doc.setProperties({
    title: teaching.title,
    author: author?.name ?? 'Biblioteca Pastoral',
    subject: series?.title ?? 'Bosquejo Pastoral',
    creator: 'Biblioteca Pastoral',
  });

  const cursor: Cursor = { y: MARGIN_TOP_MM };
  drawHeaderAndTitle(doc, cursor, teaching.title);

  if (author) {
    drawAuthorCard(doc, cursor, author);
  }

  drawMetadata(doc, cursor, teaching, series);

  if (teaching.summary) {
    doc.setFont('times', 'italic');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLOR_MUTED);
    const summaryLines = doc.splitTextToSize(teaching.summary, CONTENT_WIDTH_MM) as string[];
    drawWrappedLines(doc, cursor, summaryLines, MARGIN_X_MM, 5.2);
    cursor.y += 3;
  }

  for (const block of blocks) {
    drawBlock(doc, cursor, block);
  }

  drawFooters(doc);

  return new Uint8Array(doc.output('arraybuffer'));
}
