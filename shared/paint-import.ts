/**
 * The messages between the browser and the server for the AI-assisted paint
 * import (server/paint-import.ts). Both sides import these types from here.
 */
import type { PaintKind } from './paints.ts';

/** Fields the AI may fill in from its own knowledge; it lists them in `guessed`. */
export const PAINT_GUESS_FIELDS = ['maker', 'range', 'name', 'code', 'kind', 'finish', 'hex'] as const;

export type PaintGuessField = typeof PAINT_GUESS_FIELDS[number];

/** One line of the user's list, numbered from 1. */
export interface ImportLine { n: number; text: string }

/** One paint as the AI describes it. `guessed` lists the fields filled in from the AI's own knowledge. */
export interface PaintWire {
  /** The AI's own short id in a read answer (p1, p2 …), so questions can point to it. */
  id: string | null;
  lines: number[];
  maker: string | null;
  range: string | null;
  name: string;
  code: string | null;
  kind: PaintKind;
  finish: string | null;
  hex: string | null;
  own: 'owns' | 'not_owned';
  guessed: PaintGuessField[];
  unsure: string | null;
}

export interface PaintQuestionWire {
  text: string;
  /** Paint ids (read) or row refs (discuss) the question is about. */
  refs: string[];
  options: string[];
}

export type PaintChangeWire =
  | { op: 'update'; ref: string; set: Partial<Record<PaintGuessField | 'own', string | null>>; guessed: PaintGuessField[]; unsure?: string | null; include?: boolean }
  | { op: 'add'; paint: PaintWire }
  | { op: 'remove'; ref: string; reason: string | null };

export type PaintInterpretRequest =
  | { mode: 'read'; lines: ImportLine[]; context: ImportLine[]; note: string }
  | { mode: 'discuss'; table: string; unused_lines: ImportLine[]; questions: { id: string; text: string }[];
      history: { role: 'user' | 'assistant'; text: string }[]; message: string; note: string };

export interface PaintReadResult {
  mode: 'read';
  message: string;
  paints: PaintWire[];
  skipped: { line: number; reason: string }[];
  questions: PaintQuestionWire[];
  model: string;
}

export interface PaintDiscussResult {
  mode: 'discuss';
  message: string;
  changes: PaintChangeWire[];
  /** Question ids the user's message answered. */
  answered: string[];
  questions: PaintQuestionWire[];
  model: string;
}

export type PaintInterpretResult = PaintReadResult | PaintDiscussResult;
