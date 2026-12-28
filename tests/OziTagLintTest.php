<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use OziUI\Core\Commands\OziTagLint;

/** OZI-W006 (3.x): opção que a tag <x-ozi-…> não tem, no `ozi:check --lint`. */
class OziTagLintTest extends TestCase
{
    private string $views;
    private string $own;

    protected function setUp(): void
    {
        parent::setUp();
        $this->views = resource_path('views/ozi-tag-fixture');
        $this->own   = resource_path('views/components/ozi-select.blade.php');
        $this->tearDownFiles();
    }

    protected function tearDown(): void
    {
        $this->tearDownFiles();
        parent::tearDown();
    }

    private function tearDownFiles(): void
    {
        File::deleteDirectory($this->views);
        File::delete($this->own);
    }

    /** @return array<string,list<string>> "linha tag nome" => sugestões */
    private function check(string $src): array
    {
        $out = [];
        foreach ((new OziTagLint())->check($src) as $f) $out["{$f['line']} {$f['tag']} {$f['name']}"] = $f['suggest'];

        return $out;
    }

    public function test_it_suggests_the_right_name(): void
    {
        $this->assertSame(['1 select placeholder' => ['value-placeholder', 'search-placeholder']], $this->check('<x-ozi-select placeholder="x" />'));
        $this->assertSame(['1 select multple' => ['multiple']], $this->check('<x-ozi-select multple />'));
        $this->assertContains('option-label', $this->check('<x-ozi-select option-text="name" />')['1 select option-text']);
        $this->assertSame(['1 check option_label' => ['option-label']], $this->check('<x-ozi-check option_label="name" />'));
        $this->assertSame(['1 select clearable' => []], $this->check('<x-ozi-select clearable />'));
        $this->assertSame(['1 select multple' => ['multiple']], $this->check('<x-ozi-select :$multple />'));
        $this->assertSame(['1 alerts mesage' => ['message']], $this->check('<x-ozi-alerts mesage="x" />'));
    }

    public function test_it_accepts_what_works(): void
    {
        $this->assertSame([], $this->check(<<<'BLADE'
            <x-ozi-select name="a" :options="['x' => '1 > 0', 'y' => $b->c]" option-label="n" valuePlaceholder="v" :$value
                          wire:model.live="a" x-on:change="b" @change="c" ::class="d" class:option="e" data-x="1" aria-label="f"
                          id="g" class="h" style="i" title="j" tabindex="0" onclick="k" :disabled="!$z" required
                          {{ $attributes->merge(['foo' => 'bar>']) }} @class(['l' => (1 > 0)]) @style(['m' => true])/>
            <x-ozi-input name="a" type="text" maxlength="3" placeholder="x" readonly autocomplete="off" autofocus />
            <x-ozi-time name="a" placeholder="x" readonly /> <x-ozi-auth-pass login autocomplete="off" />
            <x-ozi-alerts dismissible /> <x-ozi-modal id="m" title="t" size="lg"><p foo="1" size="2">x</p></x-ozi-modal>
            <x-outra-tag foo="1" /> <x-ozi-do-app foo="1" />
            BLADE));
    }

    public function test_html_that_does_nothing_there_is_reported(): void
    {
        $this->assertSame(['1 select readonly', '1 check placeholder', '1 badge href', '1 auth-pass value', '1 field required'], array_keys($this->check(
            '<x-ozi-select readonly /><x-ozi-check placeholder="x" /><x-ozi-badge href="#" /><x-ozi-auth-pass value="x" /><x-ozi-field required />')));
    }

    public function test_the_line_is_the_one_of_the_option(): void
    {
        $src = "{{-- <x-ozi-select foo />\n --}}\n@verbatim <x-ozi-select foo />\n@endverbatim\n<x-ozi-select name=\"a\"\n   :options=\"\$a->b\"\n   foo=\"1\" />\n<x-ozi-card\n  bar>x</x-ozi-card>";
        $this->assertSame(['7 select foo', '9 card bar'], array_keys($this->check($src)));
        $this->assertSame(['7 select foo', '9 card bar'], array_keys($this->check(str_replace("\n", "\r\n", $src))));
    }

    public function test_the_component_of_the_app_wins(): void
    {
        File::ensureDirectoryExists(dirname($this->own));
        file_put_contents($this->own, "@props(['name', 'color' => [1, 2], 'big' => true])\n<div></div>");
        $this->assertSame(['1 select options'], array_keys($this->check('<x-ozi-select name="a" color="b" big options="c" />')));

        file_put_contents($this->own, '<div {{ $attributes }}></div>');
        $this->assertSame([], $this->check('<x-ozi-select foo />'), 'sem @props, não há como saber');
    }

    public function test_the_command_reports_it_and_fails(): void
    {
        File::ensureDirectoryExists($this->views);
        file_put_contents($this->views . '/a.blade.php', "@oziScripts\n<x-ozi-select name=\"a\" placeholder=\"b\" clearable />\n");
        $this->assertSame(1, Artisan::call('ozi:check', ['--lint' => true, '--lang' => 'en']));
        $out = Artisan::output();
        $this->assertStringContainsString("OZI-W006 resources/views/ozi-tag-fixture/a.blade.php:2 x-ozi-select has no option 'placeholder' — did you mean 'value-placeholder' or 'search-placeholder'?", $out);
        $this->assertStringContainsString("has no option 'clearable' (options: the @props of the component", $out);
        $this->assertStringContainsString('--lint: 2 finding(s)', $out);
    }
}
