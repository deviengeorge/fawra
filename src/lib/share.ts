import { toBlob } from 'html-to-image';

export async function receiptFile(node: HTMLElement, name: string, type: 'png' | 'pdf') {
  await document.fonts.ready;
  const png = await toBlob(node, { pixelRatio: 3 });
  if (!png) throw new Error('render failed');
  if (type === 'png') return new File([png], `${name}.png`, { type: 'image/png' });
  const { jsPDF } = await import('jspdf');
  const size: [number, number] = [node.offsetWidth, node.offsetHeight];
  const pdf = new jsPDF({
    unit: 'px',
    format: size,
    orientation: size[0] > size[1] ? 'landscape' : 'portrait',
    hotfixes: ['px_scaling'],
  });
  pdf.addImage(new Uint8Array(await png.arrayBuffer()), 'PNG', 0, 0, ...size);
  return new File([pdf.output('blob')], `${name}.pdf`, { type: 'application/pdf' });
}

export async function shareFile(file: File) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** True when the text went to the clipboard instead of a share sheet. */
export async function shareText(text: string) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return false;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  await navigator.clipboard.writeText(text);
  return true;
}

/** wa.me wants country code and digits only; without a number WhatsApp asks who to send to. */
export const waLink = (phone: string | undefined, text: string) => {
  const digits = (phone ?? '').replace(/\D/g, '').replace(/^00/, '').replace(/^0/, '20');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};
