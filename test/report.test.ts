import { describe, expect, it } from 'vitest';
import { report } from '../src/report.js';

const FAMILY = '\u{1f468}\u{200d}\u{1f469}\u{200d}\u{1f467}';
const CAFE = 'cafe\u{301}';
const KEYCAP = '1\u{fe0f}\u{20e3}';
const FLAG = '\u{1f1f9}\u{1f1fc}';
const GA = '\u{304b}\u{3099}';
const MELTING = '\u{1fae0}';
const SEOLJEONG = '\u{c124}\u{c815}';
const SEOLJEONG_JAMO = '\u{1109}\u{1165}\u{11af}\u{110c}\u{1165}\u{11bc}';
const OLD_HANGUL_JAMO = '\u{1100}\u{1161}\u{d7cb}';
const FULLWIDTH = '\u{ff21}\u{ff22}';
const EXTENSION_B = '\u{20000}';
const ZERO_WIDTH_SPACE = 'a\u{200b}b';
const CIRCLED = 'A\u{20dd}';
const SOFT_HYPHEN = 'a\u{ad}b';
const SMILEY_PAIR = '\u{1f600}\u{200d}\u{1f600}';

const missingKeys = (files: string[], ...rows: [string, boolean[]][]) =>
  report([{ kind: 'keys', files, rows: rows.map(([key, present]) => ({ key, present })) }]);

describe('report', () => {
  it('draws a column per file and a row per key some file lacks', () => {
    expect(
      report([
        {
          kind: 'keys',
          files: ['.env', '.env.example'],
          rows: [
            { key: 'API_KEY', present: [true, false] },
            { key: 'DEBUG', present: [false, true] },
          ],
        },
      ]),
    ).toBe(`Not every file has the same keys:
╔═════════╤══════════════╗
║ .env    │ .env.example ║
╟─────────┼──────────────╢
║ API_KEY │              ║
╟─────────┼──────────────╢
║         │ DEBUG        ║
╚═════════╧══════════════╝
`);
  });

  it('keeps CJK names, emoji sequences and accents written as two code points whole and lined up', () => {
    expect(
      missingKeys(
        ['設定/.env', `${FAMILY}.env`, `.env.${CAFE}`],
        ['A', [true, false, false]],
        ['B', [false, true, true]],
      ),
    ).toBe(`Not every file has the same keys:
╔═══════════╤════════╤═══════════╗
║ 設定/.env │ ${FAMILY}.env │ .env.${CAFE} ║
╟───────────┼────────┼───────────╢
║ A         │        │           ║
╟───────────┼────────┼───────────╢
║           │ B      │ B         ║
╚═══════════╧════════╧═══════════╝
`);
  });

  it('counts a keycap, a flag, kana with a separate voicing mark and a newer emoji as two columns each', () => {
    expect(
      missingKeys(
        [`${KEYCAP}.env`, `${FLAG}.env`, `${GA}.env`, `${MELTING}.env`],
        ['A', [true, false, true, false]],
        ['B', [false, true, false, true]],
      ),
    ).toBe(`Not every file has the same keys:
╔════════╤════════╤════════╤════════╗
║ ${KEYCAP}.env │ ${FLAG}.env │ ${GA}.env │ ${MELTING}.env ║
╟────────┼────────┼────────┼────────╢
║ A      │        │ A      │        ║
╟────────┼────────┼────────┼────────╢
║        │ B      │        │ B      ║
╚════════╧════════╧════════╧════════╝
`);
  });

  it('counts each Hangul syllable as two columns, composed or written as jamo', () => {
    expect(
      missingKeys(
        [`${SEOLJEONG}.env`, `${SEOLJEONG_JAMO}.env`, `${OLD_HANGUL_JAMO}.env`],
        ['A', [true, false, true]],
        ['B', [false, true, false]],
      ),
    ).toBe(`Not every file has the same keys:
╔══════════╤══════════╤════════╗
║ ${SEOLJEONG}.env │ ${SEOLJEONG_JAMO}.env │ ${OLD_HANGUL_JAMO}.env ║
╟──────────┼──────────┼────────╢
║ A        │          │ A      ║
╟──────────┼──────────┼────────╢
║          │ B        │        ║
╚══════════╧══════════╧════════╝
`);
  });

  it('counts fullwidth letters and CJK Extension B as two columns each', () => {
    expect(
      missingKeys(
        [`${FULLWIDTH}.env`, `${EXTENSION_B}.env`],
        ['A', [true, false]],
        ['B', [false, true]],
      ),
    ).toBe(`Not every file has the same keys:
╔══════════╤════════╗
║ ${FULLWIDTH}.env │ ${EXTENSION_B}.env ║
╟──────────┼────────╢
║ A        │        ║
╟──────────┼────────╢
║          │ B      ║
╚══════════╧════════╝
`);
  });

  it('gives no column to a zero width space or an enclosing mark, and one to a soft hyphen', () => {
    expect(
      missingKeys(
        [`${ZERO_WIDTH_SPACE}.env`, `${CIRCLED}.env`, `${SOFT_HYPHEN}.env`],
        ['A', [true, false, true]],
        ['B', [false, true, false]],
      ),
    ).toBe(`Not every file has the same keys:
╔════════╤═══════╤═════════╗
║ ${ZERO_WIDTH_SPACE}.env │ ${CIRCLED}.env │ ${SOFT_HYPHEN}.env ║
╟────────┼───────┼─────────╢
║ A      │       │ A       ║
╟────────┼───────┼─────────╢
║        │ B     │         ║
╚════════╧═══════╧═════════╝
`);
  });

  it('counts two emoji joined into no known sequence as two emoji', () => {
    expect(missingKeys([`${SMILEY_PAIR}.env`, '.env'], ['A', [true, false]], ['B', [false, true]]))
      .toBe(`Not every file has the same keys:
╔══════════╤══════╗
║ ${SMILEY_PAIR}.env │ .env ║
╟──────────┼──────╢
║ A        │      ║
╟──────────┼──────╢
║          │ B    ║
╚══════════╧══════╝
`);
  });

  it('shows control characters in file names as escapes, so a name cannot break a row or the terminal', () => {
    expect(missingKeys(['.env\nprod', '.env'], ['A', [true, false]], ['B', [false, true]]))
      .toBe(`Not every file has the same keys:
╔══════════════╤══════╗
║ .env\\x0aprod │ .env ║
╟──────────────┼──────╢
║ A            │      ║
╟──────────────┼──────╢
║              │ B    ║
╚══════════════╧══════╝
`);
    expect(
      report([{ kind: 'duplicates', file: '.env\u{1b}[2J\n\t\u{7f}\u{9b}', keys: ['A'] }]),
    ).toBe('.env\\x1b[2J\\x0a\\x09\\x7f\\x9b has duplicate keys: A\n');
  });

  it('names a file with duplicate keys', () => {
    expect(report([{ kind: 'duplicates', file: '.env', keys: ['A', 'B'] }])).toBe(
      '.env has duplicate keys: A, B\n',
    );
  });

  it('names the first key out of place', () => {
    expect(
      report([{ kind: 'order', file: '.env.ci', base: '.env', expected: 'B', found: 'C' }]),
    ).toBe('.env.ci has the keys of .env in another order: expected B, found C\n');
  });

  it('prints the problems in the order given', () => {
    expect(
      report([
        { kind: 'duplicates', file: '.env.ci', keys: ['A'] },
        { kind: 'order', file: '.env.ci', base: '.env', expected: 'B', found: 'C' },
      ]),
    ).toBe(
      '.env.ci has duplicate keys: A\n' +
        '.env.ci has the keys of .env in another order: expected B, found C\n',
    );
  });
});
