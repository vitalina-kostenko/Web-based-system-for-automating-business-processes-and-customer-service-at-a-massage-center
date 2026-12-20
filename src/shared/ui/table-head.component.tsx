import { cn } from "@/shared/utils/cn.util";

// interface
export type TableColumn = { label: string; align?: "left" | "right" };

type TableHeadProps = { columns: TableColumn[] };

// component
export function TableHead({ columns }: TableHeadProps) {
  // return
  return (
    <thead className="border-b border-border text-left text-xs uppercase tracking-wider text-muted">
      <tr>
        {columns.map(({ label, align }) => (
          <th key={label} className={cn("px-4 py-3 font-medium", align === "right" && "text-right")}>
            {label}
          </th>
        ))}
      </tr>
    </thead>
  );
}
