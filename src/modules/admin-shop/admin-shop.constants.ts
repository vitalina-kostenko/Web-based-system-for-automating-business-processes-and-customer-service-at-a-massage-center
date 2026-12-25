// interface
interface IStock { active: boolean; stock: number }

// constant
const LOW_STOCK = 5;

export const PRODUCT_STATES = [
  { value: "sale", label: "On sale" },
  { value: "hidden", label: "Not on sale" },
  { value: "low", label: "Running out (up to 5)" },
  { value: "empty", label: "Out of stock" },
];

export const PRODUCT_CHECKS: Record<string, (product: IStock) => boolean> = {
  sale: (product) => product.active,
  hidden: (product) => !product.active,
  low: (product) => product.stock > 0 && product.stock <= LOW_STOCK,
  empty: (product) => product.stock === 0,
};
