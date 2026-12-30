<?php

namespace OziUI\Core;

/**
 * O que o app usa do ozi-ui (3.x, #42 item 1, B17): a lista do `@oziScripts` sem argumento.
 *
 * Uma lista só, a união do app inteiro, igual em todas as páginas. Regra: na dúvida, carregar a mais, nunca a menos.
 *   - lê views (do app e dos pacotes), PHP do app, JS de resources/ e de public/;
 *   - o que ela sabe que não consegue ler (`data-ozi-{{ $x }}`, <x-dynamic-component :component="$x">) vai para `all`,
 *     e a página carrega tudo. HTML vindo do banco ({!! $html !!}) ela não vê: é o caso da lista manual;
 *   - o cache guarda data e tamanho do que foi lido. Qualquer diferença = cache velho = tudo.
 *
 * @internal
 */
final class OziScan
{
    private const FORMAT = 1;

    private const FILES = '/\.(php|jsx?|mjs|tsx?|vue|svelte|html?)$/i';

    /** Quantos arquivos a última run() leu (os outros vieram da anterior). */
    public int $read = 0;

    private string $base;

    /** @var array<string,string> namespace do manifesto => chave do @oziScripts */
    private array $namespaces = [];

    /** @var array<string,true> chaves que existem */
    private array $known = [];

    /** @var array<string,string> chave => por que entra sempre */
    private array $always = [];

    private array $files = [];
    private array $dirs  = [];
    private array $found = [];

    public function __construct()
    {
        $this->base = self::slash(base_path());
        $reg = json_decode((string) @file_get_contents(__DIR__ . '/../public/plugins/ozi-ui/core/ozi-attrs.json'), true);
        if (!is_array($reg) || empty($reg['namespaces']) || empty($reg['always'])) {
            throw new \RuntimeException('core/ozi-attrs.json ilegível');
        }
        foreach ($reg['namespaces'] as $ns) $this->namespaces[$ns] = $ns === 'livewire' ? 'livewire-adapter' : $ns;
        foreach ($reg['always'] as $key) $this->always[$key] = 'code';

        // satélites: o namespace sai do manifesto; sem manifesto legível, na dúvida entra sempre
        $kept = app(OziAssets::class)->getSatellites();
        foreach (OziSatellites::all() as $name => $sat) {
            foreach ($kept[$name]['plugins'] ?? [] as $key => $entry) {
                $data = empty($entry['manifest']) ? null : json_decode((string) @file_get_contents($sat['root'] . '/' . $entry['manifest']), true);
                if (is_string($data['namespace'] ?? null)) $this->namespaces[$data['namespace']] ??= $key;
                else $this->always[$key] = 'code';
            }
        }
        if (class_exists(\Livewire\Livewire::class)) {
            $this->always['livewire-adapter'] = $this->always['layer-host'] = 'livewire';
        }
        $this->known = array_fill_keys(app(OziAssets::class)->knownKeys(), true);
    }

    // ── varredura ────────────────────────────────────────────────────────

    /**
     * @param  array|null  $prev  varredura anterior: o arquivo com a mesma data e o mesmo tamanho não é lido de novo
     * @return array{format:int,id:string,keys:array<int,string>,all:?string,why:array<string,string>,files:array,dirs:array,found:array}
     */
    public function run(?array $prev = null): array
    {
        clearstatcache();
        [$this->files, $this->dirs, $this->found, $this->read] = [[], [], [], 0];

        foreach ($this->roots() as [$dir, $package]) $this->walk($dir, $package, $prev);
        // pacotes: mudam pelo Composer
        $this->files['vendor/composer/installed.php'] = self::stat($this->base . '/vendor/composer/installed.php');

        $why = $this->always;
        $all = null;
        ksort($this->found);
        foreach ($this->found as $rel => $hits) {
            foreach ($hits as $key => $line) {
                if ($key === '?') { $all ??= $rel . ':' . $line; continue; }
                $why[$key] ??= $rel . ':' . $line;
            }
        }
        if (isset($why['search'])) $why['search-plugin'] ??= $why['search'];
        ksort($why);

        return [
            'format' => self::FORMAT, 'id' => bin2hex(random_bytes(6)), 'keys' => array_keys($why), 'all' => $all, 'why' => $why,
            'files' => $this->files, 'dirs' => $this->dirs, 'found' => $this->found,
        ];
    }

    /** @return array<int,array{0:string,1:bool}> pastas a varrer; true = view de pacote dentro do vendor/ */
    private function roots(): array
    {
        $dirs = [app_path(), $this->base . '/routes', resource_path(), public_path()];

        $composer = json_decode((string) @file_get_contents($this->base . '/composer.json'), true);
        foreach ((array) ($composer['autoload']['psr-4'] ?? []) as $paths) {
            foreach ((array) $paths as $p) {
                if (trim((string) $p, './') !== '') $dirs[] = $this->base . '/' . rtrim((string) $p, '/');
            }
        }

        $finder = app('view')->getFinder();
        $dirs   = array_merge($dirs, $finder->getPaths(), ...array_values($finder->getHints()));

        $own  = self::slash((string) realpath(__DIR__ . '/../resources')) . '/';
        $out  = [];
        foreach ($dirs as $dir) {
            $dir  = self::slash((string) $dir);
            $real = is_dir($dir) ? self::slash((string) realpath($dir)) : $dir;
            // as views do próprio ozi-ui escrevem todos os atributos; as do Laravel (erros, paginação), nenhum
            if (str_starts_with($real . '/', $own) || str_contains($real, '/vendor/laravel/framework/')) continue;
            // pacote ligado por pasta (path repo): o installed.php não muda com ele, então vale pelo caminho real
            $rel = $this->rel($dir);
            if (str_starts_with($rel, 'vendor/') && !str_starts_with($this->rel($real), 'vendor/')) $dir = $real;
            $out[$dir] = [$dir, str_starts_with($this->rel($dir), 'vendor/')];
        }
        return array_values($out);
    }

    private function walk(string $dir, bool $package, ?array $prev): void
    {
        $rel = $this->rel($dir);
        if (isset($this->dirs[$rel])) return;
        $names = self::names($dir);
        if (!$package) {
            // a data tem precisão de 1 s: pasta mexida agora mesmo guarda 0, e a conferência compara os nomes
            $time = (int) @filemtime($dir);
            $this->dirs[$rel] = [$time >= time() - 1 ? 0 : $time, md5(implode('|', $names))];
        }

        foreach ($names as $name) {
            $path = $dir . '/' . rtrim($name, '/');
            if (str_ends_with($name, '/')) {
                if (!$this->skipped($path)) $this->walk($path, $package, $prev);
                continue;
            }
            $r    = $this->rel($path);
            $stat = self::stat($path);
            if (!$package) $this->files[$r] = $stat;
            if (!$package && $prev !== null && ($prev['files'][$r] ?? null) === $stat) {
                $hits = $prev['found'][$r] ?? [];
            } else {
                $src = @file_get_contents($path);
                $this->read++;
                $hits = $src === false ? ['?' => 1] : $this->keysIn($src, str_ends_with($path, '.blade.php'), $package);
            }
            if ($hits !== []) $this->found[$r] = $hits;
        }
    }

    /** O que interessa numa pasta: subpastas (com "/" no fim) e arquivos que a varredura lê, em ordem. */
    private static function names(string $dir): array
    {
        $out = [];
        foreach (@scandir($dir) ?: [] as $n) {
            if ($n[0] === '.' || $n === 'node_modules') continue;
            $isFile = preg_match(self::FILES, $n) === 1;
            if ($isFile && is_file("$dir/$n")) $out[] = $n;
            elseif (is_dir("$dir/$n") && !is_link("$dir/$n")) $out[] = $n . '/';
        }
        return $out;
    }

    /** O vendor/ do app, o que o build gera em public/ e os assets publicados do próprio ozi-ui. */
    private function skipped(string $path): bool
    {
        $public = self::slash(public_path());
        return in_array($path, [
            $this->base . '/vendor', $public . '/build', $public . '/storage',
            $public . '/' . trim((string) config('ozi-ui.base_path', 'plugins/ozi-ui'), '/'),
        ], true);
    }

    /** @return array<string,int> chave => linha do primeiro uso; '?' = algo que não dá para ler */
    private function keysIn(string $src, bool $blade, bool $package = false): array
    {
        if (!preg_match('/ozi|zld|x-dynamic-component/i', $src)) return [];
        if ($blade) {   // comentário do Blade não chega à página; as linhas continuam no lugar
            $src = preg_replace_callback('/\{\{--.*?--\}\}/s', fn ($m) => str_repeat("\n", substr_count($m[0], "\n")), $src) ?? $src;
        }

        $hits = [];
        $add  = function (?string $key, int $at) use (&$hits, $src): void {
            if ($key === null || isset($hits[$key])) return;
            $hits[$key] = substr_count($src, "\n", 0, $at) + 1;
        };
        $each = function (string $re, \Closure $do) use ($src): void {
            preg_match_all($re, $src, $m, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
            foreach ($m as $hit) $do($hit[1][0] ?? '', $hit[0][1], $hit[0][0]);
        };

        $each('/data-((?:ozi|zld)-[a-z0-9][a-z0-9-]*)/i', fn ($n, $at) => $add($this->keyOf(strtolower($n)), $at));
        $each('/dataset\??(?:\.|\[\s*[\'"])(ozi[A-Z]\w*|zld[A-Z]\w*)/', fn ($n, $at) => $add($this->keyOf(self::kebab($n)), $at));
        $each('/\bOZI\??\.(?:components|modules|behaviors)\??\.(\w+)/', fn ($n, $at) => $add($this->keyOf('ozi-' . self::kebab($n)), $at));
        $each('/[\'"]ozi-([a-z][a-z-]*)[\'"]/', fn ($n, $at) => $add($this->keyOf('ozi-' . $n), $at));
        $each('/<x-ozi-([a-z][a-z0-9-]*)/', function ($tag, $at) use ($add) {
            foreach ($this->keysOfTag($tag) as $key) $add($key, $at);
        });
        // o Markdown do editor é um arquivo à parte; com os atributos repassados não dá para saber
        $each('/<x-ozi-editor\b((?:[^"\'>]|"[^"]*"|\'[^\']*\')*)>/', function ($attrs, $at) use ($add) {
            if (preg_match('/markdown|\$attributes|:\w+=["\']\$attrs/i', $attrs)) $add('editor-md', $at);
        });

        // [dúvida] nome montado logo depois do prefixo: {{ }}, {!! !!}, ${ }, {$x}, $x, <?=, %s, ou aspas e soma
        $each('/data-ozi-(?=\{\{|\{!!|\$\{|\{\$|\$\w|<\?|%s|[\'"`]\s*(?:\+|\.(?!length)))/', fn ($n, $at) => $add('?', $at));
        // [dúvida] componente dinâmico: só quando o nome pode ser um ozi-*. No pacote de terceiros, o nome vem do app
        if (!$package) {
            $each('/<x-dynamic-component\b(?:[^"\'>]|"[^"]*"|\'[^\']*\')*?\s:component=("[^"]*"|\'[^\']*\')/', function ($expr, $at) use ($add) {
                $expr = trim(substr($expr, 1, -1));
                if (!preg_match('/^([\'"])([^\'"]*)\1(\s*$)?/', $expr, $m)) { $add('?', $at); return; }
                if (!isset($m[3]) && ($m[2] === '' || str_starts_with($m[2], 'ozi') || str_starts_with('ozi-', $m[2]))) $add('?', $at);
            });
        }
        return $hits;
    }

    /** 'ozi-select-item-value' → 'select'; null = compartilhado, desconhecido ou só CSS. */
    private function keyOf(string $name): ?string
    {
        if (str_starts_with($name, 'zld')) return 'load';
        $name = substr($name, 4);
        if ($name === 'editor-md') return $name;   // -table e -image o editor pede sozinho, na hora
        $name = ['password-rules' => 'password'][$name] ?? $name;
        foreach ($this->namespaces as $ns => $key) {
            if ($name === $ns || str_starts_with($name, $ns . '-')) return isset($this->known[$key]) ? $key : null;
        }
        return in_array($name, ['password', 'time-engine', 'actions', 'validate'], true) ? $name : null;
    }

    /** O que a tag <x-ozi-…> escreve na página, lido da view dela (a do app, se houver, já foi varrida). */
    private function keysOfTag(string $tag): array
    {
        static $cache = [];
        if (isset($cache[$tag])) return $cache[$tag];
        $src  = (string) @file_get_contents(__DIR__ . '/../resources/views/components/ozi-' . $tag . '.blade.php');
        $keys = [$this->keyOf('ozi-' . $tag)];
        preg_match_all('/data-(ozi-[a-z0-9-]+)/', $src, $m);
        foreach ($m[1] as $n) $keys[] = $this->keyOf($n);
        return $cache[$tag] = array_values(array_unique(array_filter($keys, fn ($k) => $k !== null && $k !== 'editor-md')));
    }

    // ── cache ────────────────────────────────────────────────────────────

    /** O cache do deploy (`ozi:cache`, dentro do `optimize`). */
    public static function path(): string
    {
        return app()->bootstrapPath('cache/ozi-ui.php');
    }

    public static function load(?string $path = null): ?array
    {
        $path ??= self::path();
        if (!is_file($path)) return null;
        try { $cache = include $path; } catch (\Throwable) { return null; }
        return is_array($cache) && ($cache['format'] ?? null) === self::FORMAT ? $cache : null;
    }

    public static function save(array $scan, ?string $path = null): bool
    {
        $path ??= self::path();
        $tmp = $path . '.' . bin2hex(random_bytes(4)) . '.tmp';
        if (@file_put_contents($tmp, '<?php return ' . var_export($scan, true) . ';') === false) return false;
        if (!@rename($tmp, $path)) { @unlink($tmp); return false; }
        if (function_exists('opcache_invalidate')) @opcache_invalidate($path, true);
        return true;
    }

    /** O primeiro arquivo ou pasta que mudou desde a varredura, ou null se o cache vale. */
    public static function stale(array $cache): ?string
    {
        clearstatcache();
        $base = self::slash(base_path());
        $abs  = fn (string $rel) => preg_match('#^(/|[A-Za-z]:/)#', $rel) ? $rel : $base . '/' . $rel;

        foreach ($cache['files'] as $rel => $stat) {
            if (self::stat($abs($rel)) !== $stat) return $rel;
        }
        foreach ($cache['dirs'] as $rel => [$time, $names]) {
            $dir = $abs($rel);
            // a data da pasta muda com qualquer arquivo; só conta se mudou o que a varredura lê
            if ((int) @filemtime($dir) !== $time && md5(implode('|', self::names($dir))) !== $names) return $rel;
        }
        return null;
    }

    // ── miudezas ─────────────────────────────────────────────────────────

    /** @return array{0:int,1:int} data e tamanho; [0, 0] = não existe */
    private static function stat(string $path): array
    {
        return [(int) @filemtime($path), (int) @filesize($path)];
    }

    /** Relativo ao app: há deploy que troca a pasta a cada versão. Fora do app, o caminho inteiro. */
    private function rel(string $path): string
    {
        return str_starts_with($path, $this->base . '/') ? substr($path, strlen($this->base) + 1) : $path;
    }

    private static function slash(string $path): string
    {
        return rtrim(str_replace('\\', '/', $path), '/');
    }

    private static function kebab(string $name): string
    {
        return strtolower((string) preg_replace('/(?<!^)[A-Z]/', '-$0', $name));
    }
}
