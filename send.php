<?php
/**
 * Solskiego Park – obsługa formularza kontaktowego.
 * Wysyła zapytanie e-mailem przez wbudowaną funkcję mail() (bez bibliotek).
 * Działa na hostingu z PHP (np. LH.pl). GitHub Pages nie uruchamia PHP.
 */
declare(strict_types=1);

// ---- KONFIGURACJA -------------------------------------------------------
const MAIL_TO   = 'kontakt@mutohouse.pl';  // dokąd przychodzą zapytania
const MAIL_FROM = 'kontakt@mutohouse.pl';  // nadawca – musi być w domenie hostingu
const SITE_NAME = 'Solskiego Park';
// -------------------------------------------------------------------------

$wantsJson = strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;

function respond(bool $ok, int $code, bool $json): void
{
    http_response_code($code);
    if ($json) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok]);
    } else {
        // przeglądarka bez JS: wróć na stronę
        header('Location: index.html?form=' . ($ok ? 'ok' : 'error') . '#kontakt', true, 303);
    }
    exit;
}

/** Pole jednowierszowe: bez znaków nowej linii, przycięte do $max znaków. */
function line(string $key, int $max = 200): string
{
    $v = preg_replace('/[\r\n\t\0]+/', ' ', (string)($_POST[$key] ?? ''));
    return mb_substr(trim($v), 0, $max);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(false, 405, $wantsJson);
}

// pułapka na boty: to pole jest ukryte, człowiek zostawia je puste
if (trim((string)($_POST['website'] ?? '')) !== '') {
    respond(true, 200, $wantsJson);
}

$name    = line('name', 120);
$phone   = line('phone', 30);
$email   = line('email', 160);
$unit    = line('unit', 10);
$topic   = line('topic', 40);
$pref    = line('pref', 20);
$message = mb_substr(trim(str_replace(["\r\n", "\r", "\0"], ["\n", "\n", ''], (string)($_POST['message'] ?? ''))), 0, 3000);
$rodo    = isset($_POST['rodo']);
$mkt     = isset($_POST['mkt']);

$topics = ['Wybór domu', 'Prezentacja', 'Kredyt', 'Wykończenie'];
$prefs  = ['telefon', 'email'];

$valid = $name !== ''
    && preg_match('/^\+?[0-9 ]{9,15}$/', $phone)
    && filter_var($email, FILTER_VALIDATE_EMAIL)
    && $rodo
    && ($unit === '' || preg_match('/^A([1-9]|10)$/', $unit))
    && in_array($topic, $topics, true)
    && in_array($pref, $prefs, true);

if (!$valid) {
    respond(false, 422, $wantsJson);
}

$subject = SITE_NAME . ' – zapytanie: ' . $topic . ($unit !== '' ? ' (dom ' . $unit . ')' : '');
$body = implode("\n", [
    'Nowe zapytanie ze strony ' . SITE_NAME,
    '',
    'Temat:               ' . $topic,
    'Wybrany dom:         ' . ($unit !== '' ? $unit : 'jeszcze nie wie'),
    'Imię i nazwisko:     ' . $name,
    'Telefon:             ' . $phone,
    'E-mail:              ' . $email,
    'Preferowany kontakt: ' . $pref,
    'Zgoda marketingowa:  ' . ($mkt ? 'TAK' : 'nie'),
    '',
    'Wiadomość:',
    $message !== '' ? $message : '(brak)',
    '',
    '--',
    'Wysłano: ' . date('Y-m-d H:i'),
]);

$encode  = fn(string $s): string => '=?UTF-8?B?' . base64_encode($s) . '?=';
$headers = implode("\r\n", [
    'From: ' . $encode(SITE_NAME . ' – formularz') . ' <' . MAIL_FROM . '>',
    'Reply-To: ' . $email,   // „Odpowiedz” trafia prosto do klienta
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
]);

$sent = mail(MAIL_TO, $encode($subject), $body, $headers, '-f' . MAIL_FROM);

respond($sent, $sent ? 200 : 500, $wantsJson);
