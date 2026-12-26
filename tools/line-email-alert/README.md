# ส่งอีเมลเมื่อมีคนทัก LINE

ทำบนคอม ใช้เวลาประมาณ 15 นาที ชื่อเมนูอาจต่างไปเล็กน้อย

**ก่อนเริ่ม:** ถ้า LINE OA ต่อกับระบบอื่นอยู่แล้ว (แชทบอท, CRM) ให้หยุดก่อน LINE มี Webhook URL ได้ช่องเดียว ใส่อันใหม่แล้วระบบเดิมจะหยุดทำงาน

## 1. สร้างสคริปต์
1. เข้า https://script.google.com ด้วยบัญชี Google ที่จะใช้ส่งอีเมล แล้วกด **New project**
2. ลบโค้ดเดิม วางโค้ดทั้งหมดจาก `Code.gs`
3. แก้อีเมลในบรรทัด `NOTIFY_TO` เป็นกล่องที่คุณเปิดอ่านจริง แล้วกดบันทึก
4. เลือกฟังก์ชัน **setup** ด้านบน กด **Run** แล้วอนุญาตสิทธิ์
5. เช็กว่าได้อีเมลทดสอบ และคัดลอกข้อความ `?key=...` จาก Execution log

## 2. เปิดเป็น Web app
1. กด **Deploy > New deployment** เลือกชนิด **Web app**
2. Execute as: **Me** และ Who has access: **Anyone**
3. กด **Deploy** แล้วคัดลอก URL ที่ลงท้ายด้วย `/exec`
4. ต่อ `?key=...` ท้าย URL นั้น จะได้ Webhook URL เช่น `https://script.google.com/macros/s/xxxx/exec?key=yyyy`

ถ้าไม่มีตัวเลือก Anyone แปลว่าบัญชีบริษัทปิดไว้ ให้ใช้ Gmail ส่วนตัวแทน (อีเมลปลายทางยังเป็นของบริษัทได้)

## 3. ต่อกับ LINE
1. เข้า https://manager.line.biz เลือกบัญชี ELG > **Settings > Messaging API** แล้วกดเปิดใช้ (ถ้ายังไม่เปิด)
2. วาง Webhook URL แล้วบันทึก
3. ไปที่ **Response settings** เปิด **Webhook** และเปิด **Chat** ไว้เหมือนเดิม เพื่อให้ยังตอบแชทเองได้
4. ให้คนอื่นทัก LINE แล้วดูว่าอีเมลเข้า

## 4. ให้อีเมลแสดงชื่อคนทัก (ไม่บังคับ)
1. เข้า https://developers.line.biz/console เลือก channel ของ ELG > แท็บ **Messaging API** > ออก **Channel access token (long-lived)**
2. ใน Apps Script ไปที่ **Project Settings > Script Properties** เพิ่ม `LINE_TOKEN` แล้ววางค่า token

## ควรรู้
- Webhook URL และ token เป็นความลับ อย่าใส่ใน GitHub หรือส่งในแชท
- อีเมลมีเนื้อหาข้อความของลูกค้า ส่งเฉพาะกล่องที่คนในทีมควรเห็น
- Google จำกัดจำนวนอีเมลต่อวัน (Gmail ทั่วไปประมาณ 100 ผู้รับ)
- คนเดียวกันส่งเกิน 10 ข้อความใน 10 นาที จะหยุดส่งอีเมลชั่วคราว ข้อความทั้งหมดยังอยู่ใน LINE
- ถ้าแก้โค้ดภายหลัง ให้ใช้ **Deploy > Manage deployments > Edit > New version** เพื่อให้ URL เดิมใช้ได้ต่อ
- ถ้าอีเมลไม่เข้า ดูที่เมนู **Executions** ใน Apps Script และเช็กโฟลเดอร์สแปม
