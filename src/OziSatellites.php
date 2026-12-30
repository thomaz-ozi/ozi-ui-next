<?php

namespace OziUI\Core;

/**
 * Porta interna dos satélites (3.x, #63 item 3; desenho em ozi-ui-docs/v3/desenho/porta-satelites.md).
 *
 * @internal Só para pacotes `ozi-ui/*` e `ozi-device/*` (#73, lista fechada em ORIGINS), fora da doc pública. Congelada até a 4.0: `register()`, o formato 1 do
 * `ozi-satellite.json`, a URL `plugins/ozi-ui/satellites/<nome>/…` e o `data-ozi-satellites` do boot.
 *
 * O service provider do satélite, no `register()`:
 *
 *     \OziUI\Core\OziSatellites::register(__DIR__ . '/../ozi-satellite.json');
 *
 * Descritor (dados, fonte única para o PHP e o JS):
 *
 *     { "format": 1, "package": "ozi-device/audio", "core": "3.0", "assets": "public",
 *       "plugins": { "audio": { "deps": ["load"], "js": "js/ozi-audio.js", "css": "css/ozi-audio.css",
 *                               "lang": "lang/{lang}.js", "icons": "svg/", "manifest": "ozi-audio.manifest.json" } },
 *       "groups": { "livewire": ["audio"] } }
 *
 * "core" (opcional, B63): versão mínima do core, "X.Y" = o ^X.Y do Composer. Aqui só se confere a forma; quem compara
 * é o navegador (no Composer o `require` já garante), e só avisa.
 *
 * Erro no descritor nunca lança: vira problema (OZI-W002 no `@oziScripts`, como a chave desconhecida) e o
 * satélite, ou só a parte quebrada, fica de fora. A página segue.
 */
final class OziSatellites
{
    public const FORMAT = 1;

    /**
     * Origens aceitas (#73). O nome final é único no conjunto (vira chave, pasta e URL): ozi-ui/x e ozi-device/x não
     * convivem, vale o primeiro. `core` é reservado nas duas. A mesma lista está no _addPlugins do core/ozi-conf.js.
     */
    public const ORIGINS = ['ozi-ui', 'ozi-device'];

    /** Campos de uma entrada de plugin; os de arquivo são caminhos relativos a "assets". */
    public const FILE_FIELDS = ['js', 'css', 'lang', 'icons', 'manifest'];

    /** @var array<string,array> nome => satélite normalizado (ordem do registro) */
    private static array $satellites = [];

    /** @var array<int,array{0:string,1:array}> problemas: [código, parâmetros] */
    private static array $problems = [];

    /** @var array<string,true> descritores já vistos (register() repetido não duplica) */
    private static array $seen = [];

    /**
     * Registra o satélite descrito em `$path`. Devolve o nome (`audio`) ou null se o descritor não serve.
     * Repetir o mesmo arquivo não faz nada (o provider pode rodar mais de uma vez nos testes).
     */
    public static function register(string $path): ?string
    {
        $real = realpath($path) ?: $path;
        if (isset(self::$seen[$real])) {
            foreach (self::$satellites as $name => $s) if ($s['descriptor'] === $real) return $name;
            return null;
        }
        self::$seen[$real] = true;

        if (!is_file($path)) return self::problem('missing', ['file' => $path]);

        $data = json_decode((string) file_get_contents($path), true);
        if (!is_array($data)) return self::problem('json', ['file' => $path]);

        if (($data['format'] ?? null) !== self::FORMAT) {
            return self::problem('format', ['file' => $path, 'format' => json_encode($data['format'] ?? null)]);
        }

        $package = (string) ($data['package'] ?? '');
        if (!preg_match('#^(?:' . implode('|', self::ORIGINS) . ')/([a-z][a-z0-9-]*)$#D', $package, $m) || $m[1] === 'core') {
            return self::problem('package', ['file' => $path, 'package' => $package]);
        }
        $name = $m[1];
        if (isset(self::$satellites[$name])) {
            $first = self::$satellites[$name]['package'];
            return $first === $package
                ? self::problem('twice', ['package' => $package])
                : self::problem('name', ['package' => $package, 'name' => $name, 'first' => $first]);
        }

        $root = realpath(dirname($real) . '/' . trim((string) ($data['assets'] ?? 'public'), '/'));
        if ($root === false || !is_dir($root)) return self::problem('assets', ['package' => $package]);

        $core = $data['core'] ?? null;
        if ($core !== null && (!is_string($core) || !preg_match('/^\d+\.\d+$/D', $core))) {
            self::problem('core', ['package' => $package, 'core' => json_encode($core)]);
            $core = null;
        }

        $plugins = [];
        foreach ((array) ($data['plugins'] ?? []) as $key => $entry) {
            $key = (string) $key;
            if (!preg_match('/^[a-z][a-z0-9-]*$/', $key) || !is_array($entry)) {
                self::problem('key', ['package' => $package, 'key' => $key]);
                continue;
            }
            $clean = ['deps' => array_values(array_map('strval', (array) ($entry['deps'] ?? [])))];
            // o arquivo tem de existir dentro de "assets" (o {lang} é conferido com o pt-BR, que todo plugin tem)
            $inside = function ($rel, string $field) use ($root, $package, $key): ?string {
                $rel = ltrim(str_replace('\\', '/', (string) $rel), '/');
                $hit = realpath($root . '/' . str_replace('{lang}', 'pt-BR', $rel));
                if (str_contains($rel, '..') || $hit === false || !str_starts_with($hit, $root . DIRECTORY_SEPARATOR)) {
                    self::problem('file', ['package' => $package, 'key' => $key, 'field' => $field, 'path' => $rel]);
                    return null;
                }
                return $rel;
            };
            $ok = true;
            foreach (self::FILE_FIELDS as $field) {
                $rel = $entry[$field] ?? null;
                if ($rel === null || $rel === '') { $clean[$field] = null; continue; }
                $clean[$field] = $inside($rel, $field);
                if ($clean[$field] === null && $field === 'js') $ok = false;
            }
            if (!$ok) continue;
            // CSS por tema (`oziConf({ theme })`): o JS põe o do tema ativo (OziConf._themeCss)
            if (is_array($entry['themes'] ?? null)) {
                $themes = [];
                foreach ($entry['themes'] as $theme => $rel) {
                    if (!preg_match('/^[a-z][a-z0-9_-]*$/', (string) $theme) || !is_string($rel) || $rel === '') {
                        self::problem('file', ['package' => $package, 'key' => $key, 'field' => 'themes.' . $theme, 'path' => (string) (is_string($rel) ? $rel : '')]);
                        continue;
                    }
                    $hit = $inside($rel, 'themes.' . $theme);
                    if ($hit !== null) $themes[(string) $theme] = $hit;
                }
                if ($themes !== []) $clean['themes'] = $themes;
            }
            $plugins[$key] = $clean;
        }
        if ($plugins === []) return self::problem('empty', ['package' => $package]);
        // B61: o @oziScripts e o navegador toleram (a volta é ignorada), mas a ordem deixa de valer
        if ($cycle = OziAssets::depsCycle(array_column(array_map(fn ($k, $p) => [$k, $p['deps']], array_keys($plugins), $plugins), 1, 0))) {
            self::problem('cycle', ['package' => $package, 'path' => implode(' → ', $cycle)]);
        }

        $groups = [];
        foreach ((array) ($data['groups'] ?? []) as $group => $keys) {
            $groups[(string) $group] = array_values(array_filter(
                array_map('strval', (array) $keys),
                fn ($k) => isset($plugins[$k])
            ));
        }

        self::$satellites[$name] = [
            'name'       => $name,
            'package'    => $package,
            'core'       => $core,
            'descriptor' => $real,
            'root'       => $root,
            'plugins'    => $plugins,
            'groups'     => $groups,
        ];

        return $name;
    }

    /** @return array<string,array> nome => satélite (descritor válido) */
    public static function all(): array
    {
        return self::$satellites;
    }

    /** Pasta de assets de um satélite (a rota-fallback serve daqui). @return array<string,string> nome => pasta */
    public static function roots(): array
    {
        return array_map(fn ($s) => $s['root'], self::$satellites);
    }

    /**
     * Problemas do registro e da montagem, no idioma pedido (pt-BR, en, es), cada um com o prefixo de aviso.
     *
     * @return array<int,string>
     */
    public static function problemMessages(string $locale): array
    {
        $t = self::TEXT[$locale] ?? self::TEXT['en'];
        return array_map(function ($p) use ($t) {
            $text = $t[$p[0]] ?? $p[0];
            foreach ($p[1] as $k => $v) $text = str_replace('{' . $k . '}', (string) $v, $text);
            return 'OZI-W002 ' . $text;
        }, self::$problems);
    }

    /** Problema achado fora do registro (ex.: o OziAssets, ao juntar o satélite às listas do core). */
    public static function problem(string $code, array $params = []): ?string
    {
        foreach (self::$problems as $p) if ($p[0] === $code && $p[1] == $params) return null;
        self::$problems[] = [$code, $params];
        return null;
    }

    /** Testes: esquece tudo. */
    public static function reset(): void
    {
        self::$satellites = [];
        self::$problems   = [];
        self::$seen       = [];
    }

    private const TEXT = [
        'pt-BR' => [
            'missing' => 'descritor de satélite não encontrado: {file}.',
            'json'    => 'descritor de satélite com JSON inválido: {file}.',
            'format'  => 'descritor de satélite com "format" {format} em {file} (este core entende o 1).',
            'package' => 'satélite "{package}" em {file}: a porta só aceita pacotes ozi-ui/<nome> e ozi-device/<nome>.',
            'core'    => 'satélite "{package}": "core" {core} inválido (use só a versão mínima, como "3.0"); o campo foi ignorado.',
            'cycle'   => 'satélite "{package}": dependência circular entre os plugins dele: {path}.',
            'twice'   => 'satélite "{package}" registrado duas vezes (descritores diferentes); vale o primeiro.',
            'name'    => 'satélite "{package}": o nome "{name}" já é do "{first}"; vale o primeiro, e este ficou de fora.',
            'assets'  => 'satélite "{package}": a pasta de "assets" não existe.',
            'key'     => 'satélite "{package}": chave de plugin "{key}" inválida.',
            'file'    => 'satélite "{package}", plugin "{key}": "{field}" aponta "{path}", que não existe na pasta de assets.',
            'empty'   => 'satélite "{package}" sem nenhum plugin válido: ficou de fora.',
            'clash'   => 'satélite "{package}": a chave "{key}" já existe no core; o plugin do satélite ficou de fora.',
            'dep'     => 'satélite "{package}", plugin "{key}": dependência "{dep}" desconhecida (nem do core, nem do satélite).',
            'group'   => 'satélite "{package}": o grupo "{group}" não existe no core; o satélite não cria grupo.',
        ],
        'en' => [
            'missing' => 'satellite descriptor not found: {file}.',
            'json'    => 'satellite descriptor with invalid JSON: {file}.',
            'format'  => 'satellite descriptor with "format" {format} in {file} (this core understands 1).',
            'package' => 'satellite "{package}" in {file}: the port only accepts ozi-ui/<name> and ozi-device/<name> packages.',
            'core'    => 'satellite "{package}": invalid "core" {core} (use only the minimum version, like "3.0"); the field was ignored.',
            'cycle'   => 'satellite "{package}": circular dependency between its plugins: {path}.',
            'twice'   => 'satellite "{package}" registered twice (different descriptors); the first one wins.',
            'name'    => 'satellite "{package}": the name "{name}" already belongs to "{first}"; the first one wins and this one was left out.',
            'assets'  => 'satellite "{package}": the "assets" folder does not exist.',
            'key'     => 'satellite "{package}": invalid plugin key "{key}".',
            'file'    => 'satellite "{package}", plugin "{key}": "{field}" points to "{path}", which does not exist in the assets folder.',
            'empty'   => 'satellite "{package}" has no valid plugin: it was left out.',
            'clash'   => 'satellite "{package}": the key "{key}" already exists in the core; the satellite plugin was left out.',
            'dep'     => 'satellite "{package}", plugin "{key}": unknown dependency "{dep}" (neither core nor satellite).',
            'group'   => 'satellite "{package}": the group "{group}" does not exist in the core; a satellite does not create groups.',
        ],
        'es' => [
            'missing' => 'descriptor de satélite no encontrado: {file}.',
            'json'    => 'descriptor de satélite con JSON no válido: {file}.',
            'format'  => 'descriptor de satélite con "format" {format} en {file} (este core entiende el 1).',
            'package' => 'satélite "{package}" en {file}: la puerta solo acepta paquetes ozi-ui/<nombre> y ozi-device/<nombre>.',
            'core'    => 'satélite "{package}": "core" {core} no válido (use solo la versión mínima, como "3.0"); el campo se ignoró.',
            'cycle'   => 'satélite "{package}": dependencia circular entre sus plugins: {path}.',
            'twice'   => 'satélite "{package}" registrado dos veces (descriptores distintos); vale el primero.',
            'name'    => 'satélite "{package}": el nombre "{name}" ya es de "{first}"; vale el primero y este quedó fuera.',
            'assets'  => 'satélite "{package}": la carpeta de "assets" no existe.',
            'key'     => 'satélite "{package}": clave de plugin "{key}" no válida.',
            'file'    => 'satélite "{package}", plugin "{key}": "{field}" apunta a "{path}", que no existe en la carpeta de assets.',
            'empty'   => 'satélite "{package}" sin ningún plugin válido: quedó fuera.',
            'clash'   => 'satélite "{package}": la clave "{key}" ya existe en el core; el plugin del satélite quedó fuera.',
            'dep'     => 'satélite "{package}", plugin "{key}": dependencia "{dep}" desconocida (ni del core ni del satélite).',
            'group'   => 'satélite "{package}": el grupo "{group}" no existe en el core; un satélite no crea grupos.',
        ],
    ];
}
