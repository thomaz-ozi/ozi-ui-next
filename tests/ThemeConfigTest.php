<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;
use OziUI\Core\OziAssets;
use OziUI\Core\OziCoreServiceProvider;

/** O tema dito uma vez, em config('ozi-ui.theme'): CSS, classes do Blade e o navegador. */
class ThemeConfigTest extends TestCase
{
    /** @return list<string> */
    private function files(string $html): array
    {
        preg_match_all('#data-ozi-theme-file="([a-z0-9]+)"[^>]*themes/([a-z0-9]+/[a-z]+)\.css\?v=#', $html, $m);
        foreach ($m[1] as $i => $theme) $this->assertStringStartsWith($theme . '/', $m[2][$i]);
        return $m[2];
    }

    public function test_one_line_turns_the_theme_on_everywhere(): void
    {
        config(['ozi-ui.theme' => 'bootstrap5']);
        $css = Blade::render("@oziStyles(['select'])");

        $this->assertSame(['bootstrap5/tokens', 'bootstrap5/overrides', 'bootstrap5/dark'], $this->files($css));
        $this->assertGreaterThan(strpos($css, 'ozi-select.css'), strpos($css, 'bootstrap5/tokens.css'), 'o tema vem depois dos componentes');
        $this->assertStringContainsString(' data-ozi-preset="bootstrap5"', Blade::render("@oziScripts(['select'])"));
        $this->assertStringContainsString('form-control', Blade::render('<x-ozi-input name="a" />'));
    }

    public function test_the_files_it_writes_exist(): void
    {
        foreach (['bootstrap5', 'tailwind'] as $theme) {
            foreach ([null, false, true] as $layer) {
                config(['ozi-ui.theme' => $theme, 'ozi-ui.css_layer' => $layer]);
                $html = (new OziAssets())->styles(['select']);
                preg_match_all('#themes/[a-z0-9]+/[a-z]+\.css#', $html, $m);
                $this->assertCount(3, array_unique($m[0]));
                foreach ($m[0] as $file) $this->assertFileExists(__DIR__ . '/../public/plugins/ozi-ui/' . $file);
            }
        }
    }

    /** O visual padrão já está nos componentes; do tema dele, só o escuro. */
    public function test_without_a_theme_only_the_dark_file_is_added(): void
    {
        foreach (['default', '', null] as $theme) {
            config(['ozi-ui.theme' => $theme]);
            $css = (new OziAssets())->styles(['select']);
            $this->assertSame(['default/dark'], $this->files($css));
            $this->assertGreaterThan(strpos($css, 'ozi-select.css'), strpos($css, 'default/dark.css'));
            $this->assertFileExists(__DIR__ . '/../public/plugins/ozi-ui/themes/default/dark.css');
            $this->assertStringNotContainsString('data-ozi-preset', (new OziAssets())->scripts());
            $this->assertSame('default', OziAssets::theme());
        }
    }

    /** O tema do app não tem arquivo no pacote: o nome vai ao navegador, escapado, e o CSS é o app que linka. */
    public function test_a_theme_of_the_app_only_sends_the_name(): void
    {
        config(['ozi-ui.theme' => 'loja"><x']);
        $this->assertStringNotContainsString('data-ozi-theme-file', (new OziAssets())->styles());
        $this->assertStringContainsString(' data-ozi-preset="loja&quot;&gt;&lt;x"', (new OziAssets())->scripts());
    }

    public function test_the_config_can_be_published_alone(): void
    {
        $alone = ServiceProvider::pathsToPublish(OziCoreServiceProvider::class, 'ozi-ui-config');
        $this->assertSame([config_path('ozi-ui.php')], array_values($alone));
        $this->assertFileExists(array_key_first($alone));
        $all = ServiceProvider::pathsToPublish(OziCoreServiceProvider::class, 'ozi-ui');
        $this->assertContains(config_path('ozi-ui.php'), $all);
        $this->assertContains(public_path('plugins/ozi-ui'), $all);
    }

    /** Chave que ninguém lê promete o que não faz (a 2.x trazia 'plugins' e 'debug'). */
    public function test_every_config_key_is_read_by_the_code(): void
    {
        $code = '';
        foreach (new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator(__DIR__ . '/../src', \FilesystemIterator::SKIP_DOTS)) as $file) {
            $code .= file_get_contents($file->getPathname());
        }
        foreach (array_keys(require __DIR__ . '/../config/ozi-ui.php') as $key) {
            $this->assertMatchesRegularExpression("/config\\('ozi-ui\\.{$key}[.')]/", $code, $key);
        }
    }
}
