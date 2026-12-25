/** Readable, stable link names for chapters: "The problem" → "the-problem-a1b2". */
export const chapterId = (block) => {
  const name = block.data.title.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  return `${name || 'chapter'}-${block.id.slice(-4)}`;
};
