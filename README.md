# Thai AI Banner Studio

เว็บแอปพลิเคชันสำหรับออกแบบและสร้างรูปแบนเนอร์โฆษณาภาษาไทยหลายขนาด โดยใช้ **Google Gemini** ช่วยคิดข้อความโฆษณา 3 สไตล์และสร้างภาพพื้นหลัง พร้อม **Interactive Canvas (Fabric.js)** สำหรับปรับแต่งฟอนต์ไทย จัดเลเยอร์ ลบพื้นหลังสินค้า และ Export หลายขนาดเป็นไฟล์ ZIP

## ความสามารถหลัก
- **Gemini AI Copywriter & Background Generator**: คิดพาดหัว คำโปรย ป้ายโปรโมชั่น และปุ่ม CTA ภาษาไทย 3 สไตล์ (Flash Sale, Luxury, Minimal) พร้อมสร้างภาพพื้นหลังที่เว้นพื้นที่สำหรับข้อความ
- **Interactive Canvas Studio**: แก้ไขข้อความ ฟอนต์ไทยจาก Google Fonts (Prompt, Kanit, Sarabun, Noto Sans Thai, Chakra Petch, Chonburi, Pridi, Mitr), สี, เงา, เลเยอร์, Undo/Redo, และ Snap-to-center
- **Product & Logo Tools**: อัปโหลดรูปสินค้าพร้อมเครื่องมือลบพื้นหลังอัตโนมัติ (ปรับ Tolerance ได้) และอัปโหลดโลโก้แบรนด์
- **Multi-Size & Smart Resize**: รองรับขนาด Web Hero, Google Display Ads, FB/IG, IG Story/TikTok, LINE OA, Shopee/Lazada และกำหนดขนาดเอง พร้อมระบบจัดวางใหม่อัตโนมัติเมื่อเปลี่ยนขนาด
- **Export & Batch ZIP**: ดาวน์โหลดเป็น PNG / JPG / WebP (1x / 2x) หรือ Batch Export หลายขนาดพร้อมกันเป็นไฟล์ `.zip`
- **Cloudflare Pages + Functions**: ซ่อน `GEMINI_API_KEY` ไว้ฝั่ง Server (`/functions/api/*`) พร้อมระบบล็อกอินด้วย `APP_PASSCODE`

## การรันทดสอบในเครื่อง (Local Development)

1. ติดตั้ง Dependencies:
   ```bash
   npm install
   ```
2. สร้างไฟล์ `.dev.vars` จาก `.dev.vars.example` แล้วใส่ `GEMINI_API_KEY` และ `APP_PASSCODE`:
   ```bash
   cp .dev.vars.example .dev.vars
   ```
3. Build และรันพร้อม Cloudflare Pages Functions:
   ```bash
   npm run cf:dev
   ```

## การนำขึ้น GitHub และ Cloudflare Pages (Auto-Deploy)

1. Push โค้ดขึ้น GitHub Repository ของคุณ
2. เข้า [Cloudflare Dashboard](https://dash.cloudflare.com/) > **Workers & Pages** > **Create** > **Pages** > **Connect to Git**
3. เลือก Repository ที่สร้างไว้ และตั้งค่า Build ดังนี้:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. ไปที่ **Settings > Environment variables** ของโปรเจกต์บน Cloudflare Pages แล้วเพิ่มตัวแปร:
   - `GEMINI_API_KEY` = (API Key จาก Google AI Studio) — แนะนำให้ติ๊ก Encrypt
   - `APP_PASSCODE` = (รหัสผ่านเข้าใช้งานเว็บ หากไม่ใส่จะเปิดให้เข้าใช้งานโดยไม่ต้องกรอกรหัส)
5. กด **Save and Deploy** (ทุกครั้งที่ `git push` ขึ้น GitHub ระบบจะ Build และ Deploy ให้อัตโนมัติ)
