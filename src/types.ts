export interface ProductData {
  name: string;
  kebutuhanKtn: number;
  kebutuhanPcs: number;
  hasilPerBatch: number;
  batch1Ton: number;
  totalBatch: number;
  stockQtyList: number[]; // Index corresponds to item rows
}

export interface ItemRow {
  no: string;
  code: string;
  name: string;
  uom: string;
  ppSA: number;
  ppLS: number;
  ppSZ: number;
  ppLP: number;
  ppTG: number;
  ppHM: number;
  ppPending: number;
  inQty: number;
  // Stock of this item across all products (from column M onwards)
  productStocks: { [productName: string]: number };
  totalStock: number;
}

export interface DashboardData {
  spreadsheetId: string;
  sheetName: string;
  lastUpdated: string;
  items: ItemRow[];
  products: ProductData[];
}
