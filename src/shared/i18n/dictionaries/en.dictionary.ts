import { enPart1 } from "./en/part-1.dictionary";
import { enPart2 } from "./en/part-2.dictionary";
import { enPart3 } from "./en/part-3.dictionary";
import { enPart4 } from "./en/part-4.dictionary";

export const enDictionary: Record<string, string> = {
  ...enPart1,
  ...enPart2,
  ...enPart3,
  ...enPart4,
};
