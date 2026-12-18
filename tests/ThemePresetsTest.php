<?php

namespace OziUI\Core\Tests;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase as BaseTestCase;

/**
 * K2 camada 4 (autor, 18/12): os presets de tema do core (core/ozi-conf.js) têm as chaves dos botões com os mesmos
 * textos de themes/<tema>/classmap.js. Com só oziConf({ theme }) os botões do diálogo pronto são os do tema; no
 * tailwind, o @source do classmap.js (B38) cobre o build porque as classes são as mesmas. Guarda de deriva.
 */
class ThemePresetsTest extends BaseTestCase
{
    private const ROOT = __DIR__ . '/../public/plugins/ozi-ui/';

    private const KEYS = ['buttonPrimary', 'buttonSecondary', 'buttonDanger'];

    /** @return array<string, string> chave => classes, dentro do texto dado */
    private static function keysIn(string $text): array
    {
        $out = [];
        foreach (self::KEYS as $k) {
            if (preg_match('/\b' . $k . "\s*:\s*'([^']*)'/", $text, $m)) {
                $out[$k] = $m[1];
            }
        }

        return $out;
    }

    private static function presetBlock(string $theme): string
    {
        $conf = (string) file_get_contents(self::ROOT . 'core/ozi-conf.js');
        $start = strpos($conf, 'var _presets = {');
        self::assertNotFalse($start, 'core/ozi-conf.js sem o bloco _presets');
        $from = strpos($conf, "'" . $theme . "': {", $start);
        self::assertNotFalse($from, "preset '$theme' não achado");

        return substr($conf, $from, strpos($conf, '}', $from) - $from);
    }

    /** @return array<string, array{string}> */
    public static function themes(): array
    {
        return ['default' => ['default'], 'bootstrap5' => ['bootstrap5'], 'tailwind' => ['tailwind']];
    }

    #[DataProvider('themes')]
    public function test_preset_has_the_button_keys_of_the_theme_classmap(string $theme): void
    {
        $preset = self::keysIn(self::presetBlock($theme));
        $classmap = self::keysIn((string) file_get_contents(self::ROOT . "themes/$theme/classmap.js"));

        $this->assertSame(self::KEYS, array_keys($classmap), "themes/$theme/classmap.js sem as chaves dos botões");
        $this->assertSame($classmap, $preset, "o preset '$theme' do core difere de themes/$theme/classmap.js");
    }
}
