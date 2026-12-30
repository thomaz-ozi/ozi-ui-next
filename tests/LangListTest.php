<?php

namespace OziUI\Core\Tests;

use OziUI\Core\OziAssets;
use PHPUnit\Framework\TestCase as BaseTestCase;

/** 3.x (#43 item 6, B45): a lista de idiomas do JS é a do PHP, e todo plugin com dicionário publica todos eles. */
class LangListTest extends BaseTestCase
{
    private const ROOT = __DIR__ . '/../public/plugins/ozi-ui/';

    public function test_js_and_php_publish_the_same_languages(): void
    {
        $conf = (string) file_get_contents(self::ROOT . 'core/ozi-conf.js');
        $this->assertSame(1, preg_match('/var LANGS = \[([^\]]+)\]/', $conf, $m), 'core/ozi-conf.js sem a lista LANGS');
        preg_match_all("/'([^']+)'/", $m[1], $langs);

        foreach ($langs[1] as $lang) {
            $this->assertSame($lang, OziAssets::normalizeLocale($lang), "o PHP não publica $lang");
        }

        preg_match_all("#lang:\s*'([^']+\{lang\}\.js)'#", $conf, $files);
        $this->assertNotEmpty($files[1]);
        foreach ($files[1] as $file) {
            $found = array_map(fn ($f) => basename($f, '.js'), glob(self::ROOT . str_replace('{lang}', '*', $file)) ?: []);
            $found = array_values(array_filter($found, fn ($n) => preg_match('/^[a-z]{2}(-[A-Z]{2})?$/', $n)));
            sort($found);
            $want = $langs[1];
            sort($want);
            $this->assertSame($want, $found, $file);
        }
    }
}
