/* ==========================================================================
   Micma — Admin Seeder (npm run seed)
   สร้างบัญชีแอดมิน 1 บัญชีจากไฟล์ .env เท่านั้น (ห้ามเขียนรหัสผ่านไว้ในโค้ด)
   รันซ้ำได้ปลอดภัย ไม่สร้างบัญชีซ้ำ
   ========================================================================== */

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const { db, dbPath } = require('./db');
const { validateUsername, validatePassword } = require('./validators');

function runSeed() {
  const rawUser = process.env.ADMIN_USERNAME;
  const rawPass = process.env.ADMIN_PASSWORD;

  if (!rawUser || !rawPass) {
    console.error('❌ กรุณาตั้งค่า ADMIN_USERNAME และ ADMIN_PASSWORD ในไฟล์ .env ก่อนรัน npm run seed');
    process.exit(1);
  }

  const uCheck = validateUsername(rawUser);
  if (!uCheck.ok) {
    console.error(`❌ ADMIN_USERNAME ไม่ถูกต้อง: ${uCheck.error}`);
    process.exit(1);
  }
  const pCheck = validatePassword(rawPass, { isLogin: false });
  if (!pCheck.ok) {
    console.error(`❌ ADMIN_PASSWORD ไม่ถูกต้อง: ${pCheck.error}`);
    process.exit(1);
  }

  const adminUsername = uCheck.value;
  const passwordHash = bcrypt.hashSync(pCheck.value, 12);

  // ตรวจสอบบัญชีแอดมินที่มีอยู่ (อนุญาตให้มีแอดมิน 1 บัญชี)
  const existingAdmin = db
    .prepare(`SELECT id, username, role FROM users WHERE role = 'admin' LIMIT 1`)
    .get();

  if (existingAdmin) {
    if (existingAdmin.username === adminUsername) {
      console.log(`ℹ️ บัญชีแอดมิน "${existingAdmin.username}" มีอยู่แล้ว (ไม่สร้างซ้ำ)`);
    } else {
      console.log(
        `ℹ️ ระบบมีบัญชีแอดมินอยู่แล้ว ("${existingAdmin.username}") ตามเงื่อนไข 1 บัญชีเท่านั้น — ข้ามการสร้างซ้ำ`
      );
    }
  } else {
    const conflict = db
      .prepare(`SELECT id, username FROM users WHERE username = ? LIMIT 1`)
      .get(adminUsername);

    if (conflict) {
      db.prepare(`UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?`).run(
        passwordHash,
        conflict.id
      );
      console.log(`✅ อัปเกรดบัญชี "${adminUsername}" เป็นแอดมินเรียบร้อยแล้ว`);
    } else {
      db.prepare(
        `INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')`
      ).run(adminUsername, passwordHash);
      console.log(`✅ สร้างบัญชีแอดมิน "${adminUsername}" เรียบร้อยแล้ว`);
    }
  }

  // เพิ่มเพลงไฟล์ MP4 ที่มีอยู่จริงในโฟลเดอร์ media/ หากคลังยังว่าง (ไม่เพิ่มซ้ำ)
  const bundledFile = path.join(__dirname, '..', 'media', 'it-chaa-meyou.mp4');
  const songCount = db.prepare(`SELECT COUNT(*) AS count FROM songs`).get().count;
  if (songCount === 0 && fs.existsSync(bundledFile)) {
    db.prepare(
      `INSERT INTO songs (title, artist, category, youtube_url, media_url)
       VALUES (?, ?, ?, '', ?)`
    ).run('อิจฉา (It-Chaa)', 'MEYOU', 'เพลงฮิต', '/media/it-chaa-meyou.mp4');
    console.log('✅ เพิ่มเพลงจากไฟล์ media/it-chaa-meyou.mp4 ลงฐานข้อมูลแล้ว');
  }

  console.log(`📦 ฐานข้อมูล: ${dbPath}`);
}

runSeed();
