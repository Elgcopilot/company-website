/**
 * ส่งอีเมลเมื่อมีคนทัก LINE Official Account ของ ELG
 * วิธีติดตั้ง: ดู README.md
 */

// อีเมลที่จะรับแจ้งเตือน ใส่ได้หลายกล่อง คั่นด้วยเครื่องหมายจุลภาค
const NOTIFY_TO = 'info@embeddedlinuxgroup.com';

// คนเดียวกันส่งรัว ๆ จะได้อีเมลไม่เกินกี่ฉบับใน 10 นาที
const MAX_PER_SENDER = 10;

const TYPES = {
  image: '[รูปภาพ]', video: '[วิดีโอ]', audio: '[ข้อความเสียง]',
  file: '[ไฟล์]', location: '[ตำแหน่งที่ตั้ง]', sticker: '[สติกเกอร์]',
};

/** กดรันครั้งเดียวตอนติดตั้ง: สร้างรหัสลับ ส่งอีเมลทดสอบ และแสดงส่วนท้ายของ Webhook URL */
function setup() {
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('KEY');
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, '');
    props.setProperty('KEY', key);
  }
  MailApp.sendEmail(NOTIFY_TO, 'ทดสอบแจ้งเตือน LINE ของ ELG', 'ถ้าได้รับอีเมลนี้ แปลว่าส่วนส่งอีเมลใช้งานได้แล้ว');
  console.log('ต่อข้อความนี้ท้าย Web app URL (ที่ลงท้ายด้วย /exec):\n?key=' + key);
}

/** LINE เรียกฟังก์ชันนี้เองทุกครั้งที่มีข้อความเข้า */
function doPost(e) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('KEY');
  // Apps Script อ่านลายเซ็นของ LINE ไม่ได้ จึงใช้รหัสลับใน URL แทน
  if (key && e && e.parameter && e.parameter.key === key) {
    let events = [];
    try {
      events = JSON.parse(e.postData.contents).events || [];
    } catch (err) {
      console.error('อ่านข้อมูลจาก LINE ไม่ได้: ' + err);
    }
    events.forEach(function (event) {
      try {
        notify_(event, props.getProperty('LINE_TOKEN'));
      } catch (err) {
        console.error('ส่งแจ้งเตือนไม่สำเร็จ: ' + err);
      }
    });
  }
  // HtmlService ตอบ 200 ตรง ๆ ส่วน ContentService จะตอบ 302 ซึ่ง LINE ถือว่าผิดพลาด
  return HtmlService.createHtmlOutput('ok');
}

function notify_(event, token) {
  if (event.type !== 'message' || !event.message) return;
  const cache = CacheService.getScriptCache();
  const source = event.source || {};

  // LINE อาจส่งข้อความเดิมซ้ำ
  const seen = 'e' + (event.webhookEventId || event.message.id);
  if (cache.get(seen)) return;

  const sender = source.userId || source.groupId || source.roomId || 'unknown';
  const count = Number(cache.get('n' + sender) || 0) + 1;
  cache.put('n' + sender, String(count), 600);
  if (count > MAX_PER_SENDER) return;

  const name = senderName_(source, token);
  const text = event.message.type === 'text'
    ? event.message.text
    : TYPES[event.message.type] || '[' + event.message.type + ']';
  const time = Utilities.formatDate(new Date(event.timestamp || Date.now()), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm');

  MailApp.sendEmail(
    NOTIFY_TO,
    'LINE ใหม่จาก ' + name.replace(/[\r\n]+/g, ' ').slice(0, 80),
    'จาก: ' + name + '\nเวลา: ' + time + ' น.\n\n' + text + '\n\nตอบกลับที่: https://chat.line.biz/',
    { name: 'ELG LINE' }
  );
  cache.put(seen, '1', 21600); // จำหลังส่งสำเร็จเท่านั้น
}

/** ชื่อผู้ส่ง ต้องมี LINE_TOKEN ถ้าไม่มีหรือดึงไม่ได้ก็ยังส่งอีเมลตามปกติ */
function senderName_(source, token) {
  if (!token || !source.userId || source.type !== 'user') return 'ลูกค้าใน LINE';
  try {
    const res = UrlFetchApp.fetch('https://api.line.me/v2/bot/profile/' + encodeURIComponent(source.userId), {
      headers: { Authorization: 'Bearer ' + token },
      muteHttpExceptions: true,
    });
    if (res.getResponseCode() === 200) return JSON.parse(res.getContentText()).displayName || 'ลูกค้าใน LINE';
    console.error('ดึงชื่อจาก LINE ไม่ได้: ' + res.getResponseCode());
  } catch (err) {
    console.error('ดึงชื่อจาก LINE ไม่ได้: ' + err);
  }
  return 'ลูกค้าใน LINE';
}
