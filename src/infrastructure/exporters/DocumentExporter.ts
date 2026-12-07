import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { MinisterProfile } from '@domain/entities/MinisterProfile';
import { Series } from '@domain/entities/Series';
import { Teaching } from '@domain/entities/Teaching';
import {
  ExportedDocument,
  ExportFormat,
  IDocumentExporter,
} from '@application/ports/IDocumentExporter';

const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]+/g;

export function sanitizeFileName(rawTitle: string, extension: string): string {
  const cleaned = rawTitle
    .replace(INVALID_FILENAME_CHARS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  const base = cleaned.length > 0 ? cleaned.replace(/\s+/g, '_') : 'bosquejo_pastoral';
  return `${base}.${extension}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface ContentBlock {
  readonly kind: 'h1' | 'h2' | 'h3' | 'quote' | 'bullet' | 'paragraph';
  readonly text: string;
}

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripInlineTags(html: string): string {
  return decodeBasicEntities(html.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
}

function parseHtmlToBlocks(html: string): readonly ContentBlock[] {
  const trimmed = html.trim();
  if (!trimmed) return [];

  const blocks: ContentBlock[] = [];
  const blockRegex = /<(h1|h2|h3|p|li|blockquote)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(trimmed)) !== null) {
    const tag = (match[1] ?? 'p').toLowerCase();
    const text = stripInlineTags(match[2] ?? '');
    if (!text) continue;

    if (tag === 'h1') blocks.push({ kind: 'h1', text });
    else if (tag === 'h2') blocks.push({ kind: 'h2', text });
    else if (tag === 'h3') blocks.push({ kind: 'h3', text });
    else if (tag === 'blockquote') blocks.push({ kind: 'quote', text });
    else if (tag === 'li') blocks.push({ kind: 'bullet', text });
    else blocks.push({ kind: 'paragraph', text });
  }

  if (blocks.length === 0) {
    const fallbackLines = stripInlineTags(trimmed.replace(/<br\s*\/?>/gi, '\n'))
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    for (const line of fallbackLines) {
      blocks.push({ kind: 'paragraph', text: line });
    }
  }

  return blocks;
}

export class DocumentExporter implements IDocumentExporter {
  public async exportTeaching(
    teaching: Teaching,
    format: ExportFormat,
    series?: Series | null,
    author?: MinisterProfile | null,
  ): Promise<ExportedDocument> {
    if (format === 'markdown') {
      return this.exportMarkdown(teaching, series, author);
    }
    if (format === 'docx') {
      return this.exportDocx(teaching, series, author);
    }
    return this.exportPrintableHtml(teaching, series, author);
  }

  private formatAuthorLine(author?: MinisterProfile | null): string | null {
    if (!author) return null;
    const parts: string[] = [author.name];
    if (author.role) parts.push(author.role);
    if (author.churchName) parts.push(author.churchName);
    if (author.phone) parts.push(`Tel: ${author.phone}`);
    if (author.email) parts.push(author.email);
    return parts.join(' · ');
  }

  private exportMarkdown(
    teaching: Teaching,
    series?: Series | null,
    author?: MinisterProfile | null,
  ): ExportedDocument {
    const lines: string[] = [`# ${teaching.title}`, ''];
    const authorLine = this.formatAuthorLine(author);
    if (authorLine) lines.push(`- **Autor:** ${authorLine}`);
    if (series) lines.push(`- **Serie:** ${series.title}`);
    if (teaching.preachDate) lines.push(`- **Fecha de predicación:** ${teaching.preachDate}`);
    if (teaching.biblicalReferences.length > 0) {
      lines.push(
        `- **Pasajes base:** ${teaching.biblicalReferences.map((r) => r.toCanonical()).join(', ')}`,
      );
    }
    if (teaching.tags.length > 0) {
      lines.push(`- **Etiquetas:** ${teaching.tags.join(', ')}`);
    }
    lines.push('');

    if (teaching.summary) {
      lines.push(`> ${teaching.summary}`, '');
    }

    for (const block of parseHtmlToBlocks(teaching.content)) {
      if (block.kind === 'h1') lines.push(`# ${block.text}`, '');
      else if (block.kind === 'h2') lines.push(`## ${block.text}`, '');
      else if (block.kind === 'h3') lines.push(`### ${block.text}`, '');
      else if (block.kind === 'quote') lines.push(`> ${block.text}`, '');
      else if (block.kind === 'bullet') lines.push(`- ${block.text}`);
      else lines.push(block.text, '');
    }

    return {
      fileName: sanitizeFileName(teaching.title, 'md'),
      mimeType: 'text/markdown;charset=utf-8',
      data: lines.join('\n').trim() + '\n',
    };
  }

  private async exportDocx(
    teaching: Teaching,
    series?: Series | null,
    author?: MinisterProfile | null,
  ): Promise<ExportedDocument> {
    const children: Paragraph[] = [
      new Paragraph({ text: teaching.title, heading: HeadingLevel.TITLE }),
    ];

    const metaParts: string[] = [];
    const authorLine = this.formatAuthorLine(author);
    if (authorLine) metaParts.push(`Autor: ${authorLine}`);
    if (series) metaParts.push(`Serie: ${series.title}`);
    if (teaching.preachDate) metaParts.push(`Fecha: ${teaching.preachDate}`);
    if (teaching.biblicalReferences.length > 0) {
      metaParts.push(
        `Pasajes: ${teaching.biblicalReferences.map((r) => r.toCanonical()).join(', ')}`,
      );
    }
    if (metaParts.length > 0) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: metaParts.join(' · '), italics: true })],
        }),
      );
    }

    if (teaching.summary) {
      children.push(new Paragraph({ text: teaching.summary }));
    }

    for (const block of parseHtmlToBlocks(teaching.content)) {
      if (block.kind === 'h1') {
        children.push(new Paragraph({ text: block.text, heading: HeadingLevel.HEADING_1 }));
      } else if (block.kind === 'h2') {
        children.push(new Paragraph({ text: block.text, heading: HeadingLevel.HEADING_2 }));
      } else if (block.kind === 'h3') {
        children.push(new Paragraph({ text: block.text, heading: HeadingLevel.HEADING_3 }));
      } else if (block.kind === 'bullet') {
        children.push(new Paragraph({ text: block.text, bullet: { level: 0 } }));
      } else if (block.kind === 'quote') {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: block.text, italics: true })],
          }),
        );
      } else {
        children.push(new Paragraph({ text: block.text }));
      }
    }

    const doc = new Document({
      sections: [{ children }],
    });
    const arrayBuffer = await Packer.toArrayBuffer(doc);
    const buffer = new Uint8Array(arrayBuffer);

    return {
      fileName: sanitizeFileName(teaching.title, 'docx'),
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      data: buffer,
    };
  }

  private exportPrintableHtml(
    teaching: Teaching,
    series?: Series | null,
    author?: MinisterProfile | null,
  ): ExportedDocument {
    const bodyHtml = parseHtmlToBlocks(teaching.content)
      .map((block) => {
        const safe = escapeHtml(block.text);
        if (block.kind === 'h1') return `<h1>${safe}</h1>`;
        if (block.kind === 'h2') return `<h2>${safe}</h2>`;
        if (block.kind === 'h3') return `<h3>${safe}</h3>`;
        if (block.kind === 'quote') return `<blockquote>${safe}</blockquote>`;
        if (block.kind === 'bullet') return `<ul><li>${safe}</li></ul>`;
        return `<p>${safe}</p>`;
      })
      .join('\n');

    const metaItems: string[] = [];
    if (series) metaItems.push(`<span><strong>Serie:</strong> ${escapeHtml(series.title)}</span>`);
    if (teaching.preachDate) {
      metaItems.push(`<span><strong>Fecha:</strong> ${escapeHtml(teaching.preachDate)}</span>`);
    }
    if (teaching.biblicalReferences.length > 0) {
      const refs = teaching.biblicalReferences.map((r) => escapeHtml(r.toCanonical())).join(', ');
      metaItems.push(`<span><strong>Pasajes:</strong> ${refs}</span>`);
    }

    const authorBlocks: string[] = [];
    if (author) {
      const primary = [author.name, author.role].filter(Boolean).map((v) => escapeHtml(String(v))).join(' — ');
      const contact = [author.churchName, author.phone ? `Tel: ${author.phone}` : null, author.email]
        .filter(Boolean)
        .map((v) => escapeHtml(String(v)))
        .join(' · ');
      authorBlocks.push(`<div class="author-card">`);
      authorBlocks.push(`<div class="author-name"><strong>Autor:</strong> ${primary}</div>`);
      if (contact) {
        authorBlocks.push(`<div class="author-contact">${contact}</div>`);
      }
      authorBlocks.push(`</div>`);
    }

    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';" />
  <title>${escapeHtml(teaching.title)}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    body { font-family: Georgia, serif; max-width: 210mm; margin: 1.5rem auto; color: #1f2937; line-height: 1.65; }
    h1 { font-size: 1.85rem; margin: 0 0 0.5rem; color: #0f172a; }
    .author-card { background: #f8fafc; border-left: 3px solid #1e3a8a; padding: 0.6rem 0.9rem; margin-bottom: 1rem; font-family: system-ui, sans-serif; font-size: 0.85rem; color: #334155; }
    .author-name { font-size: 0.9rem; color: #0f172a; }
    .author-contact { margin-top: 0.15rem; color: #475569; }
    .meta { display: flex; flex-wrap: wrap; gap: 1rem; font-size: 0.9rem; color: #475569; border-bottom: 1px solid #cbd5e1; padding-bottom: 0.75rem; margin-bottom: 1.5rem; }
    blockquote { border-left: 3px solid #b45309; background: #fffbeb; padding: 0.5rem 1rem; color: #334155; font-style: italic; }
    @media print { body { margin: 0; max-width: none; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(teaching.title)}</h1>
  ${authorBlocks.join('\n  ')}
  <div class="meta">${metaItems.join('')}</div>
  ${teaching.summary ? `<p><em>${escapeHtml(teaching.summary)}</em></p>` : ''}
  ${bodyHtml}
</body>
</html>`;

    return {
      fileName: sanitizeFileName(teaching.title, 'html'),
      mimeType: 'text/html;charset=utf-8',
      data: html,
    };
  }
}
