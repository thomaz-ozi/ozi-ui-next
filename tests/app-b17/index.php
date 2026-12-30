<?php
/**
 * App de prova da B17 (#42 item 1): Laravel e Livewire de verdade, montado pelo run.mjs numa pasta temporária.
 * Serve de roteador do `php -S` e, com argumentos, de artisan (`php index.php ozi:cache`).
 */
use Illuminate\Support\Facades\Route;
use Orchestra\Testbench\Foundation\Application;

$pkg  = getenv('OZI_PKG');
$base = str_replace('\\', '/', __DIR__);
$path = PHP_SAPI === 'cli' ? '' : (string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
// arquivo parado sai direto, como num servidor web
foreach (['/js/' => $base . '/public', '/plugins/ozi-ui/' => $pkg . '/public'] as $pre => $dir) {
    if (!str_starts_with($path, $pre) || !is_file($dir . $path)) continue;
    header('Content-Type: ' . (str_ends_with($path, '.css') ? 'text/css' : (str_ends_with($path, '.svg') ? 'image/svg+xml' : (str_ends_with($path, '.json') ? 'application/json' : 'text/javascript'))));
    readfile($dir . $path);
    return true;
}
require $pkg . '/vendor/autoload.php';
foreach (glob($base . '/app/Livewire/*.php') as $f) require $f;

$app = Application::create(basePath: $base, options: ['load_environment_variables' => false, 'extra' => ['providers' => [
    Livewire\LivewireServiceProvider::class, OziUI\Core\OziCoreServiceProvider::class,
]]]);
config([
    'app.key' => 'base64:' . base64_encode(str_repeat('k', 32)), 'app.debug' => is_file($base . '/debug'), 'app.locale' => 'pt_BR',
    'session.driver' => 'file', 'cache.default' => 'array', 'logging.default' => 'single', 'ozi-ui.scripts' => 'used',
    'logging.channels.single' => ['driver' => 'single', 'path' => $base . '/storage/logs/app.log'],
    'view.paths' => [$base . '/resources/views'], 'view.compiled' => $base . '/storage/framework/views',
]);
$app['view']->getFinder()->setPaths([$base . '/resources/views']);
$app['view']->addNamespace('acme', $base . '/vendor/acme/pag/views');   // pacote de terceiros
$app['translator']->setLocale('pt_BR');
$app->setLocale('pt_BR');
Livewire\Livewire::component('depois', App\Livewire\Depois::class);

if (PHP_SAPI === 'cli') {
    exit($app->make(Illuminate\Contracts\Console\Kernel::class)->call($argv[1]));
}

Route::middleware('web')->group(function () use ($base) {
    Route::view('/', 'inicio');
    Route::view('/editor', 'editor');
    Route::view('/parcial', 'parciais.linha');
    Route::get('/banco', fn () => view('banco', ['html' => file_get_contents($base . '/storage/conteudo.txt')]));
});
$request = Illuminate\Http\Request::capture();
$kernel  = $app->make(Illuminate\Contracts\Http\Kernel::class);
$kernel->handle($request)->send();
