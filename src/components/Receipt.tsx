import { useEffect, useState } from 'react';
import type { BillLine } from '../lib/money';
import { receiptImage, receiptLayout } from '../lib/receiptImage';
import { shareFile, waLink } from '../lib/share';
import { playerText } from '../lib/summary';
import type { Session } from '../lib/types';
import { useStore } from '../store';
import { avatarUri } from './Avatar';
import { Dialog } from './Dialog';

export function Receipt({ session, line, onClose }: { session: Session; line: BillLine; onClose: () => void }) {
  const { data } = useStore();
  const [image, setImage] = useState<{ file: File; url: string; detailed: boolean } | null>(null);
  // which version could not be drawn, so the error does not follow the other one
  const [failedFor, setFailedFor] = useState<boolean | null>(null);
  const [detailed, setDetailed] = useState(false);

  // built up front: iOS rejects navigator.share after slow async work
  useEffect(() => {
    let closed = false;
    receiptImage(session, line, avatarUri(line.id), detailed, data.payTo).then(
      (file) => {
        if (!closed) setImage({ file, url: URL.createObjectURL(file), detailed });
      },
      () => {
        if (!closed) setFailedFor(detailed);
      },
    );
    return () => {
      closed = true;
    };
    // redraw per player and layout only: session and line are new objects on every render
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [line.id, detailed]);
  // the old picture stays on screen until the new one is ready
  useEffect(
    () => () => {
      if (image) URL.revokeObjectURL(image.url);
    },
    [image],
  );

  // never send the other version while this one is drawn
  const ready = image?.detailed === detailed;
  const failed = !ready && failedFor === detailed;
  const shown = receiptLayout(session, line, detailed, data.payTo);
  const tallest = receiptLayout(session, line, true, data.payTo); // the session cannot change while this dialog is open

  return (
    <Dialog title="الإيصال" onClose={onClose}>
      <button
        className={detailed ? 'toggle on' : 'toggle'}
        aria-pressed={detailed}
        onClick={() => setDetailed(!detailed)}
      >
        بالتفاصيل: لعب مع مين وإمتى
      </button>
      {/* frame sized for the detailed version, so switching moves nothing below it */}
      <div className="receipt-frame" style={{ aspectRatio: `${tallest.width} / ${tallest.height}` }}>
        <div
          className="receipt"
          style={{
            aspectRatio: `${shown.width} / ${shown.height}`,
            width: `min(100cqw, 100cqh * ${shown.width / shown.height})`,
          }}
        >
          {image && <img src={image.url} alt={`إيصال ${line.name}: ${line.total} ج`} />}
        </div>
      </div>
      {failed && <p className="error">معرفناش نعمل الصورة. ابعتها رسالة.</p>}
      <button className={image ? 'disabled:opacity-100' : ''} disabled={!ready} onClick={() => shareFile(image!.file)}>
        {image || failed ? 'ابعت صورة' : 'بيتجهز…'}
      </button>
      <a
        className="button"
        target="_blank"
        rel="noopener"
        href={waLink(
          data.players.find((p) => p.id === line.id)?.phone,
          playerText(session, line, false, detailed, data.payTo),
        )}
      >
        ابعت رسالة
      </a>
    </Dialog>
  );
}
