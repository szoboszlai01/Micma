# Micma — เว็บคาราโอเกะออนไลน์
> ร้องได้ทุกเพลง สนุกได้ทุกวัน (Node.js + Express + SQLite)

## โครงสร้างโปรเจกต์
```text
Micma/
├── package.json          # สคริปต์รันเซิร์ฟเวอร์ (start / dev / seed)
├── .env.example          # ตัวอย่างไฟล์ตั้งค่า environment
├── .gitignore            # กัน .env และฐานข้อมูล SQLite ไม่ให้หลุดขึ้น Git
├── server/
│   ├── index.js          # Express server + Security Headers + CSRF + Rate limit + REST API
│   ├── db.js             # SQLite (node:sqlite) สร้างตารางอัตโนมัติ
│   ├── auth.js           # จัดการ session ในฐานข้อมูล + ตรวจสิทธิ์ user/admin + CSRF
│   ├── validators.js     # ตรวจข้อมูลที่รับเข้าและ YouTube URL
│   └── seed.js           # สร้างบัญชีแอดมิน 1 บัญชีจาก .env (npm run seed)
├── data/                 # ไฟล์ฐานข้อมูล SQLite (สร้างอัตโนมัติ, อยู่ใน .gitignore)
├── index.html            # หน้าแรก
├── pages/
│   ├── login.html        # เข้าสู่ระบบ / สมัครสมาชิก
│   ├── sing.html         # หน้าร้องเพลง (รองรับทั้ง YouTube และไฟล์ MP4)
│   └── admin.html        # หลังบ้านแอดมิน (เพิ่ม/แก้/ลบเพลง และดูรายชื่อสมาชิก)
├── css/                  # สไตล์เดิมทั้งหมด (style, login, sing, admin)
├── js/                   # Frontend API client (api.js) และสคริปต์แต่ละหน้า
├── assets/               # โลโก้ แบนเนอร์ และสติกเกอร์แบรนด์ (.webp)
└── media/                # ไฟล์วิดีโอคาราโอเกะในเครื่อง (.mp4)
```

## สิ่งที่ต้องติดตั้งก่อน
- **Node.js LTS** เวอร์ชัน `22.5.0` ขึ้นไป (แนะนำ **Node.js 22 LTS หรือ 24 LTS**) — ใช้ `node:sqlite` ในตัว ไม่ต้องลง Visual Studio Build Tools เพิ่ม

## วิธีติดตั้งและรันบน Windows (PowerShell หรือ CMD)
1. **เปิดโฟลเดอร์โปรเจกต์**
   ```powershell
   cd C:\path\to\Micma
   ```

2. **ตรวจสอบเวอร์ชัน Node.js**
   ```powershell
   node -v
   ```

3. **ติดตั้งแพ็กเกจ**
   ```powershell
   npm install
   ```

4. **คัดลอกไฟล์ `.env.example` เป็น `.env`**
   - PowerShell / CMD:
     ```powershell
     copy .env.example .env
     ```
   - เปิดไฟล์ `.env` ด้วย Notepad / VS Code แล้วแก้ไขค่าต่อไปนี้ให้เรียบร้อย:
     ```env
     PORT=3000
     NODE_ENV=development
     DB_PATH=./data/micma.sqlite
     SESSION_SECRET=สุ่มข้อความยาวอย่างน้อย32ตัวอักษร
     ADMIN_USERNAME=admin
     ADMIN_PASSWORD=ตั้งรหัสผ่านแอดมินที่ปลอดภัยอย่างน้อย8ตัว
     ```

5. **สร้างบัญชีแอดมิน (1 บัญชีเท่านั้น, รันซ้ำได้ไม่เกิดซ้ำ)**
   ```powershell
   npm run seed
   ```
   *(หากมีไฟล์ `media/it-chaa-meyou.mp4` และคลังเพลงยังว่าง คำสั่งนี้จะเพิ่มเพลงดังกล่าวลงฐานข้อมูลให้อัตโนมัติด้วย)*

6. **เริ่มรันเซิร์ฟเวอร์**
   ```powershell
   npm start
   ```

7. **เปิดใช้งานในเบราว์เซอร์**
   - หน้าแรก: http://localhost:3000
   - เข้าสู่ระบบ / สมัครสมาชิก: http://localhost:3000/pages/login.html
   - หน้าแอดมิน (ต้องล็อกอินด้วยบัญชีแอดมินก่อน): http://localhost:3000/pages/admin.html

> **บน macOS / Linux:** ใช้ `cp .env.example .env` แทนคำสั่ง `copy` ส่วนคำสั่งอื่นเหมือนเดิมทั้งหมด

## ตารางฐานข้อมูล SQLite (`data/micma.sqlite`)
สร้างอัตโนมัติทุกครั้งที่รันเซิร์ฟเวอร์ และข้อมูลไม่หายเมื่อรีสตาร์ต:
- `users`: `id`, `username` (UNIQUE), `password_hash` (bcryptjs), `role` (`admin` / `user`), `created_at`
- `songs`: `id`, `title`, `artist`, `category`, `youtube_url`, `media_url`, `play_count`, `created_at`, `updated_at`
- `sessions`: `id`, `user_id`, `token_hash` (HMAC-SHA256), `csrf_token`, `expires_at`, `created_at`

## มาตรการความปลอดภัย
- เข้ารหัสรหัสผ่านด้วย `bcryptjs` (cost 12)
- ใช้ parameterized queries (`?`) ทุกจุด ป้องกัน SQL Injection
- Cookie เซสชันตั้งค่า `httpOnly: true`, `sameSite: 'lax'` (และ `secure: true` เมื่อ `NODE_ENV=production`)
- ป้องกัน CSRF ด้วย header `X-CSRF-Token` คู่กับ cookie และตรวจสอบ `Origin`
- ป้องกัน XSS ด้วย `helmet` (CSP) และการใส่ข้อความผ่าน `textContent` (ไม่ใช้ `innerHTML` กับข้อมูลผู้ใช้)
- จำกัดจำนวนครั้งในการลองเข้าสู่ระบบ (`express-rate-limit`: 10 ครั้ง / 15 นาที)
- ตรวจสอบสิทธิ์ `admin` ฝั่งเซิร์ฟเวอร์ทุก `/api/admin/*` (ผู้ใช้ทั่วไปจะได้ `403 Forbidden`)
- การสมัครผ่านหน้าเว็บได้สิทธิ์ `user` เท่านั้น
- ใส่ `.env` และ `data/*.sqlite` ไว้ใน `.gitignore`

## การเตรียมนำขึ้นออนไลน์ (Production)
1. ตั้ง `NODE_ENV=production` และใช้ HTTPS (เช่น Reverse Proxy อย่าง Nginx / Cloudflare / Render / Railway)
2. สุ่มค่า `SESSION_SECRET` ใหม่ให้ยาวและคาดเดายาก
3. ตั้งค่า `APP_ORIGIN=https://your-domain.com` ให้ตรงกับโดเมนจริง
4. เก็บโฟลเดอร์ `data/` ไว้บน Persistent Disk เพื่อไม่ให้ข้อมูล SQLite หายเวลา redeploy
