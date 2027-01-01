<?php
/**
 * Receives the contact and investor forms and emails them to ELG.
 * Runs on the Hostinger site only. Files are attached to the email and never
 * stored on the server: PHP deletes its temporary copies when this ends.
 */
declare(strict_types=1);

const TO = 'info@embeddedlinuxgroup.com';
const HOSTS = ['www.embeddedlinuxgroup.com', 'embeddedlinuxgroup.com'];
const MAX_FILES = 5;
const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = [
    'pdf' => 'application/pdf', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'heic' => 'image/heic',
    'csv' => 'text/csv', 'txt' => 'text/plain',
    'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'dwg' => 'application/octet-stream', 'dxf' => 'application/octet-stream', 'step' => 'application/octet-stream', 'stp' => 'application/octet-stream',
];
const FORMS = [
    'brief' => ['need' => 'Need', 'brief' => 'Machine or site*', 'industry' => 'Industry', 'timeline' => 'Timeline', 'name' => 'Name*', 'email' => 'Email*', 'company' => 'Company',
        // The page insists on the first of these. A page cached from before they existed sends none, and still gets through.
        'vehicles' => 'Vehicles or machines to fit', 'signals' => 'Signals come from', 'stage' => 'Stage', 'role' => 'Their role'],
    'investor' => ['name' => 'Name*', 'email' => 'Email*', 'company' => 'Company or fund*', 'role' => 'Role*', 'focus' => 'Investment focus', 'context' => 'Reason*', 'confidentiality' => 'Confidentiality*'],
];

function answer(int $status, array $body): never
{
    http_response_code($status);
    header('Content-Type: application/json');
    header('Cache-Control: no-store');
    echo json_encode($body);
    exit;
}
function refuse(int $status, string $why): never { answer($status, ['ok' => false, 'error' => $why]); }
/** One line, no control characters: safe in an email header. */
function line(string $s, int $max): string { return mb_substr(trim(preg_replace('/[\p{Cc}\p{Zl}\p{Zp}]+/u', ' ', $s) ?? ''), 0, $max); }
function head(string $s): string { return '=?UTF-8?B?' . base64_encode($s) . '?='; }
/** A file name the way Gmail writes it, in quotes. The newer filename*= form leaves some mail apps with no name at all. */
function named(string $s): string
{
    if (preg_match('/^[\x20-\x7E]+$/', $s)) return '"' . strtr($s, ['"' => '_', '\\' => '_']) . '"';
    return '"' . mb_encode_mimeheader($s, 'UTF-8', 'B', "\r\n", 12) . '"';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') refuse(405, 'method');
$origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
if (!in_array($origin, HOSTS, true) && getenv('ELG_TEST') !== '1') refuse(403, 'origin');
if ($_POST === [] && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) refuse(413, 'too_large');

$kind = $_POST['kind'] ?? '';
if (!is_string($kind) || !isset(FORMS[$kind])) refuse(400, 'form');
// People never see this field. Programs fill it in; let them think it worked.
if (($_POST['website'] ?? '') !== '') answer(200, ['ok' => true]);

$rows = []; $value = [];
foreach (FORMS[$kind] as $name => $label) {
    $raw = $_POST[$name] ?? '';
    if (!is_string($raw) || !mb_check_encoding($raw, 'UTF-8')) refuse(400, 'field');
    $long = $name === 'brief' || $name === 'context';
    $v = $long ? mb_substr(trim(preg_replace('/[^\P{Cc}\n\t]/u', '', str_replace(["\r\n", "\r"], "\n", $raw)) ?? ''), 0, 8000) : line($raw, 200);
    if ($v === '' && str_ends_with($label, '*')) refuse(422, 'missing');
    $value[$name] = $v;
    if ($v !== '') $rows[] = rtrim($label, '*') . ': ' . ($long ? "\n$v\n" : $v);
}
if (!filter_var($value['email'], FILTER_VALIDATE_EMAIL)) refuse(422, 'email');

// Files
$files = []; $total = 0;
foreach ((array) ($_FILES['files']['error'] ?? []) as $i => $err) {
    if ($err === UPLOAD_ERR_NO_FILE) continue;
    if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) refuse(413, 'too_large');
    $tmp = $_FILES['files']['tmp_name'][$i];
    if ($err !== UPLOAD_ERR_OK || !is_uploaded_file($tmp)) refuse(400, 'upload');
    $file = line(basename(str_replace('\\', '/', (string) $_FILES['files']['name'][$i])), 120);
    $type = TYPES[strtolower(pathinfo($file, PATHINFO_EXTENSION))] ?? null;
    if ($type === null) refuse(415, 'type');
    if (count($files) >= MAX_FILES) refuse(413, 'too_many');
    $total += filesize($tmp);
    if ($total > MAX_BYTES) refuse(413, 'too_large');
    $files[] = [$file, $type, $tmp];
}

// At most 5 messages in 10 minutes from one address. Only a hash of it is kept.
$log = sys_get_temp_dir() . '/elg-' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . __FILE__);
$h = @fopen($log, 'c+');
if ($h && flock($h, LOCK_EX)) {
    $times = array_filter(explode(',', (string) stream_get_contents($h)), fn ($t) => (int) $t > time() - 600);
    if (count($times) >= 5) refuse(429, 'slow_down');
    $times[] = (string) time();
    ftruncate($h, 0); rewind($h); fwrite($h, implode(',', $times)); fclose($h);
}

$subject = $kind === 'investor' ? "Investor access request - {$value['name']} - {$value['company']}" : 'ELG enquiry - ' . ($value['need'] ?: 'General') . " - {$value['name']}";
$text = implode("\n", $rows) . "\n\n" . ($files ? 'Files: ' . implode(', ', array_column($files, 0)) . "\n" : '') . 'Sent from the website form, ' . gmdate('Y-m-d H:i') . ' UTC';
$mark = 'elg-' . bin2hex(random_bytes(16));
$body = "--$mark\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text));
foreach ($files as [$file, $type, $tmp]) {
    $body .= "--$mark\r\nContent-Type: $type;\r\n name=" . named($file) . "\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment;\r\n filename=" . named($file) . "\r\n\r\n" . chunk_split(base64_encode((string) file_get_contents($tmp)));
}
$sent = mail(TO, head($subject), "$body--$mark--\r\n", [
    'From' => 'ELG website <' . TO . '>',
    'Reply-To' => $value['email'],
    'MIME-Version' => '1.0',
    'Content-Type' => "multipart/mixed; boundary=\"$mark\"",
], '-f' . TO);
$sent ? answer(200, ['ok' => true]) : refuse(502, 'mail');
