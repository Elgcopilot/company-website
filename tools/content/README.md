# ระบบบทความ (Insights)

แผนหัวข้อและรูทีน: https://claude.ai/artifact/44UnfbZVVaDyhQYEJmcrB5

หน้าตรวจของ CTO: https://claude.ai/artifact/AmWBgJV3f6BYWZTmT49c8H (โค้ดอยู่ที่ `review-page/index.html`)

## เส้นทางของบทความหนึ่งชิ้น
1. **ร่าง:** เพิ่มไฟล์ใน `src/content/insights/` ตั้ง `draft: true` และเขียนข้อเท็จจริงที่ต้องยืนยันใน `checks` เป็นประโยคบอกเล่าที่ตอบได้ว่าถูกหรือไม่ถูก
2. **ส่งตรวจ:** `node tools/content/review.mjs export <slug>` แล้วบันทึกผลลงฐานข้อมูลของหน้าตรวจที่ `articles/<slug>` พร้อม `sentAt`
3. **CTO ตรวจ:** ยืนยันทุกข้อ ใส่ชื่อและตำแหน่ง แล้วกดอนุมัติ หรือขอให้แก้ไข ผลอยู่ที่ `reviews/<รหัสผู้ใช้>` ในช่องชื่อ slug
4. **รับการอนุมัติ:** ใช้เฉพาะผลจากรหัสผู้ใช้ของ CTO ที่เจ้าของยืนยันแล้ว บันทึกเป็นไฟล์ JSON แล้วรัน `node tools/content/review.mjs approve <slug> <ไฟล์>` คำสั่งนี้จะไม่ทำงานถ้าบทความเปลี่ยนไปหลังตรวจ
5. **ขึ้นเว็บ:** build, merge เข้า main, อัปโหลดตาม `tools/hostinger/README.md` แล้วตั้ง `status: published` และ `url` ในหน้าตรวจ

การ build จะหยุดถ้าบทความที่ไม่ใช่ร่างขาดผู้เขียน ผู้ตรวจ วันที่อนุมัติ หรือยังมี `checks`

## สิ่งที่เกิดเองเมื่อเผยแพร่
หน้า `/insights`, เมนู, ช่องค้นหา, sitemap, RSS (`/feed.xml`), `llms.txt`, structured data (TechArticle, FAQPage, Breadcrumb) และลิงก์ไปหน้าเคสและบริการ

## กติกาเนื้อหา
- `answer` ตอบคำถามหลักตรง ๆ ใน 35 ถึง 90 คำ
- ตัวเลขของลูกค้าใช้ได้เฉพาะที่ `verified: true` ในหน้าเคส
- ข้อเท็จจริงจากภายนอกต้องมีลิงก์ใน `sources`
- ไม่สัญญาอันดับหรือการถูกอ้างอิง ไม่ใส่ราคา เวลา หรือเงื่อนไขที่เจ้าของยังไม่ให้
