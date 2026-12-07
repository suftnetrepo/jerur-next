/**
 * Caption file -> readable paragraphs. Only layout changes: timestamps,
 * cue numbers and markup are removed and cues are joined. The spoken words
 * are never edited, reordered or summarised.
 */

const TIMING = /^(\d+):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d+):(\d{2}):(\d{2})[,.](\d{1,3})/;

const PARAGRAPH_GAP_SECONDS = 2;
const SOFT_WORD_LIMIT = 60; // break at the next sentence end after this
const HARD_WORD_LIMIT = 110; // auto captions often have no punctuation at all

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

const decodeEntities = (text) =>
  text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, name) => {
    if (name[0] !== '#') return ENTITIES[name.toLowerCase()] ?? match;
    const hex = name[1] === 'x' || name[1] === 'X';
    const code = parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });

const seconds = (h, m, s, ms) => Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(ms.padEnd(3, '0')) / 1000;

/** SRT cues as { start, end, text }. */
export const parseSrt = (source) => {
  const cues = [];
  for (const block of String(source || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').split(/\n{2,}/)) {
    const lines = block.split('\n');
    const at = lines.findIndex((line) => TIMING.test(line.trim()));
    if (at === -1) continue;

    const t = lines[at].trim().match(TIMING);
    const text = decodeEntities(lines.slice(at + 1).join(' ').replace(/<[^>]*>/g, ''))
      .replace(/\s+/g, ' ')
      .trim();
    if (text) cues.push({ start: seconds(t[1], t[2], t[3], t[4]), end: seconds(t[5], t[6], t[7], t[8]), text });
  }
  return cues;
};

export const cuesToParagraphs = (cues) => {
  const paragraphs = [];
  let current = [];
  let words = 0;
  let previousEnd = null;

  const flush = () => {
    if (current.length) paragraphs.push(current.join(' '));
    current = [];
    words = 0;
  };

  for (const cue of cues) {
    if (previousEnd !== null && cue.start - previousEnd >= PARAGRAPH_GAP_SECONDS) flush();
    current.push(cue.text);
    words += cue.text.split(' ').length;
    previousEnd = cue.end;
    if (words >= HARD_WORD_LIMIT || (words >= SOFT_WORD_LIMIT && /[.?!]["'”’)]?$/.test(cue.text))) flush();
  }
  flush();
  return paragraphs;
};
