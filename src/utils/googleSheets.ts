import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { ItemRow, ProductData } from '../types';

// Initialize Firebase App
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
// Request Google Sheets readonly scope
provider.addScope('https://www.googleapis.com/auth/spreadsheets.readonly');

let isSigningIn = false;
let cachedAccessToken: string | null = null;

// Initialize auth state listener
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else {
        // If logged in but token is not cached yet, we might need a re-login or wait
        // In client-only we might not get token from onAuthStateChanged directly
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

// Google sign-in
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan token akses dari Google Auth');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign-in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

// Parse Google Sheet rows into structured types
export function parseSpreadsheetData(rows: string[][]): { items: ItemRow[]; products: ProductData[] } {
  const items: ItemRow[] = [];
  const products: ProductData[] = [];

  if (!rows || rows.length < 12) {
    return { items, products };
  }

  // Find the max column length across all rows
  const numCols = Math.max(...rows.map(r => r.length));
  
  // Product columns start from Column M (index 12)
  for (let col = 12; col < numCols; col++) {
    // Row 2 is Product Name (index 1)
    const productName = rows[1]?.[col]?.trim();
    if (!productName) continue;

    // Read metadata rows (rows are 0-indexed, so row 5 is index 4, etc.)
    const kebutuhanKtn = parseFloat(rows[4]?.[col]?.replace(/,/g, '') || '0') || 0;
    const kebutuhanPcs = parseFloat(rows[5]?.[col]?.replace(/,/g, '') || '0') || 0;
    const hasilPerBatch = parseFloat(rows[6]?.[col]?.replace(/,/g, '') || '0') || 0;
    const batch1Ton = parseFloat(rows[7]?.[col]?.replace(/,/g, '') || '0') || 0;
    const totalBatch = parseFloat(rows[8]?.[col]?.replace(/,/g, '') || '0') || 0;

    products.push({
      name: productName,
      kebutuhanKtn,
      kebutuhanPcs,
      hasilPerBatch,
      batch1Ton,
      totalBatch,
      stockQtyList: []
    });
  }

  // Parse item rows from Row 12 (index 11) onwards
  for (let r = 11; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    const no = row[0]?.trim() || '';
    const code = row[1]?.trim() || '';
    const name = row[2]?.trim() || '';
    const uom = row[3]?.trim() || '';

    // If both code and name are empty, skip row
    if (!code && !name) continue;

    // Read PP Open zones (SA, LS, SZ, LP, TG, HM) from columns E-J (indices 4-9)
    const ppSA = parseFloat(row[4]?.replace(/,/g, '') || '0') || 0;
    const ppLS = parseFloat(row[5]?.replace(/,/g, '') || '0') || 0;
    const ppSZ = parseFloat(row[6]?.replace(/,/g, '') || '0') || 0;
    const ppLP = parseFloat(row[7]?.replace(/,/g, '') || '0') || 0;
    const ppTG = parseFloat(row[8]?.replace(/,/g, '') || '0') || 0;
    const ppHM = parseFloat(row[9]?.replace(/,/g, '') || '0') || 0;

    // PP Pending from Column K (index 10)
    const ppPending = parseFloat(row[10]?.replace(/,/g, '') || '0') || 0;

    // IN from Column L (index 11)
    const inQty = parseFloat(row[11]?.replace(/,/g, '') || '0') || 0;

    // Read stock quantities for each product
    const productStocks: { [productName: string]: number } = {};
    let totalStock = 0;

    products.forEach((prod, pIdx) => {
      const colIndex = 12 + pIdx;
      const valStr = row[colIndex];
      const qty = parseFloat(valStr?.replace(/,/g, '') || '0') || 0;
      productStocks[prod.name] = qty;
      prod.stockQtyList.push(qty);
      totalStock += qty;
    });

    items.push({
      no,
      code,
      name,
      uom,
      ppSA,
      ppLS,
      ppSZ,
      ppLP,
      ppTG,
      ppHM,
      ppPending,
      inQty,
      productStocks,
      totalStock
    });
  }

  return { items, products };
}

// Fetch spreadsheet values via Sheets API
export const fetchSpreadsheetValues = async (
  spreadsheetId: string,
  sheetName: string,
  token: string
): Promise<{ items: ItemRow[]; products: ProductData[] }> => {
  const range = `${encodeURIComponent(sheetName)}!A1:ZZ500`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData?.error?.message || 'Gagal mengambil data spreadsheet');
  }

  const data = await res.json();
  if (!data.values || data.values.length === 0) {
    throw new Error('Spreadsheet kosong atau tidak memiliki data');
  }

  return parseSpreadsheetData(data.values);
};

// Gorgeous sample data mirroring the requested layout to provide a rich mock view when offline/unauthenticated
export const getSampleDashboardData = () => {
  const sampleProducts: ProductData[] = [
    {
      name: "Biscuit Chocolate 250g",
      kebutuhanKtn: 1200,
      kebutuhanPcs: 14400,
      hasilPerBatch: 1200,
      batch1Ton: 12,
      totalBatch: 12,
      stockQtyList: []
    },
    {
      name: "Wafer Vanilla 100g",
      kebutuhanKtn: 2500,
      kebutuhanPcs: 60000,
      hasilPerBatch: 2400,
      batch1Ton: 25,
      totalBatch: 25,
      stockQtyList: []
    },
    {
      name: "Cookie Butter Special",
      kebutuhanKtn: 800,
      kebutuhanPcs: 9600,
      hasilPerBatch: 800,
      batch1Ton: 12,
      totalBatch: 12,
      stockQtyList: []
    },
    {
      name: "Crackers Salty 150g",
      kebutuhanKtn: 1500,
      kebutuhanPcs: 18000,
      hasilPerBatch: 1500,
      batch1Ton: 15,
      totalBatch: 15,
      stockQtyList: []
    }
  ];

  const sampleItems: ItemRow[] = [
    {
      no: "1",
      code: "RM-FLR-01",
      name: "Wheat Flour Premium",
      uom: "KG",
      ppSA: 5000,
      ppLS: 2000,
      ppSZ: 0,
      ppLP: 4000,
      ppTG: 0,
      ppHM: 3000,
      ppPending: 2000,
      inQty: 12000,
      productStocks: {
        "Biscuit Chocolate 250g": 4500,
        "Wafer Vanilla 100g": 6200,
        "Cookie Butter Special": 1500,
        "Crackers Salty 150g": 8000
      },
      totalStock: 20200
    },
    {
      no: "2",
      code: "RM-SGR-02",
      name: "Refined Sugar Fine",
      uom: "KG",
      ppSA: 3000,
      ppLS: 1500,
      ppSZ: 1000,
      ppLP: 2000,
      ppTG: 1200,
      ppHM: 0,
      ppPending: 1500,
      inQty: 8000,
      productStocks: {
        "Biscuit Chocolate 250g": 3200,
        "Wafer Vanilla 100g": 4100,
        "Cookie Butter Special": 2500,
        "Crackers Salty 150g": 500
      },
      totalStock: 10300
    },
    {
      no: "3",
      code: "RM-COCOA-03",
      name: "Pure Cocoa Powder",
      uom: "KG",
      ppSA: 1200,
      ppLS: 0,
      ppSZ: 0,
      ppLP: 800,
      ppTG: 0,
      ppHM: 500,
      ppPending: 500,
      inQty: 2500,
      productStocks: {
        "Biscuit Chocolate 250g": 1800,
        "Wafer Vanilla 100g": 120,
        "Cookie Butter Special": 50,
        "Crackers Salty 150g": 0
      },
      totalStock: 1970
    },
    {
      no: "4",
      code: "RM-BUTTER-04",
      name: "Anhydrous Milk Fat / Butter",
      uom: "KG",
      ppSA: 800,
      ppLS: 600,
      ppSZ: 400,
      ppLP: 0,
      ppTG: 1000,
      ppHM: 200,
      ppPending: 1200,
      inQty: 3000,
      productStocks: {
        "Biscuit Chocolate 250g": 900,
        "Wafer Vanilla 100g": 400,
        "Cookie Butter Special": 2800,
        "Crackers Salty 150g": 150
      },
      totalStock: 4250
    },
    {
      no: "5",
      code: "RM-PALM-05",
      name: "Refined Palm Oil",
      uom: "Ltr",
      ppSA: 4000,
      ppLS: 3000,
      ppSZ: 2000,
      ppLP: 5000,
      ppTG: 0,
      ppHM: 1500,
      ppPending: 0,
      inQty: 10000,
      productStocks: {
        "Biscuit Chocolate 250g": 1200,
        "Wafer Vanilla 100g": 4500,
        "Cookie Butter Special": 950,
        "Crackers Salty 150g": 3100
      },
      totalStock: 9750
    },
    {
      no: "6",
      code: "PM-BOX-01",
      name: "Outer Carton Corrugated",
      uom: "PCS",
      ppSA: 10000,
      ppLS: 5000,
      ppSZ: 8000,
      ppLP: 12000,
      ppTG: 4000,
      ppHM: 6000,
      ppPending: 5000,
      inQty: 35000,
      productStocks: {
        "Biscuit Chocolate 250g": 8500,
        "Wafer Vanilla 100g": 14000,
        "Cookie Butter Special": 3200,
        "Crackers Salty 150g": 9000
      },
      totalStock: 34700
    },
    {
      no: "7",
      code: "PM-WRAP-02",
      name: "Metallized Roll Film Wrap",
      uom: "KG",
      ppSA: 400,
      ppLS: 250,
      ppSZ: 150,
      ppLP: 300,
      ppTG: 200,
      ppHM: 100,
      ppPending: 150,
      inQty: 1200,
      productStocks: {
        "Biscuit Chocolate 250g": 350,
        "Wafer Vanilla 100g": 520,
        "Cookie Butter Special": 180,
        "Crackers Salty 150g": 290
      },
      totalStock: 1340
    }
  ];

  // Fill in the stock lists for sample products based on item allocations
  sampleProducts.forEach(prod => {
    sampleItems.forEach(item => {
      prod.stockQtyList.push(item.productStocks[prod.name] || 0);
    });
  });

  return { items: sampleItems, products: sampleProducts };
};
