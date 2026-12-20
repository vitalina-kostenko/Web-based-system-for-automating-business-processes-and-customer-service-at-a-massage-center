import { ruPart1 } from "./ru/part-1.dictionary";
import { ruPart2 } from "./ru/part-2.dictionary";
import { ruPart3 } from "./ru/part-3.dictionary";
import { ruPart4 } from "./ru/part-4.dictionary";

export const ruDictionary: Record<string, string> = {
  ...ruPart1,
  ...ruPart2,
  ...ruPart3,
  ...ruPart4,
};
