import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';

const SHEETS = [
  'prices',
  'join',
  'custom',
  'order',
  'player',
  'shuffle',
  'score',
  'discard',
  'unscore',
  'kooz',
  'actual',
  'payto',
  'delete',
  'pay',
  'receipt',
  'periods',
  'room',
  'remove',
  'edit',
  'erase',
  'restore',
] as const;

const params = { sheet: parseAsStringLiteral(SHEETS), of: parseAsString, price: parseAsInteger };

/**
 * The open sheet lives in the URL (?sheet=), so the phone's back button closes it.
 * `of` says whose or which one: a player or room id, or a drink's name.
 */
export function useSheet() {
  const [{ sheet, of, price }, set] = useQueryStates(params, { history: 'push', shallow: false });
  const navigate = useNavigate();
  // a double tap must not go back two screens
  const closing = useRef(false);
  useEffect(() => {
    closing.current = false;
  }, [sheet]);

  return {
    sheet,
    of,
    price,
    /** `replace` swaps the open sheet for the next step, so back skips the finished one. */
    open: (next: (typeof SHEETS)[number], extra: { of?: string; price?: number } = {}, replace = false) =>
      void set(
        { sheet: next, of: extra.of ?? null, price: extra.price ?? null },
        { history: replace ? 'replace' : 'push' },
      ),
    close: () => {
      if (closing.current) return;
      closing.current = true;
      // react-router counts its entries: at the first one there is nothing to go back to
      if (history.state?.idx) void navigate(-1);
      else void set(null, { history: 'replace' });
    },
  };
}
