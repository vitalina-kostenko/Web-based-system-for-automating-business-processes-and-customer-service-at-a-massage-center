// interface
export interface IFilterOption { value: string; label: string }

export type IFilterField =
  | { kind: "search"; name: string; placeholder: string }
  | { kind: "date"; name: string; placeholder: string; min?: string; max?: string }
  | { kind: "select"; name: string; all: string; options: IFilterOption[]; clears?: string[] };
