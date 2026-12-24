# ฐานข้อมูล Micma Karaoke

ไฟล์ [schema.sql](schema.sql) เป็นโครงสร้างฐานข้อมูลสำหรับ MySQL 8 / MariaDB 10.6+ โดยแยกสิทธิ์ระหว่าง **แอดมิน (`admin`)** และ **ผู้ใช้ (`user`)** ไว้ในตาราง `users`

## ตารางทั้งหมด
| ตาราง | หน้าที่ |
| --- | --- |
| `users` | บัญชีผู้ใช้และแอดมิน (`role`: `'user'` / `'admin'`), สถานะเปิดใช้งาน (`is_active`), รหัสผ่านที่แฮชแล้ว (`password_hash`) |
| `sessions` | เซสชันล็อกอินฝั่งเซิร์ฟเวอร์ เก็บเฉพาะ `token_hash` (SHA-256) |
| `songs` | เพลงที่แอดมินอัปโหลด (ชื่อเพลง ศิลปิน หมวดหมู่ ปก ไฟล์เสียง ความยาว เนื้อเพลง ยอดเล่น ผู้ที่อัปโหลด) |
| `singing_history` | ประวัติการร้องและคะแนนของผู้ใช้ |
| `favorites` | เพลงโปรดของผู้ใช้ (ผูก `user_id` + `song_id`) |

## ความสัมพันธ์ระหว่างตาราง
```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ songs : uploads
  users ||--o{ singing_history : sings
  songs ||--o{ singing_history : recorded_in
  users ||--o{ favorites : saves
  songs ||--o{ favorites : saved_in
```

## วิธีนำไปใช้งานจริง (Backend)
1. นำเข้าโครงสร้างฐานข้อมูล:
   ```bash
   mysql -u root -p < database/schema.sql
   ```
2. ตั้งค่าการสร้างบัญชีแอดมินคนแรกผ่าน Backend โดยใช้ `bcrypt` หรือ `argon2` แฮชรหัสผ่านก่อนบันทึกลงคอลัมน์ `password_hash`
3. บังคับตรวจสอบสิทธิ์ `role = 'admin'` ฝั่งเซิร์ฟเวอร์ทุกครั้งสำหรับ API อัปโหลด แก้ไข และลบเพลง รวมถึง API จัดการผู้ใช้

> สำหรับการทดสอบฝั่งหน้าบ้าน (`forntend`) โดยยังไม่มีเซิร์ฟเวอร์ ระบบใช้ [js/db.js](../js/db.js) (`IndexedDB` ชื่อ `micma_db`) จำลองตาราง `users`, `songs`, `audio`, `history` และ `favorites` ไว้ในเบราว์เซอร์แทน สามารถย้ายไปเรียก API จริงได้ทันทีเมื่อเชื่อม Backend
