/** Pegs are intentionally numeric so the library can grow from the starter ten to 1–100. */
export type PegNumber = number;

export type NumberPegItem = {
  id: string;
  number: PegNumber;
  keyword: string;
  image: string;
  description: string;
};
