<?php

namespace OziUI\Core\Tests;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase as BaseTestCase;

/**
 * B23 (#43 item 3): token declarado no tema e que ninguém lê engana quem faz tema (troca o valor e nada muda), e token é
 * contrato: depois da 3.0 só sai na 4.0. Os 17 que saíram não voltam, e um token novo nasce com quem o leia.
 */
class ThemeTokensTest extends BaseTestCase
{
    private const ROOT = __DIR__ . '/../public/plugins/ozi-ui';

    private const REMOVED = [
        '--ozi-color-black', '--ozi-color-info-light', '--ozi-color-secondary-hover', '--ozi-font-size-lg',
        '--ozi-font-weight-bold', '--ozi-font-weight-normal', '--ozi-radius-xl', '--ozi-shadow-sm',
        '--ozi-spacing-5', '--ozi-spacing-6', '--ozi-spacing-8', '--ozi-z-modal',
        '--ozi-editor-bp-sm', '--ozi-editor-bp-md', '--ozi-editor-bp-lg', '--ozi-editor-bp-xl', '--ozi-editor-bp-xxl',
    ];

    /** Sem leitor no pacote, de propósito ou por decidir. */
    private const UNREAD_OK = [
        '--ozi-font-family',             // para o CSS do app (as demos usam); os componentes herdam a fonte da página
        '--ozi-auth-rule-valid-color',   // os três do auth: em observação para o autor (#51)
        '--ozi-auth-rule-invalid-color',
        '--ozi-auth-rule-pending-color',
    ];

    /** @return array<string, string> caminho => texto sem comentários, de todo CSS e JS do pacote */
    private static function sources(): array
    {
        static $out = null;
        if ($out !== null) return $out;
        $out = [];
        $files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator(self::ROOT, \FilesystemIterator::SKIP_DOTS));
        foreach ($files as $file) {
            if (!in_array($file->getExtension(), ['css', 'js'], true)) continue;
            $text = (string) file_get_contents($file->getPathname());
            // só no CSS: no JS, "/*" pode estar dentro de texto ou regex
            if ($file->getExtension() === 'css') $text = (string) preg_replace('#/\*.*?\*/#s', '', $text);
            $out[str_replace('\\', '/', $file->getPathname())] = $text;
        }

        return $out;
    }

    /** @return array<string, true> tokens lidos por var() no CSS/JS ou por getPropertyValue() no JS */
    private static function read(): array
    {
        $read = [];
        foreach (self::sources() as $text) {
            preg_match_all('/(?:var\(\s*|getPropertyValue\(\s*[\'"])(--ozi-[a-z0-9-]+)/', $text, $m);
            $read += array_fill_keys($m[1], true);
        }

        return $read;
    }

    public function test_removed_tokens_are_neither_defined_nor_read(): void
    {
        $found = [];
        foreach (self::sources() as $path => $text) {
            foreach (self::REMOVED as $token) {
                if (preg_match('/' . $token . '\s*:|var\(\s*' . $token . '\s*[,)]/', $text)) $found[] = basename($path) . ' ' . $token;
            }
        }

        $this->assertSame([], $found);
    }

    /** @return array<string, array{string}> */
    public static function themes(): array
    {
        return ['default' => ['default'], 'bootstrap5' => ['bootstrap5'], 'tailwind' => ['tailwind']];
    }

    #[DataProvider('themes')]
    public function test_every_theme_token_is_read_by_someone(string $theme): void
    {
        $css = (string) preg_replace('#/\*.*?\*/#s', '', (string) file_get_contents(self::ROOT . "/themes/$theme/tokens.css"));
        preg_match_all('/(--ozi-[a-z0-9-]+)\s*:/', $css, $m);
        $this->assertNotEmpty($m[1]);

        $dead = array_diff(array_unique($m[1]), array_keys(self::read()), self::UNREAD_OK);

        $this->assertSame([], array_values($dead), "themes/$theme/tokens.css declara token que nenhum CSS ou JS do pacote lê");
    }
}
