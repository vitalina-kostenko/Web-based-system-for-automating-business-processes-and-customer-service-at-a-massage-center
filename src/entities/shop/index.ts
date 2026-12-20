export {
  claimedGiftMilestones,
  getOrder,
  getProduct,
  insertOrder,
  listAllOrders,
  listOrders,
  listPartners,
  listProducts,
  moveOrder,
  releaseStock,
  reserveStock,
  updatePartner,
  updateProduct,
  type PartnerRow,
  type ProductRow,
} from "@/entities/shop/api/shop.queries";
export * from "@/entities/shop/lib/shop.util";
export { default as ProductVisualComponent } from "@/entities/shop/ui/product-visual.component";
