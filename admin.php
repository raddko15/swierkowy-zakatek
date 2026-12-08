<?php
/**
 * Solskiego Park – panel statusów domów.
 * Jedno hasło (hash w private/config.php), sesja PHP, zapis do data/units.json.
 * Strona (assets/js/main.js) czyta data/units.json przy każdym wejściu.
 */
declare(strict_types=1);

// ---- KONFIGURACJA -------------------------------------------------------
const DATA_FILE     = __DIR__ . '/data/units.json';
const CONFIG_FILE   = __DIR__ . '/private/config.php';
const ATTEMPTS_FILE = __DIR__ . '/private/attempts.php';
const SESSION_DAYS  = 30;  // jak długo panel pamięta zalogowanie
const MAX_FAILS     = 5;   // tyle błędnych haseł z jednego IP…
const LOCK_MINUTES  = 15;  // …blokuje logowanie na tyle minut
const STATUSES      = ['available' => 'Wolny', 'reserved' => 'Zarezerwowany', 'sold' => 'Sprzedany'];
// -------------------------------------------------------------------------

date_default_timezone_set('Europe/Warsaw');
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");

$config = is_file(CONFIG_FILE) ? require CONFIG_FILE : [];
$hash   = is_array($config) ? (string)($config['password_hash'] ?? '') : '';

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
ini_set('session.use_strict_mode', '1');
ini_set('session.gc_maxlifetime', (string)(SESSION_DAYS * 86400));
session_name('sp_admin');
session_set_cookie_params([
    'lifetime' => SESSION_DAYS * 86400,
    'path'     => '/',
    'secure'   => $https,
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));

function h(mixed $v): string
{
    return htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8');
}

function redirect(): never
{
    header('Location: admin.php', true, 303);
    exit;
}

function csrf_ok(): bool
{
    return hash_equals($_SESSION['csrf'], (string)($_POST['csrf'] ?? ''));
}

/** @return array{updated: ?string, units: array<string, array{status: string, price: ?int}>}|null */
function load_data(): ?array
{
    $raw = @file_get_contents(DATA_FILE);
    $d = $raw === false ? null : json_decode($raw, true);
    return is_array($d) && is_array($d['units'] ?? null) ? $d : null;
}

/** Zapis atomowy: plik tymczasowy + rename, więc strona nigdy nie zobaczy połowy pliku. */
function save_data(array $data): bool
{
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";
    $tmp = DATA_FILE . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (file_put_contents($tmp, $json) === false) {
        return false;
    }
    @chmod($tmp, 0644);
    if (!rename($tmp, DATA_FILE)) {
        @unlink($tmp);
        return false;
    }
    return true;
}

// ---- Limit nieudanych logowań (per IP) ----------------------------------
// Plik .php zaczyna się od exit, więc otwarty w przeglądarce nic nie pokaże.
function attempts_load(): array
{
    $raw = @file_get_contents(ATTEMPTS_FILE);
    if ($raw === false) {
        return [];
    }
    $a = json_decode(substr($raw, (int)strpos($raw, "\n") + 1), true);
    return is_array($a) ? $a : [];
}

function attempts_save(array $a): void
{
    $now = time();
    $a = array_filter($a, fn($x) => $now - (int)($x[1] ?? 0) < LOCK_MINUTES * 60);
    @file_put_contents(ATTEMPTS_FILE, "<?php exit; ?>\n" . json_encode($a), LOCK_EX);
}

function is_locked(string $ip): bool
{
    [$fails, $last] = attempts_load()[$ip] ?? [0, 0];
    return $fails >= MAX_FAILS && time() - $last < LOCK_MINUTES * 60;
}

function record_fail(string $ip): void
{
    $a = attempts_load();
    [$fails, $last] = $a[$ip] ?? [0, 0];
    if (time() - $last >= LOCK_MINUTES * 60) {
        $fails = 0;
    }
    $a[$ip] = [$fails + 1, time()];
    attempts_save($a);
}

function clear_fails(string $ip): void
{
    $a = attempts_load();
    unset($a[$ip]);
    attempts_save($a);
}

// ---- Obsługa formularzy -------------------------------------------------
$ip       = (string)($_SERVER['REMOTE_ADDR'] ?? '');
$loggedIn = !empty($_SESSION['admin']) && $hash !== '';
$action   = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' ? (string)($_POST['action'] ?? '') : '';
$error    = '';
$newHash  = '';
$posted   = null; // wartości z nieudanego zapisu, żeby nie znikały z formularza

if ($action !== '' && !csrf_ok()) {
    $error = 'Strona była otwarta zbyt długo. Spróbuj jeszcze raz.';
    $action = '';
}

if ($action === 'hash' && $hash === '') {
    $pass = (string)($_POST['password'] ?? '');
    if (mb_strlen($pass) < 10) {
        $error = 'Hasło musi mieć co najmniej 10 znaków.';
    } else {
        $newHash = password_hash($pass, PASSWORD_DEFAULT);
    }
}

if ($action === 'login' && $hash !== '') {
    if (is_locked($ip)) {
        $error = 'Zbyt wiele nieudanych prób. Spróbuj ponownie za ' . LOCK_MINUTES . ' minut.';
    } elseif (password_verify((string)($_POST['password'] ?? ''), $hash)) {
        clear_fails($ip);
        session_regenerate_id(true);
        $_SESSION['admin'] = true;
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        redirect();
    } else {
        record_fail($ip);
        sleep(1);
        $error = 'Nieprawidłowe hasło.';
    }
}

if ($action === 'logout') {
    $_SESSION = [];
    setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    session_destroy();
    redirect();
}

$data = load_data();

if ($action === 'save' && $loggedIn && $data !== null) {
    $units = $data['units'];
    $errors = [];
    $posted = [];
    foreach ($units as $id => $u) {
        $status = (string)($_POST['status'][$id] ?? '');
        $priceRaw = preg_replace('/\D+/', '', (string)($_POST['price'][$id] ?? ''));
        $posted[$id] = ['status' => $status, 'price' => $priceRaw];
        if (!isset(STATUSES[$status])) {
            $errors[] = "Dom $id: wybierz status.";
            continue;
        }
        $price = $priceRaw === '' ? null : (int)$priceRaw;
        if ($price !== null && ($price < 10000 || $price > 99999999)) {
            $errors[] = "Dom $id: sprawdź cenę.";
            continue;
        }
        if ($price === null && $status !== 'sold') {
            $errors[] = "Dom $id: podaj cenę (może jej nie być tylko przy sprzedanym).";
            continue;
        }
        // przy sprzedanym bez ceny zostaje poprzednia – przyda się, gdyby sprzedaż nie doszła do skutku
        $units[$id] = ['status' => $status, 'price' => $price ?? ($u['price'] ?? null)];
    }
    if ($errors) {
        $error = implode(' ', $errors);
    } elseif (!save_data(['updated' => date('c'), 'units' => $units])) {
        $error = 'Nie udało się zapisać zmian (brak uprawnień do zapisu w katalogu data/?).';
    } else {
        $_SESSION['flash'] = 'Zapisano. Zmiany są już widoczne na stronie.';
        redirect();
    }
}

$flash = (string)($_SESSION['flash'] ?? '');
unset($_SESSION['flash']);

$fmtPrice = fn(?int $p) => $p ? number_format($p, 0, ',', ' ') : '';
$fmtDate = function (?string $iso): string {
    $t = $iso ? strtotime($iso) : false;
    return $t ? date('d.m.Y, H:i', $t) : 'jeszcze nie zmieniano';
};
?>
<!DOCTYPE html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Statusy domów – Solskiego Park</title>
<style>
  :root { --bg: #f4efe6; --paper: #fffdf8; --ink: #1b2a23; --soft: #4d5c53; --line: rgba(27, 42, 35, .14); --forest: #1f3329; --accent: #d69b3c;
          --available: #3e8e5b; --reserved: #b47a1c; --sold: #a3483a; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .wrap { max-width: 720px; margin: 0 auto; padding: 24px 16px 120px; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 20px; }
  h1 { font-size: 22px; font-weight: 600; margin: 0; }
  h1 small { display: block; font-size: 14px; font-weight: 400; color: var(--soft); }
  .card { background: var(--paper); border: 1px solid var(--line); border-radius: 18px; padding: 20px; }
  .login { max-width: 400px; margin: 12vh auto 0; }
  label { display: block; font-size: 14px; color: var(--soft); margin-bottom: 6px; }
  input, select { font: inherit; color: inherit; width: 100%; min-height: 48px; padding: 0 14px; border: 1px solid var(--line); border-radius: 12px; background: #fff; }
  input:focus, select:focus { outline: 2px solid var(--accent); outline-offset: 1px; }
  button { font: inherit; font-weight: 500; min-height: 48px; padding: 0 22px; border-radius: 999px; border: 0; background: var(--forest); color: #fff; cursor: pointer; }
  button:hover { background: #2c4639; }
  .btn-line { background: transparent; color: var(--ink); border: 1px solid var(--line); min-height: 40px; padding: 0 16px; font-size: 14px; }
  .btn-line:hover { background: rgba(27, 42, 35, .06); }
  .full { width: 100%; margin-top: 14px; }
  .msg { padding: 12px 16px; border-radius: 12px; margin-bottom: 16px; }
  .msg--ok { background: rgba(62, 142, 91, .14); color: #245c39; }
  .msg--err { background: rgba(163, 72, 58, .13); color: #7d2f24; }
  .meta { font-size: 14px; color: var(--soft); margin: 0 0 14px; }
  .meta a { color: inherit; }
  .units { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .unit { display: grid; grid-template-columns: 92px 1fr 150px; gap: 12px; align-items: center; background: var(--paper); border: 1px solid var(--line);
          border-left: 6px solid var(--available); border-radius: 14px; padding: 12px 14px; }
  .unit:has(option[value="reserved"]:checked) { border-left-color: var(--reserved); }
  .unit:has(option[value="sold"]:checked) { border-left-color: var(--sold); background: #f6f1ea; }
  .unit b { display: block; font-size: 18px; }
  .unit span { font-size: 13px; color: var(--soft); }
  .unit select { font-weight: 500; }
  .unit:has(option[value="available"]:checked) select { color: var(--available); }
  .unit:has(option[value="reserved"]:checked) select { color: var(--reserved); }
  .unit:has(option[value="sold"]:checked) select { color: var(--sold); }
  .price { position: relative; }
  .price input { padding-right: 36px; text-align: right; }
  .price::after { content: "zł"; position: absolute; right: 12px; top: 50%; transform: translateY(-50%); color: var(--soft); font-size: 14px; pointer-events: none; }
  .bar { position: fixed; left: 0; right: 0; bottom: 0; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); background: rgba(244, 239, 230, .94);
         backdrop-filter: blur(8px); border-top: 1px solid var(--line); }
  .bar button { display: block; width: 100%; max-width: 688px; margin: 0 auto; background: var(--accent); color: var(--ink); font-size: 17px; }
  .bar button:hover { background: #e2aa50; }
  code, textarea { font: 13px/1.4 ui-monospace, Menlo, Consolas, monospace; }
  textarea { width: 100%; padding: 10px; border: 1px solid var(--line); border-radius: 10px; background: #fff; resize: none; }
  ol { padding-left: 20px; } ol li { margin-bottom: 8px; }
  @media (max-width: 560px) {
    .unit { grid-template-columns: 1fr 1fr; }
    .unit > div:first-child { grid-column: 1 / -1; display: flex; align-items: baseline; gap: 10px; }
  }
</style>
</head>
<body>
<div class="wrap">
<?php if ($hash === ''): ?>
  <div class="card login">
    <h1>Ustaw hasło do panelu<small>Solskiego Park · jednorazowa konfiguracja</small></h1>
    <?php if ($error): ?><p class="msg msg--err"><?= h($error) ?></p><?php endif ?>
    <?php if ($newHash): ?>
      <ol>
        <li>Na serwerze skopiuj <code>private/config.example.php</code> jako <code>private/config.php</code>.</li>
        <li>Wklej poniższy tekst w miejsce pustego <code>''</code> przy <code>password_hash</code>:
          <textarea rows="3" readonly><?= h($newHash) ?></textarea></li>
        <li>Odśwież tę stronę i zaloguj się wybranym hasłem.</li>
      </ol>
      <p class="meta">Ta strona niczego nie zapisuje – samo hasło nie jest nigdzie przechowywane, tylko jego zaszyfrowany skrót.</p>
    <?php else: ?>
      <p class="meta">Hasło nie jest jeszcze ustawione. Wpisz hasło (min. 10 znaków), a strona wygeneruje skrót do wklejenia w plik konfiguracyjny.</p>
      <form method="post">
        <input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
        <input type="hidden" name="action" value="hash">
        <label for="p">Nowe hasło</label>
        <input id="p" type="password" name="password" minlength="10" required autocomplete="new-password">
        <button class="full">Wygeneruj</button>
      </form>
    <?php endif ?>
  </div>

<?php elseif (!$loggedIn): ?>
  <form class="card login" method="post">
    <h1>Panel statusów<small>Solskiego Park</small></h1>
    <?php if ($error): ?><p class="msg msg--err" style="margin-top:14px"><?= h($error) ?></p><?php endif ?>
    <input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
    <input type="hidden" name="action" value="login">
    <input type="text" name="username" value="admin" autocomplete="username" hidden>
    <label for="p" style="margin-top:16px">Hasło</label>
    <input id="p" type="password" name="password" required autofocus autocomplete="current-password">
    <button class="full">Zaloguj</button>
  </form>

<?php else: ?>
  <header>
    <h1>Statusy domów<small>Solskiego Park</small></h1>
    <form method="post">
      <input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
      <button class="btn-line" name="action" value="logout">Wyloguj</button>
    </form>
  </header>

  <?php if ($flash): ?><p class="msg msg--ok"><?= h($flash) ?></p><?php endif ?>
  <?php if ($error): ?><p class="msg msg--err"><?= h($error) ?></p><?php endif ?>

  <?php if ($data === null): ?>
    <p class="msg msg--err">Nie można odczytać pliku <code>data/units.json</code>. Sprawdź, czy jest na serwerze.</p>
  <?php else: ?>
    <p class="meta">Ostatnia zmiana: <?= h($fmtDate($data['updated'] ?? null)) ?> · <a href="index.html#domy" target="_blank" rel="noopener">Zobacz stronę ↗</a></p>
    <form method="post" id="units">
      <input type="hidden" name="csrf" value="<?= h($_SESSION['csrf']) ?>">
      <ul class="units">
        <?php foreach ($data['units'] as $id => $u):
          $status = $posted[$id]['status'] ?? $u['status'];
          $price = isset($posted[$id]) ? $posted[$id]['price'] : $fmtPrice($u['price'] ?? null);
          $num = (int)preg_replace('/\D+/', '', (string)$id); ?>
          <li class="unit">
            <div><b>Dom <?= h($id) ?></b><span>lokal <?= $num % 2 ? 'lewy' : 'prawy' ?></span></div>
            <select name="status[<?= h($id) ?>]" aria-label="Status – dom <?= h($id) ?>">
              <?php foreach (STATUSES as $val => $label): ?>
                <option value="<?= h($val) ?>"<?= $val === $status ? ' selected' : '' ?>><?= h($label) ?></option>
              <?php endforeach ?>
            </select>
            <div class="price"><input name="price[<?= h($id) ?>]" value="<?= h($price) ?>" inputmode="numeric" autocomplete="off" aria-label="Cena – dom <?= h($id) ?>"></div>
          </li>
        <?php endforeach ?>
      </ul>
      <p class="meta" style="margin-top:14px">Przy sprzedanym domu cena nie jest pokazywana na stronie, ale zostaje zapamiętana.</p>
      <div class="bar"><button name="action" value="save">Zapisz zmiany</button></div>
    </form>
  <?php endif ?>
<?php endif ?>
</div>
</body>
</html>
