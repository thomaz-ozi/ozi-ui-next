<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Blade;

class BladeDirectivesTest extends TestCase
{
    public function test_ozi_scripts_with_keys(): void
    {
        $html = Blade::render("@oziScripts(['editor'])");

        $this->assertStringContainsString('components/ozi-editor/js/ozi-editor.js', $html);
        $this->assertStringContainsString('modules/ozi-editor-sanitize/js/ozi-editor-sanitize.js', $html);
        $this->assertStringNotContainsString('components/ozi-select/js/ozi-select.js', $html);
    }

    public function test_directives_without_arguments_emit_everything(): void
    {
        $scripts = Blade::render('@oziScripts');
        $styles  = Blade::render('@oziStyles');

        $this->assertStringContainsString('behaviors/ozi-toggle/js/ozi-toggle.js', $scripts);
        $this->assertStringContainsString('behaviors/ozi-toggle/css/ozi-toggle.css', $styles);
        // 3.x (#63): o audio saiu para o satélite ozi-device/audio; sem ele instalado, "tudo" não o traz
        $this->assertStringNotContainsString('ozi-audio', $scripts . $styles);
    }

    public function test_ozi_styles_with_keys(): void
    {
        $html = Blade::render("@oziStyles(['select'])");

        // 2.11.1: o reset sai sempre, antes do CSS pedido. 3.x (#42 B18): com as dependências do
        // select (validate e load), como o @oziScripts: reset + validate + load + select. 3.x (K3 camada 2): o load traz
        // o actions, que traz o notify (a ação notify): + notify; e o escuro do visual padrão (themes/default/dark.css)
        $this->assertSame(6, substr_count($html, '<link'));
        $this->assertStringContainsString('modules/ozi-notify/css/ozi-notify.css', $html);
        $this->assertStringContainsString('components/ozi-select/css/ozi-select.css', $html);
        $this->assertStringContainsString('modules/ozi-validate/css/ozi-validate.css', $html);
        $this->assertLessThan(strpos($html, 'ozi-select.css'), strpos($html, 'shared/css/ozi-reset.css'));
    }
}
