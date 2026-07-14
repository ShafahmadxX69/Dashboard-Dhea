import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

// Simple CSV parser supporting escaped quotes and commas inside quotes
function parseCSV(text: string): string[][] {
  const result: string[][] = [];
  let row: string[] = [];
  let inQuotes = false;
  let cell = '';

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        cell += '"';
        i++; // skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(cell);
      cell = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++; // skip \n
      }
      row.push(cell);
      result.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell || row.length > 0) {
    row.push(cell);
    result.push(row);
  }
  return result;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Cache map for holding the parsed data in-memory to keep it speedy
  const cacheMap = new Map<string, { data: any; timestamp: number }>();
  const CACHE_TTL_MS = 10000; // 10 seconds cache to avoid Google limits while keeping it real-time

  // API endpoint for direct, non-oauth sheet data
  app.get("/api/stock-data", async (req, res) => {
    const now = Date.now();
    const forceRefresh = req.query.refresh === "true";
    const spreadsheetId = (req.query.spreadsheetId as string) || "13eHUtwcUhKGyYLHjvM_ilvA85FFmHQFMhOrfyI8bBPQ";
    const gid = (req.query.gid as string) || "1759278096";
    const cacheKey = `${spreadsheetId}_${gid}`;

    const cached = cacheMap.get(cacheKey);
    if (cached && (now - cached.timestamp < CACHE_TTL_MS) && !forceRefresh) {
      return res.json({ ...cached.data, cached: true });
    }

    try {
      const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`;

      const response = await fetch(exportUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        }
      });

      if (response.status === 401 || response.status === 403) {
        return res.status(200).json({
          success: false,
          error: "Google Sheets returned status 401/403. Google Sheet ini bersifat Privat / Dibatasi. Silakan ubah pengaturan Akses Umum Google Sheet Anda menjadi 'Siapa saja yang memiliki link dapat melihat' (Anyone with the link can view) agar data dapat diakses langsung tanpa login Gmail."
        });
      }

      if (!response.ok) {
        throw new Error(`Google returned status ${response.status} ${response.statusText}`);
      }

      const csvText = await response.text();

      // Check if Google redirected to login HTML instead of actual CSV
      if (csvText.includes("<!DOCTYPE html>") || csvText.includes("google.com/accounts") || csvText.includes("signin") || csvText.includes("<html") || csvText.includes("Login")) {
        return res.status(200).json({
          success: false,
          error: "Google Sheet ini bersifat Privat / Dibatasi. Silakan ubah pengaturan Akses Umum Google Sheet Anda di tombol 'Share' (Bagikan) menjadi 'Siapa saja yang memiliki link dapat melihat' (Anyone with the link can view) agar data dapat dimuat secara langsung."
        });
      }

      const rows = parseCSV(csvText);

      if (!rows || rows.length < 12) {
        throw new Error("Format Google Sheet tidak sesuai atau sheet kosong (minimal baris ke-12).");
      }

      // Find the maximum length of cols across rows
      const numCols = Math.max(...rows.map(r => r.length));
      
      const items: any[] = [];
      const products: any[] = [];

      // Parse Product Headers (Col M/index 12 onwards)
      for (let col = 12; col < numCols; col++) {
        const productName = rows[1]?.[col]?.trim();
        if (!productName) continue;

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

      // Parse Item Rows (Row 12/index 11 onwards)
      for (let r = 11; r < rows.length; r++) {
        const row = rows[r];
        if (!row || row.length === 0) continue;

        const no = row[0]?.trim() || '';
        const code = row[1]?.trim() || '';
        const name = row[2]?.trim() || '';
        const uom = row[3]?.trim() || '';

        if (!code && !name) continue;

        const ppSA = parseFloat(row[4]?.replace(/,/g, '') || '0') || 0;
        const ppLS = parseFloat(row[5]?.replace(/,/g, '') || '0') || 0;
        const ppSZ = parseFloat(row[6]?.replace(/,/g, '') || '0') || 0;
        const ppLP = parseFloat(row[7]?.replace(/,/g, '') || '0') || 0;
        const ppTG = parseFloat(row[8]?.replace(/,/g, '') || '0') || 0;
        const ppHM = parseFloat(row[9]?.replace(/,/g, '') || '0') || 0;

        const ppPending = parseFloat(row[10]?.replace(/,/g, '') || '0') || 0;
        const inQty = parseFloat(row[11]?.replace(/,/g, '') || '0') || 0;

        const productStocks: { [key: string]: number } = {};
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

      const dataToCache = {
        success: true,
        spreadsheetId,
        sheetName: "X11-001 (tanpa pp)",
        lastUpdated: new Date().toISOString(),
        items,
        products
      };
      cacheMap.set(cacheKey, { data: dataToCache, timestamp: now });

      res.json(dataToCache);
    } catch (error: any) {
      console.error("Backend fetch error:", error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to fetch stock data from Google Sheets"
      });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
