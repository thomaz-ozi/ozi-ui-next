<?php

namespace OziUI\Examples;

use Illuminate\Database\Connectors\ConnectionFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\View\FileViewFinder;

/**
 * Roda os exemplos de `examples/` fora de um app de verdade: nas bancadas e nos testes do pacote (3.x, B30).
 *
 * Os arquivos são os de um app comum (`App\Livewire\Examples\…`, `App\Models\…`) e não podem ganhar nada só para rodar
 * aqui; quem acha as classes, as views, as rotas e os dados é este provider. A pasta `_support` não vai para quem instala.
 *
 * Os dados ficam num SQLite em memória, criado a cada pedido: salvar funciona, e no pedido seguinte tudo volta.
 */
class ExamplesServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        spl_autoload_register(static function (string $class): void {
            $file = match (true) {
                str_starts_with($class, 'App\\Livewire\\Examples\\') => self::classFile(substr($class, 22)),
                str_starts_with($class, 'App\\Models\\') => __DIR__ . '/Models/' . substr($class, 11) . '.php',
                default => null,
            };
            if ($file && is_file($file)) require_once $file;
        });

        // view('livewire.examples.select.edit') → examples/select/edit.blade.php
        $this->app->extend('view.finder', static function (FileViewFinder $old, $app) {
            $finder = new class($app['files'], $old->getPaths(), $old->getExtensions()) extends FileViewFinder {
                public function find($name)
                {
                    $file = str_starts_with($name, 'livewire.examples.')
                        ? dirname(__DIR__) . '/' . str_replace('.', '/', substr($name, 18)) . '.blade.php' : null;

                    return $file && is_file($file) ? $file : parent::find($name);
                }
            };
            foreach ($old->getHints() as $namespace => $paths) $finder->addNamespace($namespace, $paths);

            return $finder;
        });

        config(['database.connections.ozi_examples' => ['driver' => 'sqlite', 'database' => ':memory:', 'prefix' => '']]);
    }

    public function boot(): void
    {
        DB::extend('ozi_examples', function (array $config, string $name) {
            $db = $this->app->make(ConnectionFactory::class)->make($config, $name);
            (require __DIR__ . '/data.php')($db);

            return $db;
        });

        if ($this->app->routesAreCached()) return;
        foreach (glob(self::path('*/*.routes.php')) as $file) Route::middleware('web')->group($file);
    }

    public static function path(string $file = ''): string
    {
        return dirname(__DIR__) . '/' . $file;
    }

    /** @return array<string,array<string,array{title:string,props?:\Closure}>> */
    public static function index(): array
    {
        return require __DIR__ . '/index.php';
    }

    public static function component(string $folder, string $scenario): string
    {
        return 'App\\Livewire\\Examples\\' . Str::studly($folder) . '\\' . Str::studly($scenario);
    }

    /** @return array<string,string> aba → código, como está no arquivo */
    public static function code(string $folder, string $scenario): array
    {
        $files = [
            'Blade'    => "{$folder}/{$scenario}.blade.php",
            'Livewire' => $folder . '/' . Str::studly($scenario) . '.php',
            'Rota'     => "{$folder}/{$scenario}.routes.php",
        ];

        return array_map(static fn ($f) => trim(str_replace("\r\n", "\n", file_get_contents(self::path($f)))),
            array_filter($files, static fn ($f) => is_file(self::path($f))));
    }

    /** `Select\Edit` → examples/select/Edit.php; `AuthPass\Login` → examples/auth-pass/Login.php */
    private static function classFile(string $class): ?string
    {
        $parts = explode('\\', $class);

        return count($parts) === 2 ? self::path(Str::kebab($parts[0]) . '/' . $parts[1] . '.php') : null;
    }

    /** A página de um componente, para a bancada: `Route::get('/exemplos/{component}', …)`. */
    public static function page(string $component): \Illuminate\Contracts\View\View
    {
        $all = self::index();
        abort_unless(isset($all[$component]), 404);

        return view()->file(__DIR__ . '/page.blade.php', ['component' => $component, 'scenarios' => $all[$component]]);
    }
}
