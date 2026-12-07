import DOMPurify from 'dompurify';
import { ExportedDocument } from '@application/ports/IDocumentExporter';

export function sanitizeHtml(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: [
      'h1',
      'h2',
      'h3',
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      'ul',
      'ol',
      'li',
      'blockquote',
      'hr',
      'code',
      'span',
    ],
    ALLOWED_ATTR: ['class'],
  });
}

export function downloadExportedDocument(doc: ExportedDocument): void {
  const blobPart: BlobPart =
    typeof doc.data === 'string' ? doc.data : new Uint8Array(doc.data);
  const blob = new Blob([blobPart], { type: doc.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = doc.fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function openPrintableDocument(html: string): void {
  const printWindow = window.open('', '_blank', 'noopener,noreferrer');
  if (!printWindow) return;
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 250);
}
