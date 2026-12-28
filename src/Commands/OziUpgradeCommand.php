<?php

namespace OziUI\Core\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use OziUI\Core\OziAssets;
use OziUI\Core\OziVersion;

/**
 * `php artisan ozi:upgrade` (2.12.0) — o passo depois do `composer update ozi-ui/core`.
 *
 *   1. Mostra a versão instalada (3.x: pela tag, via OziVersion/InstalledVersions, #56; num branch de
 *      desenvolvimento, branch + commit, sem marca e sem lista de versões).
 *   2. Se o app tem a cópia publicada dos assets (public/plugins/ozi-ui, via vendor:publish), atualiza
 *      os arquivos que mudaram no pacote. É o passo que fica esquecido: o webserver serve a cópia, não
 *      o vendor/, e o visitante continua recebendo o JS antigo. Arquivo da cópia que não existe mais no
 *      pacote é só listado, nunca apagado. Sem cópia publicada (rota-fallback), não há o que copiar.
 *      3.x: atualiza também as regras do ozi-ui no AGENTS.md, se o `ozi:agents --write` já as pôs lá.
 *   3. Lista as versões desde a última vez que o comando rodou (marcada em storage/app/ozi-ui.version),
 *      tiradas do CHANGELOG.md do pacote, com as correções de segurança em destaque.
 *   4. Roda o `ozi:check --lint` (atributos das views, plugins carregados e, na 3.x, os nomes da 2.x do
 *      ozi-load no código do app: 'zld-load', X-ZLD, zldJson, OZI-W005) e devolve o código dele.
 *
 * Nunca roda o composer nem mexe em config/ozi-ui.php.
 */
class OziUpgradeCommand extends Command
{
    use OziCommandText;

    protected $signature   = 'ozi:upgrade {--dry-run} {--no-lint} {--lang=}';
    protected $description = '';

    /** Assinatura e descrição no idioma do app (2.12.1). */
    public function __construct()
    {
        $l = OziAssets::normalizeLocale((string) app()->getLocale());
        $this->signature   = 'ozi:upgrade
        {--dry-run : ' . $this->t('upgrade.opt.dry', [], $l) . '}
        {--no-lint : ' . $this->t('upgrade.opt.no_lint', [], $l) . '}
        {--lang= : ' . $this->t('opt.lang', [], $l) . '}';
        $this->description = $this->t('upgrade.description', [], $l);

        parent::__construct();
    }

    public function handle(): int
    {
        $root    = realpath(__DIR__ . '/../..') ?: (__DIR__ . '/../..');
        $pkg     = $root . '/public/plugins/ozi-ui';
        // 3.x (#56): versão pela tag, lida pelo InstalledVersions. Num branch de desenvolvimento
        // (3.x-dev) não há versão ordenável: mostra o branch + commit, sem marca e sem lista.
        $release = OziVersion::release();
        $version = $release ?? '?';
        $isDev   = OziVersion::isDev();
        $dry     = (bool) $this->option('dry-run');
        $marker  = storage_path('app/ozi-ui.version');
        $prev    = is_file($marker) ? trim((string) file_get_contents($marker)) : null;

        $this->newLine();
        $this->line('  <fg=red>ozi</><fg=#e67e22>-ui</> ' . $this->t('upgrade.title') . ($dry ? ' <fg=gray>' . $this->t('upgrade.dry_note') . '</>' : ''));
        $this->newLine();
        $this->line('  ' . $this->t('upgrade.installed', ['v' => OziVersion::label()])
            . ($prev !== null && $prev !== '' && $prev !== $version ? ' <fg=gray>' . $this->t('upgrade.before', ['v' => $prev]) . '</>' : ''));
        // 3.x (#63): uma linha por satélite; o CHANGELOG listado abaixo é só o do core
        foreach (app(OziAssets::class)->getSatellites() as $s) {
            $this->line('  ' . $this->t('upgrade.satellite', ['package' => $s['package'], 'v' => $s['version']]));
        }
        $this->newLine();

        // ── 1. cópia publicada ───────────────────────────────────────────
        $published = public_path(trim((string) config('ozi-ui.base_path', 'plugins/ozi-ui'), '/'));
        if (!is_file($published . '/ozi.js')) {
            $this->line('  <fg=gray>' . $this->t('upgrade.no_published') . '</>');
        } elseif (!is_dir($pkg)) {
            $this->line('  <fg=red>✘</> ' . $this->t('upgrade.pkg_missing', ['path' => $pkg]));
            return self::FAILURE;
        } else {
            $this->syncPublished($pkg, $published, $dry);
        }
        $this->syncAgents($dry);
        $this->newLine();

        // ── 2. o que mudou desde a última vez ────────────────────────────
        if ($isDev) {
            $this->line('  <fg=gray>' . $this->t('upgrade.dev_branch') . '</>');
        } else {
            $this->listChanges($root . '/CHANGELOG.md', $prev, $version);
        }

        if (!$dry && $release !== null) {
            File::ensureDirectoryExists(dirname($marker));
            file_put_contents($marker, $version . "\n");
        }

        // ── 3. lint ──────────────────────────────────────────────────────
        if ($this->option('no-lint')) {
            $this->newLine();
            return self::SUCCESS;
        }

        return $this->call('ozi:check', ['--lint' => true, '--lang' => $this->textLocale()]);
    }

    /** 3.x (B31): as regras do AGENTS.md acompanham a versão, só onde o `ozi:agents --write` já as pôs. */
    protected function syncAgents(bool $dry): void
    {
        $file = base_path('AGENTS.md');
        $old  = is_file($file) ? (string) file_get_contents($file) : '';
        if (!str_contains($old, OziAgentsCommand::START) && !str_contains($old, OziAgentsCommand::END)) return;

        $new = OziAgentsCommand::replace($old);
        if ($new === null) {
            $this->line('  <fg=yellow>⚠</> ' . $this->t('upgrade.agents_marks'));
        } elseif ($new !== $old && ($dry || @file_put_contents($file, $new) !== false)) {
            $this->line('  <fg=green>✔</> ' . $this->t($dry ? 'upgrade.agents_dry' : 'upgrade.agents'));
        } elseif ($new !== $old) {
            $this->line('  <fg=red>✘</> ' . $this->t('agents.not_written'));
        }
    }

    /** Copia do pacote para a cópia publicada só o que é novo ou diferente. */
    protected function syncPublished(string $pkg, string $published, bool $dry): void
    {
        $pkgFiles = $this->files($pkg);
        $pubFiles = $this->files($published);

        $new = $changed = $same = 0;
        foreach ($pkgFiles as $rel => $abs) {
            $dest = $published . '/' . $rel;
            if (!isset($pubFiles[$rel])) {
                $new++;
            } elseif (md5_file($abs) !== md5_file($dest)) {
                $changed++;
            } else {
                $same++;
                continue;
            }
            if (!$dry) {
                File::ensureDirectoryExists(dirname($dest));
                copy($abs, $dest);
            }
        }

        $label = str_replace([base_path(), '\\'], ['', '/'], $published);
        $verb  = $this->t($dry ? 'upgrade.verb_dry' : 'upgrade.verb');
        if ($new + $changed === 0) {
            $this->line('  <fg=green>✔</> ' . $this->t('upgrade.copy_same', ['path' => ltrim($label, '/'), 'n' => $same]));
        } else {
            $this->line('  <fg=green>✔</> ' . $this->t('upgrade.copy_changed', [
                'path' => ltrim($label, '/'), 'changed' => $changed, 'verb' => $verb, 'new' => $new, 'same' => $same,
            ]));
        }

        $stale = array_diff_key($pubFiles, $pkgFiles);
        if ($stale) {
            ksort($stale);
            $this->line('  <fg=yellow>⚠</> ' . $this->t('upgrade.stale', ['n' => count($stale)]));
            foreach (array_slice(array_keys($stale), 0, 10) as $rel) {
                $this->line("      <fg=white>{$rel}</>");
            }
            if (count($stale) > 10) $this->line('      <fg=gray>' . $this->t('upgrade.stale_more', ['n' => count($stale) - 10]) . '</>');
        }
    }

    /** @return array<string,string> caminho relativo (com /) => caminho absoluto */
    protected function files(string $dir): array
    {
        $out = [];
        if (!is_dir($dir)) return $out;
        $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS));
        foreach ($it as $file) {
            if (!$file->isFile()) continue;
            $rel = str_replace('\\', '/', substr($file->getPathname(), strlen($dir) + 1));
            $out[$rel] = $file->getPathname();
        }
        return $out;
    }

    /** Versões do CHANGELOG.md entre a anterior (exclusive) e a instalada (inclusive). */
    protected function listChanges(string $changelog, ?string $prev, string $version): void
    {
        if ($prev === null || $prev === '') {
            $this->line('  <fg=gray>' . $this->t('upgrade.first_run') . '</>');
            $this->line('  <fg=gray>' . $this->t('upgrade.history') . '</>');
            return;
        }
        if ($prev === $version) {
            $this->line('  <fg=gray>' . $this->t('upgrade.same', ['v' => $version]) . '</>');
            return;
        }
        if (!is_file($changelog)) {
            $this->line('  <fg=gray>' . $this->t('upgrade.no_changelog') . '</>');
            return;
        }

        $rows = [];
        foreach (self::changelogSections((string) file_get_contents($changelog)) as $v => $body) {
            if (version_compare($v, $prev, '<=') || version_compare($v, $version, '>')) continue;
            $count = fn (string $h) => preg_match('/^### ' . $h . '\n(.*?)(?=^### |\z)/ms', $body, $m) ? preg_match_all('/^- /m', $m[1]) : 0;
            $security = [];
            if (preg_match('/^### Security\n(.*?)(?=^### |\z)/ms', $body, $m)) {
                preg_match_all('/^- \*\*(.+?)\*\*/m', $m[1], $t);
                $security = $t[1];
            }
            $rows[] = [$v, $security, $count('Fixed'), $count('Added')];
        }

        if (!$rows) {
            $this->line('  <fg=gray>' . $this->t('upgrade.none_between', ['prev' => $prev, 'v' => $version]) . '</>');
            return;
        }

        $sec = array_sum(array_map(fn ($r) => count($r[1]), $rows));
        $this->line('  ' . $this->t('upgrade.since', ['prev' => $prev, 'n' => count($rows)])
            . ($sec ? $this->t('upgrade.since_sec', ['n' => $sec]) : ''));
        foreach ($rows as [$v, $security, $fixed, $added]) {
            $parts = [];
            if ($security) $parts[] = '<fg=red>' . $this->t('upgrade.row_security', ['n' => count($security)]) . '</>';
            if ($fixed)    $parts[] = $this->t('upgrade.row_fixed', ['n' => $fixed]);
            if ($added)    $parts[] = $this->t('upgrade.row_added', ['n' => $added]);
            $this->line("    <fg=white>{$v}</>  " . ($parts ? implode(' · ', $parts) : '<fg=gray>—</>'));
            foreach ($security as $t) {
                $this->line('        <fg=red>!</> ' . strip_tags(str_replace('`', '', $t)));
            }
        }
        $this->line('  <fg=gray>' . $this->t('upgrade.details') . '</>');
    }

    /**
     * Seções `## [versão] …` do CHANGELOG.md, na ordem do arquivo: versão => corpo. Aceita
     * pré-release (`## [3.0.0-alpha.1]`, 3.x); `[Unreleased]` fica de fora.
     *
     * @return array<string,string>
     */
    public static function changelogSections(string $src): array
    {
        $src = str_replace("\r\n", "\n", $src);
        preg_match_all('/^## \[(\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?)\][^\n]*\n(.*?)(?=^## \[|\z)/ms', $src, $sec, PREG_SET_ORDER);
        $out = [];
        foreach ($sec as $s) $out[$s[1]] = $s[2];
        return $out;
    }
}
