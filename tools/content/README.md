# ระบบบทความ (Insights)

แผนหัวข้อและรูทีน: https://claude.ai/artifact/44UnfbZVVaDyhQYEJmcrB5

## เส้นทางของบทความหนึ่งชิ้น
1. **ร่าง:** เพิ่มไฟล์ใน `src/content/insights/` ตั้ง `draft: true` และใส่สิ่งที่วิศวกรต้องยืนยันใน `checks`
2. **ตรวจ:** ร่างเห็นได้เฉพาะพรีวิวบน Vercel มีกรอบ Draft และตั้ง noindex
3. **อนุมัติ:** ใส่ `author`, `reviewedBy`, `approvedOn` ลบ `checks` ให้หมด แล้วเปลี่ยนเป็น `draft: false`
4. **ขึ้นเว็บ:** merge เข้า main แล้วอัปโหลดตาม `tools/hostinger/README.md` เมื่อเจ้าของตกลงเท่านั้น

ถ้าข้ามข้อ 3 การ build จะหยุดพร้อมบอกว่าขาดอะไร

## สิ่งที่เกิดเองเมื่อเผยแพร่
หน้า `/insights`, เมนู, ช่องค้นหา, sitemap, RSS (`/feed.xml`), `llms.txt`, structured data (TechArticle, FAQPage, Breadcrumb) และลิงก์ไปหน้าเคสและบริการ

## กติกาเนื้อหา
- `answer` ตอบคำถามหลักตรง ๆ ใน 35 ถึง 90 คำ
- ตัวเลขของลูกค้าใช้ได้เฉพาะที่ `verified: true` ในหน้าเคส
- ข้อเท็จจริงจากภายนอกต้องมีลิงก์ใน `sources`
- ไม่สัญญาอันดับหรือการถูกอ้างอิง ไม่ใส่ราคา เวลา หรือเงื่อนไขที่เจ้าของยังไม่ให้
