import { styleText } from 'node:util';
import type { Problem } from './compare.js';

const EMOJI_SEQUENCE = /^\p{RGI_Emoji}$/v;
const EMOJI = /\p{Emoji_Presentation}/u;
const EAST_ASIAN_WIDE =
  /[\u{1100}-\u{115f}\u{2329}\u{232a}\u{2e80}-\u{303e}\u{3040}-\u{3247}\u{3250}-\u{4dbf}\u{4e00}-\u{a4c6}\u{a960}-\u{a97c}\u{ac00}-\u{d7a3}\u{f900}-\u{faff}\u{fe10}-\u{fe19}\u{fe30}-\u{fe6b}\u{ff01}-\u{ff60}\u{ffe0}-\u{ffe6}\u{1b000}\u{1b001}\u{1f200}-\u{1f251}\u{20000}-\u{3fffd}]/u;
const ZERO_WIDTH = /[\p{Mn}\p{Me}[\p{Cf}--\u{ad}]\u{1160}-\u{11ff}\u{d7b0}-\u{d7ff}]/v;
const CONTROL = /\p{Cc}/gu;
const graphemes = new Intl.Segmenter();

const columns = (char: string): number =>
  ZERO_WIDTH.test(char) ? 0 : EAST_ASIAN_WIDE.test(char) || EMOJI.test(char) ? 2 : 1;

const width = (text: string): number => {
  let total = 0;
  for (const { segment } of graphemes.segment(text)) {
    if (EMOJI_SEQUENCE.test(segment)) total += 2;
    else for (const char of segment) total += columns(char);
  }
  return total;
};

const visible = (name: string): string =>
  name.replace(CONTROL, (char) => `\\x${char.charCodeAt(0).toString(16).padStart(2, '0')}`);

const green = (text: string): string => styleText('green', text);

const fileName = (name: string): string => green(visible(name));

const grid = (header: string[], body: string[][]): string => {
  const rows = [header, ...body];
  const sizes = header.map((_, column) => Math.max(...rows.map((row) => width(row[column]))));
  const rule = (left: string, joint: string, right: string, fill: string): string =>
    left + sizes.map((size) => fill.repeat(size + 2)).join(joint) + right + '\n';
  const line = (cells: string[], paint = (cell: string) => cell): string =>
    `║ ${cells.map((cell, column) => paint(cell) + ' '.repeat(sizes[column] - width(cell))).join(' │ ')} ║\n`;
  return (
    rule('╔', '╤', '╗', '═') +
    [line(header, green), ...body.map((row) => line(row))].join(rule('╟', '┼', '╢', '─')) +
    rule('╚', '╧', '╝', '═')
  );
};

const render = (problem: Problem): string => {
  switch (problem.kind) {
    case 'keys':
      return (
        'Not every file has the same keys:\n' +
        grid(
          problem.files.map(visible),
          problem.rows.map((row) => row.present.map((has) => (has ? row.key : ''))),
        )
      );
    case 'duplicates':
      return `${fileName(problem.file)} has duplicate keys: ${problem.keys.join(', ')}\n`;
    case 'order':
      return `${fileName(problem.file)} has the keys of ${fileName(problem.base)} in another order: expected ${problem.expected}, found ${problem.found}\n`;
  }
};

export const report = (problems: Problem[]): string => problems.map(render).join('');
