<?php

namespace OziUI\Core\Tests;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;
use Illuminate\View\ViewException;

enum PrioridadeStub: string
{
    case Alta = 'a';
    case Baixa = 'b';

    public function label(): string
    {
        return 'Prioridade ' . $this->name;
    }
}

enum CorStub
{
    case Azul;
}

class ClienteStub extends Model
{
    protected $guarded = [];
    public $exists = true;
}

/** <x-ozi-field>, <x-ozi-input> e <x-ozi-select> (B13, camada 1). */
class BladeComponentsTest extends TestCase
{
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

    private function lista(string $blade, array $data): array
    {
        return json_decode($this->el($this->dom($blade, $data), '//script')->textContent, true, 512, JSON_THROW_ON_ERROR);
    }

    private function erros(array $messages): void
    {
        view()->share('errors', (new ViewErrorBag())->put('default', new MessageBag($messages)));
    }

    private function antigo(array $input): void
    {
        $session = $this->app['session.store'];
        $session->put('_old_input', $input);
        $this->app['request']->setLaravelSession($session);
    }

    // ─── :options ───

    public function test_options_accepts_every_shape_and_keeps_the_order(): void
    {
        $tag = '<x-ozi-select name="uf" :options="$o" />';
        $this->assertSame([['value' => 'M', 'label' => 'M'], ['value' => 'P', 'label' => 'P']], $this->lista($tag, ['o' => ['M', 'P']]));
        $this->assertSame([['value' => 7, 'label' => 'Sete'], ['value' => 3, 'label' => 'Três']], $this->lista($tag, ['o' => collect([7 => 'Sete', 3 => 'Três'])]));
        $this->assertSame([['value' => 'a', 'label' => 'Prioridade Alta'], ['value' => 'b', 'label' => 'Prioridade Baixa']], $this->lista($tag, ['o' => PrioridadeStub::cases()]));
        $this->assertSame([['value' => 'Azul', 'label' => 'Azul']], $this->lista($tag, ['o' => CorStub::cases()]));
        $this->assertSame([['value' => 1, 'label' => 'Um', 'preco' => 9]], $this->lista($tag, ['o' => [['value' => 1, 'label' => 'Um', 'preco' => 9]]]));
        $this->assertSame([], $this->lista($tag, ['o' => []]));
    }

    public function test_models_only_send_the_named_fields(): void
    {
        $o = collect([new ClienteStub(['id' => 5, 'nome' => 'Ana', 'cpf' => '111', 'email' => 'ana@x'])]);
        $tag = '<x-ozi-select name="c" :options="$o" option-label="nome" option-sub-label="email" />';
        $this->assertSame([['value' => 5, 'label' => 'Ana', 'subLabel' => 'ana@x']], $this->lista($tag, ['o' => $o]));
        $this->assertStringNotContainsString('111', Blade::render($tag, ['o' => $o]));
        $this->assertSame([['value' => '111', 'label' => 'Ana']],
            $this->lista('<x-ozi-select name="c" :options="$o" option-label="nome" option-value="cpf" />', ['o' => $o]));
    }

    /** @dataProvider listasErradas */
    #[\PHPUnit\Framework\Attributes\DataProvider('listasErradas')]
    public function test_wrong_options_say_what_to_do(string $attrs, mixed $o, string $message): void
    {
        $this->expectException(ViewException::class);
        $this->expectExceptionMessage($message);
        Blade::render('<x-ozi-select name="c" :options="$o" ' . $attrs . ' />', ['o' => $o]);
    }

    public static function listasErradas(): array
    {
        return [
            'model sem option-label' => ['', [new ClienteStub(['id' => 1])], 'option-label="name"'],
            'array sem value/label'  => ['', [['id' => 1, 'nome' => 'x']], 'needs "value" and "label"'],
            'campo de valor errado'  => ['option-label="nome" option-value="xx"', [new ClienteStub(['id' => 1, 'nome' => 'x'])], 'field "xx"'],
            'texto'                  => ['', 'abc', 'must be an array or a Collection'],
            'as com model'           => ['as="value=id, label=nome"', [new ClienteStub(['id' => 1])], 'takes arrays only'],
        ];
    }

    public function test_options_cannot_close_the_script(): void
    {
        $html = Blade::render('<x-ozi-select name="c" :options="$o" />', ['o' => ['</script><img src=x>']]);
        $this->assertSame(1, substr_count($html, '</script>'));
        $this->assertStringNotContainsString('<img', $html);
    }

    // ─── <x-ozi-select> ───

    public function test_select_frame_label_hint_and_wire_ignore(): void
    {
        $x = $this->dom('<x-ozi-select name="uf" label="Estado" hint="Do cliente" :options="[1]" wire:model.live="uf" wire:key="k1" />');
        $frame = $this->el($x, '//div[@data-ozi-field]');
        $this->assertSame('k1', $frame->getAttribute('wire:key'));
        $this->assertFalse($frame->hasAttribute('data-ozi-error'));
        $root = $this->el($x, '//div[@data-ozi-field]/div[@*[name()="wire:ignore"]]/div[@data-ozi-select]');
        $this->assertSame(['uf', 'ozi-uf', 'uf', 'ozi-uf-hint', false], [$root->getAttribute('data-ozi-select'), $root->getAttribute('id'),
            $root->getAttribute('wire:model.live'), $root->getAttribute('aria-describedby'), $root->hasAttribute('wire:key')]);
        // a lista e a dica ficam na moldura, fora do wire:ignore: é onde o morph as atualiza
        $this->el($x, '//div[@data-ozi-field]/script[@data-ozi-select-options="uf"]');
        $this->assertSame('Do cliente', $this->el($x, '//div[@data-ozi-field]/*[@id="ozi-uf-hint"]')->textContent);
        $this->assertSame('ozi-uf', $this->el($x, '//label')->getAttribute('for'));
    }

    public function test_select_props_become_attributes(): void
    {
        $r = $this->el($this->dom('<x-ozi-select name="c" multiple :load-cache="false" :load-min="2" :submit-extra="[\'image\', \'subLabel\']"
            required required-message="Escolha &quot;um&quot; & pronto" :search-placeholder="$p" disabled />', ['p' => 'a & "b"']), '//div[@data-ozi-select]');
        foreach (['data-ozi-select-multiple' => '', 'data-ozi-select-load-cache' => 'false', 'data-ozi-select-load-min' => '2',
            'data-ozi-select-submit-extra' => 'image, subLabel', 'data-ozi-required' => '', 'data-ozi-select-disabled' => '',
            'data-ozi-select-search-placeholder' => 'a & "b"'] as $name => $value) {
            $this->assertTrue($r->hasAttribute($name), $name);
            $this->assertSame($value, $r->getAttribute($name), $name);
        }
        $this->assertFalse($r->hasAttribute('data-ozi-select-creatable'));
        $this->assertFalse($r->hasAttribute('multiple'));
        $r = $this->el($this->dom('<x-ozi-select name="c" :required="false" />'), '//div[@data-ozi-select]');
        $this->assertFalse($r->hasAttribute('data-ozi-required'));
    }

    public function test_select_without_options_has_no_script_and_footer_slot(): void
    {
        $x = $this->dom('<x-ozi-select name="c" load-url="/b"><x-slot:footer><button>Novo</button></x-slot:footer></x-ozi-select>');
        $this->assertSame(0, $x->query('//script')->length);
        $this->assertStringContainsString('Novo', $this->el($x, '//template[@data-ozi-select-footer="c"]')->textContent);
    }

    public function test_select_initial_value(): void
    {
        $marcados = fn (string $attrs, array $d = []) => array_column(array_filter(
            $this->lista('<x-ozi-select name="uf" :options="[\'SP\', \'RJ\', \'PR\']" ' . $attrs . ' />', $d), fn ($o) => $o['selected'] ?? false), 'value');
        $this->assertSame([], $marcados(''));
        $this->assertSame(['RJ'], $marcados('value="RJ"'));
        $this->assertSame(['SP', 'PR'], $marcados('multiple :value="[\'SP\', \'PR\']"'));
        $this->assertSame([], $marcados('value="RJ" wire:model="uf"'));   // com Livewire, quem manda é a propriedade
        $this->antigo(['uf' => 'PR']);
        $this->assertSame(['PR'], $marcados('value="RJ"'));
        $o = $this->lista('<x-ozi-select name="x" :options="$o" as="value=id, label=nome" value="2" />', ['o' => [['id' => 1, 'nome' => 'a'], ['id' => 2, 'nome' => 'b']]]);
        $this->assertSame([false, true], array_column($o, 'selected'));
    }

    // ─── erro, nome e id ───

    public function test_server_error_goes_to_the_frame_escaped(): void
    {
        $this->erros(['uf' => ['Use "SP" & <b>só</b>'], 'form.cidade' => ['Cidade?'], 'itens.0.uf' => ['Linha 1'], 'tags.1' => ['Tag 2']]);
        $erro = fn (string $tag) => $this->el($this->dom($tag), '//div[@data-ozi-field]')->getAttribute('data-ozi-error');
        $this->assertSame('Use "SP" & <b>só</b>', $erro('<x-ozi-select name="uf" />'));
        $this->assertSame('Cidade?', $erro('<x-ozi-input wire:model.blur="form.cidade" />'));
        $this->assertSame('Linha 1', $erro('<x-ozi-input name="itens[0][uf]" />'));
        $this->assertSame('Tag 2', $erro('<x-ozi-select name="tags[]" multiple />'));
        $this->assertSame('Use "SP" & <b>só</b>', $erro('<x-ozi-field name="uf"><textarea name="uf"></textarea></x-ozi-field>'));
        $this->assertSame('', $erro('<x-ozi-input name="outro" />'));
    }

    public function test_name_is_required(): void
    {
        $this->expectExceptionMessage('<x-ozi-input>: needs "name"');
        Blade::render('<x-ozi-input label="x" />');
    }

    // ─── <x-ozi-input> ───

    public function test_input_passes_everything_else_through(): void
    {
        $x = $this->dom('<x-ozi-input name="email" type="email" label="E-mail" hint="Login" required minlength="5" wire:model.blur="email" class="grande" aria-describedby="x" placeholder="a &amp; b" required-message="Diga" />');
        $i = $this->el($x, '//input');
        $this->assertSame(['email', 'ozi-email', 'email', '5', 'email', 'ozi-email-hint x', 'a & b', 'Diga'], array_map([$i, 'getAttribute'],
            ['type', 'id', 'name', 'minlength', 'wire:model.blur', 'aria-describedby', 'placeholder', 'data-ozi-required-message']));
        $this->assertTrue($i->hasAttribute('required'));
        $this->assertSame('ozi-input grande', $i->getAttribute('class'));
        $this->assertSame('tags[]', $this->el($this->dom('<x-ozi-input name="tags[]" />'), '//input')->getAttribute('name'));
    }

    public function test_input_value_and_old(): void
    {
        $v = function (string $attrs) {
            $i = $this->el($this->dom('<x-ozi-input name="n" ' . $attrs . ' />'), '//input');
            return $i->hasAttribute('value') ? $i->getAttribute('value') : null;
        };
        $this->assertSame('0', $v(':value="0"'));
        $this->antigo(['n' => 'velho']);
        $this->assertSame('velho', $v('value="novo"'));
        $this->assertNull($v('type="password" value="segredo"'));
        $this->assertNull($v('type="Password"'));
        $this->assertNull($v('value="novo" wire:model="n"'));
        $this->assertSame('sim', $v('type="checkbox" value="sim"'));   // o valor da opção, não o estado
    }

    public function test_classes_come_from_the_theme_and_the_config(): void
    {
        config(['ozi-ui.blade' => ['theme' => 'bootstrap5', 'classes' => ['hint' => 'minha-dica']]]);
        $x = $this->dom('<x-ozi-input name="n" label="N" hint="h" />');
        $this->assertSame(['mb-3', 'form-label', 'form-control', 'minha-dica'], array_map(fn ($q) => $this->el($x, $q)->getAttribute('class'),
            ['//div', '//label', '//input', '//small']));
    }

    // ─── <x-ozi-field> ───

    public function test_field_links_the_apps_own_control(): void
    {
        $x = $this->dom('<x-ozi-field name="foto" label="Foto" hint="JPG"><input type="hidden" name="t"><input data-x="a>b" type="file" name="foto"></x-ozi-field>');
        $i = $this->el($x, '//input[@type="file"]');
        $this->assertSame(['ozi-foto', 'ozi-foto-hint', 'a>b'], array_map([$i, 'getAttribute'], ['id', 'aria-describedby', 'data-x']));
        $this->assertSame('ozi-foto', $this->el($x, '//label')->getAttribute('for'));
        $x = $this->dom('<x-ozi-field name="obs" label="Obs"><textarea id="meu" name="obs"></textarea></x-ozi-field>');
        $this->assertSame('meu', $this->el($x, '//label')->getAttribute('for'));
    }

    public function test_field_with_radios_is_a_group(): void
    {
        $x = $this->dom('<x-ozi-field name="sexo" label="Sexo" class="x"><label><input type="radio" name="sexo" value="f">F</label><label><input type="radio" name="sexo" value="m">M</label></x-ozi-field>');
        $f = $this->el($x, '//div[@data-ozi-field]');
        $this->assertSame(['group', 'ozi-sexo-label', 'ozi-field x'], array_map([$f, 'getAttribute'], ['role', 'aria-labelledby', 'class']));
        $this->assertSame(0, $x->query('//label[@for]')->length);
        $this->assertSame(0, $x->query('//input[@id]')->length);
    }

    // ─── registro e ozi:check ───

    public function test_the_apps_own_component_wins(): void
    {
        $dir = resource_path('views/components');
        @mkdir($dir, 0777, true);
        file_put_contents($dir . '/ozi-input.blade.php', 'DO APP');
        try {
            $this->assertStringContainsString('DO APP', Blade::render('<x-ozi-input name="sobreposto" />'));
        } finally {
            unlink($dir . '/ozi-input.blade.php');
            @rmdir($dir);
        }
    }

    public function test_lint_counts_the_tags_as_plugin_use(): void
    {
        $file = resource_path('views/tags-ozi.blade.php');
        @mkdir(dirname($file), 0777, true);
        file_put_contents($file, "@oziScripts(['toggle'])\n<x-ozi-select name=\"a\" />\n<x-ozi-input name=\"b\" />\n");
        try {
            \Illuminate\Support\Facades\Artisan::call('ozi:check', ['--lint' => true]);
            $out = \Illuminate\Support\Facades\Artisan::output();
            $this->assertStringContainsString("'select'", $out);
            $this->assertStringContainsString("'validate'", $out);
        } finally {
            unlink($file);
        }
    }
}
