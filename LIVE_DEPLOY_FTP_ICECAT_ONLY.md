# Live par sirf yeh code (Shop: Icecat + FTP only)

Jab bhi **live** par update karo, sirf in files ko consider karo — yeh wahi hai jo humne **FTP + Icecat** (shop/catalog) ke liye kiya tha. Baaqi features (AI agent, marketplace, etc.) is list mein nahi.

---

## Backend
- `backend/controllers/productController.js` — syncVcloudtechToIcecat, onlyStoreOnIcecatMatch, productExistsBySkuAndBrandName, getProductsCount, importFromFtpCache + onlyStoreOnIcecatMatch, importFromProductForImport + onlyStoreOnIcecatMatch
- `backend/controllers/ftpProductsController.js` — FTP API proxy, cache, sync, enrich
- `backend/services/ftpProductsApiService.js` — vCloudTech API client, 401 retry
- `backend/routes/productRoutes.js` — sync-vcloudtech-to-icecat, /count
- `backend/routes/ftpProductsRoutes.js` — FTP routes (cache, sync, enrich)
- `backend/server.js` — FTP→Icecat cron, FTP cache fill cron, trigger routes, state files (vcloudtech_icecat_sync_page, ftp_cache_sync_page)

## Frontend
- `frontend/src/http/FtpProducts/index.js` — getFtpProducts, getCachedFtpProducts, sync, enrich
- `frontend/src/app/(admin)/ecommerce/products/create/components/FtpCatalogImportForm.jsx` — Import from FTP (direct API list)
- `frontend/src/app/(admin)/ecommerce/ftpcatalog/page.jsx` — FTP Catalog page (direct API, pagination)

## Optional (scripts / docs)
- `backend/scripts/reset-products-for-test.js`
- `backend/scripts/count-pages.js`
- `backend/API_DOCUMENTATION.html` — agar FTP/API section update kiya ho
- `backend/data/vcloudtech_icecat_sync_page.json` — cron state (optional)
- `backend/data/ftp_cache_sync_page.json` — cache sync state (optional)

---

## Live par kaise lagaun (sirf yeh code)

**Option A – Poora repo pull (agar live bhi same repo hai)**  
Live par `git pull origin main` karo. Agar `main` par sirf FTP+Icecat merge kiya hai to live par bhi sirf wahi aayega. (Lekin agar main par aur bhi commits hon to woh bhi aa jayenge.)

**Option B – Sirf yeh files copy karke (selective)**  
Dev se upar wali files copy karo → live project ke same paths par paste (replace) → live repo mein commit + push (ya sirf local deploy). Isse sirf Icecat+FTP update hoga, baaqi live code same rahega.

---

*Last updated: for FTP + Icecat shop feature only.*
