<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Blade;
use Illuminate\View\ComponentAttributeBag;
use Illuminate\View\ViewException;
use OziUI\Core\OziAssets;
use OziUI\Core\OziField;

enum SituacaoStub: string
{
    case Paga = 'p';

    public function label(): string
    {
        return 'Paga & entregue';
    }
}

/** B13, camada 4: a classe do app (css_layer, class:parte, twMerge), <x-ozi-badge> e <x-ozi-card>. */
class BladeStylingTest extends TestCase
{
    protected function tearDown(): void
    {
        ComponentAttributeBag::flushMacros();
        parent::tearDown();
    }

    private function dom(string $blade, array $data = []): \DOMXPath
    {
        $doc = new \DOMDocument();
        @$doc->loadHTML('<?xml encoding="utf-8"?><body>' . Blade::render($blade, $data) . '</body>');
        return new \DOMXPath($doc);
    }

    private function el(\DOMXPath $x, string $query): \DOMElement
    {
        $n = $x->query($query);
        $this->assertSame(1, $n->length, $query);
        return $n->item(0);
    }

    private function falha(string $blade, string $parte, array $data = []): void
    {
        try {
            Blade::render($blade, $data);
        } catch (ViewException $e) {
            $this->assertStringContainsString($parte, $e->getMessage());
            return;
        }
        $this->fail("não falhou: {$blade}");
    }

    // ─── css_layer ───

    private function styles(array $config, array $only = ['select']): string
    {
        config($config);
        return (new OziAssets())->styles($only);
    }

    public function test_the_tailwind_theme_puts_every_stylesheet_in_the_layer(): void
    {
        $html = $this->styles(['ozi-ui.theme' => 'tailwind']);
        // fora da camada, só as variáveis do tema: as do app têm de continuar vencendo
        $this->assertSame(2, substr_count($html, '<link'));
        $this->assertSame(2, preg_match_all('#<link [^>]*themes/tailwind/(tokens|dark)\.css#', $html));
        $this->assertMatchesRegularExpression('#<style data-ozi-css="([^"]+/ozi-select\.css\?v=[^"]*)">@layer properties, theme, base, components, utilities;'
            . '@import url\("\1"\) layer\(utilities\.ozi\);</style>#', $html);
        $this->assertSame(substr_count($html, '<style'), substr_count($html, 'layer(utilities.ozi)'));
    }

    public function test_the_url_cannot_close_the_import(): void
    {
        config(['ozi-ui.theme' => 'tailwind']);
        $html = (new OziAssets())->setBase('https://cdn.test/a"b<c')->styles(['select']);
        $this->assertSame(substr_count($html, '<style'), preg_match_all('#@import url\("[^"<]*a%22b%3Cc[^"<]*"\) layer#', $html), $html);
    }

    public function test_the_other_themes_keep_the_link_and_the_config_decides(): void
    {
        foreach (['default', 'bootstrap5'] as $theme) {
            $this->assertStringNotContainsString('@import', $this->styles(['ozi-ui.theme' => $theme]));
        }
        $this->assertStringNotContainsString('@import', $this->styles(['ozi-ui.theme' => 'tailwind', 'ozi-ui.css_layer' => false]));
        $this->assertStringContainsString('@import', $this->styles(['ozi-ui.theme' => 'default', 'ozi-ui.css_layer' => true]));
    }

    public function test_the_browser_only_hears_about_the_layer_when_the_config_decides(): void
    {
        $this->assertStringNotContainsString('data-ozi-css-layer', (new OziAssets())->scripts(['select']));
        config(['ozi-ui.css_layer' => false]);
        $this->assertStringContainsString('data-ozi-css-layer="0"', (new OziAssets())->scripts(['select']));
        config(['ozi-ui.css_layer' => true]);
        $this->assertStringContainsString('data-ozi-css-layer="1"', (new OziAssets())->scripts(['select']));
    }

    // ─── class:parte ───

    public function test_parts_the_plugin_builds_go_to_attributes_and_the_others_to_the_element(): void
    {
        $x = $this->dom('<x-ozi-select name="uf" label="UF" hint="Dica" class="w-40" class:field="mb-8" class:label="font-bold" class:hint="italic"
            class:option="py-3" :class:dropdown="[\'shadow-xl\' => true, \'hidden\' => false]" />');
        $root = $this->el($x, '//*[@data-ozi-select]');
        $this->assertSame(['w-40', 'py-3', 'shadow-xl'], array_map($root->getAttribute(...), ['class', 'data-ozi-select-class-option', 'data-ozi-select-class-dropdown']));
        $this->assertSame('ozi-field mb-8', $this->el($x, '//*[@data-ozi-field]')->getAttribute('class'));
        $this->assertSame('ozi-label font-bold', $this->el($x, '//label')->getAttribute('class'));
        $this->assertSame('ozi-hint italic', $this->el($x, '//small')->getAttribute('class'));
        $this->assertStringNotContainsString('class:', Blade::render('<x-ozi-select name="uf" class:option="py-3" />'));
    }

    public function test_every_part_of_every_component_is_accepted_and_nothing_leaks(): void
    {
        $parts = (new \ReflectionClassConstant(OziField::class, 'PARTS'))->getValue();
        $extra = ['field' => 'name="a"', 'modal' => 'id="m" title="T"', 'sidebar' => 'id="m"', 'alert' => 'message="M" title="T" icon="i" dismissible',
            'check' => 'name="a" label="L" hint="H" :options="[1]"', 'badge' => 'value="1" icon="i"', 'card' => 'title="T" icon="i"'];
        foreach ($parts as $tag => $def) {
            foreach ([...($def['own'] ?? []), ...($def['js'] ?? [])] as $part) {
                $slots = $tag === 'card' ? '<x-slot:actions>A</x-slot><x-slot:footer>F</x-slot> C' : ($tag === 'field' ? '<input>' : '');
                $attrs = $extra[$tag] ?? 'name="a" label="L" hint="H"';
                if ($tag === 'field') $attrs .= ' label="L" hint="H"';
                $html = Blade::render("<x-ozi-{$tag} {$attrs} class:{$part}=\"zz-{$part}\">{$slots}</x-ozi-{$tag}>");
                $this->assertStringContainsString("zz-{$part}", $html, "{$tag} {$part}");
                $this->assertStringNotContainsString("class:{$part}", $html);
            }
        }
    }

    /** As partes do Blade são as do manifesto (o que o navegador lê). */
    public function test_js_parts_match_the_manifests(): void
    {
        $dir = __DIR__ . '/../public/plugins/ozi-ui/';
        foreach ((new \ReflectionClassConstant(OziField::class, 'PARTS'))->getValue() as $tag => $def) {
            if (empty($def['js'])) continue;
            $ns   = $def['ns'] ?? $tag;
            $file = $dir . ($ns === 'alert' ? 'behaviors' : 'components') . "/ozi-{$ns}/ozi-{$ns}.manifest.json";
            $attr = array_values(array_filter(json_decode(file_get_contents($file), true)['attributes'], fn ($a) => $a['name'] === "data-ozi-{$ns}-class-{part}"));
            $this->assertCount(1, $attr, $ns);
            // o painel é o class da tag; a confirmação não tem gerar nem medidor
            $missing = array_values(array_diff($attr[0]['variants'], $def['js']));
            $this->assertSame(match ($tag) { 'modal', 'sidebar' => ['panel'], 'auth-confirm' => ['generate', 'meter'], default => [] }, $missing, $tag);
            $this->assertSame([], array_diff($def['js'], $attr[0]['variants']), $tag);
        }
    }

    public function test_an_unknown_part_is_an_error_with_the_list(): void
    {
        $this->falha('<x-ozi-select name="uf" class:opcao="x" />', 'unknown part "class:opcao"; use class:field, class:label, class:hint, class:control');
        $this->falha('<x-ozi-card class:foot="x" />', 'class:footer');
    }

    public function test_modal_class_is_the_panel_and_the_template_has_none(): void
    {
        foreach (['modal', 'sidebar'] as $t) {
            $tpl = $this->el($this->dom("<x-ozi-{$t} id=\"m\" class=\"bg-slate-50\" class:title=\"text-lg\">x</x-ozi-{$t}>"), '//template');
            $this->assertFalse($tpl->hasAttribute('class'));
            $this->assertSame(['bg-slate-50', 'text-lg'], [$tpl->getAttribute("data-ozi-{$t}-class-panel"), $tpl->getAttribute("data-ozi-{$t}-class-title")]);
        }
    }

    public function test_an_ampersand_in_a_class_is_escaped_once(): void
    {
        foreach (['class:option="[&_svg]:size-4"', ':class:option="$c"'] as $a) {
            $root = $this->el($this->dom("<x-ozi-select name=\"uf\" {$a} />", ['c' => '[&_svg]:size-4']), '//*[@data-ozi-select]');
            $this->assertSame('[&_svg]:size-4', $root->getAttribute('data-ozi-select-class-option'), $a);
            $a = str_replace('option', 'label', $a);
            $this->assertSame('ozi-label [&_svg]:size-4', $this->el($this->dom("<x-ozi-select name=\"uf\" label=\"L\" {$a} />", ['c' => '[&_svg]:size-4']), '//label')->getAttribute('class'), $a);
        }
    }

    public function test_check_parts(): void
    {
        $x = $this->dom('<x-ozi-check name="t" label="Tags" :options="[\'a\', \'b\']" class="grid" class:item="p-2" class:input="size-5" class:item-label="ml-2" class:label="font-bold" />');
        $this->assertSame(2, $x->query('//div[@class="ozi-check p-2"]')->length);
        $this->assertSame(2, $x->query('//input[@type="checkbox"][@class="size-5"]')->length);
        $this->assertSame(2, $x->query('//label[@class="ml-2"]')->length);
        $this->assertSame('ozi-label font-bold', $this->el($x, '//*[@id="ozi-t-label"]')->getAttribute('class'));
        $this->assertSame('grid', $this->el($x, '//*[@role="group"]')->getAttribute('class'));
    }

    // ─── twMerge ───

    /** Dublê do gehrisandro/tailwind-merge-laravel: a mesma macro; tira do padrão o que o app repete com outro valor. */
    private function twMerge(): void
    {
        ComponentAttributeBag::macro('twMerge', function (...$args) {
            $own  = explode(' ', (string) $this->get('class', ''));
            $keep = array_filter(explode(' ', implode(' ', $args)), fn ($c) => !array_filter($own, fn ($o) => strtok($o, '-') === strtok($c, '-')));
            return new ComponentAttributeBag(['class' => implode(' ', [...$keep, ...$own])] + $this->getAttributes());
        });
    }

    public function test_tailwind_merge_is_used_when_installed(): void
    {
        config(['ozi-ui.theme' => 'tailwind', 'ozi-ui.blade.classes' => ['input' => 'px-3 border', 'field' => 'mb-3', 'label' => 'text-sm']]);
        $tag = '<x-ozi-input name="a" label="L" class="px-6" class:field="mb-8" class:label="text-lg" />';
        $x = $this->dom($tag);
        $this->assertSame('px-3 border px-6', $this->el($x, '//input')->getAttribute('class'), 'sem o pacote, as duas ficam');
        $this->twMerge();
        $x = $this->dom($tag);
        $this->assertSame('border px-6', $this->el($x, '//input')->getAttribute('class'));
        $this->assertSame('mb-8', $this->el($x, '//*[@data-ozi-field]')->getAttribute('class'));
        $this->assertSame('text-lg', $this->el($x, '//label')->getAttribute('class'));
        $this->assertSame('mb-8', $this->el($this->dom('<x-ozi-field name="a" class="mb-8"><input></x-ozi-field>'), '//*[@data-ozi-field]')->getAttribute('class'));
        config(['ozi-ui.theme' => 'bootstrap5']);
        $this->assertSame('px-3 border px-6', $this->el($this->dom($tag), '//input')->getAttribute('class'), 'no Bootstrap não');
    }

    // ─── <x-ozi-badge> ───

    public function test_badge(): void
    {
        $this->assertSame('<span data-ozi-badge="secondary">Novo</span>', trim(Blade::render('<x-ozi-badge>Novo</x-ozi-badge>')));
        $this->assertSame('<span data-ozi-badge="danger">3</span>', trim(Blade::render('<x-ozi-badge type="error" :value="3" />')));
        $this->assertSame('<span data-ozi-badge="secondary">0</span>', trim(Blade::render('<x-ozi-badge :value="0" />')), 'zero aparece');
        foreach (['<x-ozi-badge />', '<x-ozi-badge value="" />', '<x-ozi-badge :value="null" icon="i" />', '<x-ozi-badge> <!-- nada --> </x-ozi-badge>'] as $vazio) {
            $this->assertSame('', trim(Blade::render($vazio)), $vazio);
        }
        $this->assertStringContainsString('>Paga &amp; entregue<', Blade::render('<x-ozi-badge :value="$s" />', ['s' => SituacaoStub::Paga]));
        $this->assertStringContainsString('&lt;b&gt;', Blade::render('<x-ozi-badge :value="$s" />', ['s' => '<b>x</b>']));
        $x = $this->dom('<x-ozi-badge type="success" class="ml-2" icon="bi bi-check" class:icon="size-3" wire:key="k">Ok</x-ozi-badge>');
        $this->assertSame(['ml-2', 'k'], array_map($this->el($x, '//span')->getAttribute(...), ['class', 'wire:key']));
        $this->assertSame(['ozi-badge-icon bi bi-check size-3', 'true'], array_map($this->el($x, '//span/i')->getAttribute(...), ['class', 'aria-hidden']));
        $this->falha('<x-ozi-badge type="verde">x</x-ozi-badge>', '<x-ozi-badge>: unknown type "verde"');
    }

    // ─── <x-ozi-card> ───

    public function test_card_renders_only_the_parts_in_use(): void
    {
        $x = $this->dom('<x-ozi-card class="w-full" />');
        $this->assertSame(0, $x->query('//*[@data-ozi-card]/*')->length);
        $this->assertSame('w-full', $this->el($x, '//*[@data-ozi-card]')->getAttribute('class'));

        $x = $this->dom('<x-ozi-card title="Pedido <7>" icon="bi bi-box" heading="2" class:body="p-0"><x-slot:actions><a href="#">Editar</a></x-slot> Corpo <x-slot:footer><button>Ok</button></x-slot></x-ozi-card>');
        $this->assertSame('Pedido <7>', $this->el($x, '//*[@class="ozi-card-header"]/h2[@class="ozi-card-title"]')->textContent);
        $this->assertSame(1, $x->query('//*[@class="ozi-card-actions"]/a')->length);
        $this->assertSame('Corpo', trim($this->el($x, '//*[@class="ozi-card-body p-0"]')->textContent));
        $this->assertSame(1, $x->query('//*[@class="ozi-card-footer"]/button')->length);

        $x = $this->dom('<x-ozi-card><x-slot:title>Pedido <em>7</em></x-slot></x-ozi-card>');
        $this->assertSame(1, $x->query('//h3/em')->length);
        $this->assertSame(0, $x->query('//*[@class="ozi-card-body"]')->length);
        $this->falha('<x-ozi-card title="x" heading="7" />', 'heading="7"');
        $this->falha('<x-ozi-card title="x" heading="3 onclick=x" />', 'use 1 to 6');
    }

    public function test_badge_and_card_are_css_only(): void
    {
        $assets = new OziAssets();
        $html   = $assets->styles(['badge', 'card']);
        $this->assertStringContainsString('ozi-badge.css', $html);
        $this->assertStringContainsString('ozi-card.css', $html);
        $this->assertStringNotContainsString('OZI-W002', $html . $assets->scripts(['badge', 'card']));
        $this->assertStringNotContainsString('ozi-badge', $assets->scripts());
    }
}
