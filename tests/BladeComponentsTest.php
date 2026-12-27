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

/** <x-ozi-*> (B13): camada 1 (field, input, select) e camada 2 (autocomplete, time, editor). */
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

    // ─── camada 2: autocomplete, time e editor ───

    public function test_one_record_is_the_current_option(): void
    {
        $ana = new ClienteStub(['id' => 57, 'nome' => 'Ana Souza', 'cpf' => '123']);
        foreach (['autocomplete', 'select'] as $tag) {
            $t = "<x-ozi-{$tag} name=\"cliente_id\" load-url=\"/b\" :options=\"\$c\" option-label=\"nome\" :value=\"\$v\" />";
            $x = $this->dom($t, ['c' => $ana, 'v' => 57]);
            $this->assertSame([['value' => 57, 'label' => 'Ana Souza', 'selected' => true]], json_decode($this->el($x, '//script')->textContent, true));
            $this->assertStringNotContainsString('123', $x->document->saveHTML());
            $this->assertFalse($this->el($x, '//div[@data-ozi-field]')->hasAttribute('data-ozi-missing'));
            // registro novo: sem opção e sem valor
            $this->assertSame(0, $this->dom($t, ['c' => null, 'v' => null])->query('//script')->length);
        }
        try {
            Blade::render('<x-ozi-select name="c" as="value=id" :options="$c" />', ['c' => $ana]);
            $this->fail('um Model com "as" tem que ser recusado');
        } catch (ViewException $e) {
            $this->assertStringContainsString('takes arrays only, got ' . ClienteStub::class, $e->getMessage());
        }
    }

    public function test_select_says_which_value_is_not_in_the_list(): void
    {
        $missing = fn (string $attrs, array $d = []) => $this->el($this->dom('<x-ozi-select name="uf" :options="[\'SP\', \'RJ\']" ' . $attrs . ' />', $d), '//div[@data-ozi-field]')->getAttribute('data-ozi-missing');
        $this->assertSame('PR', $missing('value="PR"'));
        $this->assertSame('PR, MG', $missing('multiple :value="[\'PR\', \'SP\', \'MG\']"'));
        $this->assertSame('', $missing('value="SP"') . $missing('') . $missing('value=""') . $missing('value="PR" wire:model="uf"'));
        $as = fn ($v) => $this->el($this->dom('<x-ozi-select name="x" :options="[[\'id\' => 1, \'n\' => \'a\']]" as="value=id, label=n" :value="$v" />', ['v' => $v]), '//div[@data-ozi-field]')->getAttribute('data-ozi-missing');
        $this->assertSame(['', '2'], [$as(1), $as(2)]);
    }

    public function test_autocomplete_frame_and_attributes(): void
    {
        $x = $this->dom('<x-ozi-autocomplete name="cargo" label="Cargo" hint="Como no contrato" :options="[\'a\' => \'Analista\']" free :load-cache="false" required class="w-50" wire:model.live="cargo" wire:key="k" disabled />');
        $i = $this->el($x, '//div[@data-ozi-field][@*[name()="wire:key"]="k"]/div[@*[name()="wire:ignore"]]/input');
        foreach (['id' => 'ozi-cargo', 'data-ozi-autocomplete' => 'cargo', 'data-ozi-autocomplete-free' => '', 'data-ozi-autocomplete-load-cache' => 'false',
            'data-ozi-required' => '', 'wire:model.live' => 'cargo', 'aria-describedby' => 'ozi-cargo-hint', 'class' => 'ozi-input w-50'] as $k => $v) {
            $this->assertSame([true, $v], [$i->hasAttribute($k), $i->getAttribute($k)], $k);
        }
        $this->assertSame([false, false, false, true], [$i->hasAttribute('name'), $i->hasAttribute('value'), $i->hasAttribute('wire:key'), $i->hasAttribute('disabled')]);
        $this->el($x, '//div[@data-ozi-field]/script[@data-ozi-autocomplete-options="cargo"]');
        $this->assertSame('ozi-cargo', $this->el($x, '//label')->getAttribute('for'));
        $this->assertSame('itens[]', $this->el($this->dom('<x-ozi-autocomplete name="itens[]" />'), '//input')->getAttribute('data-ozi-autocomplete-hidden-name'));
    }

    public function test_autocomplete_opens_with_the_text_of_the_option(): void
    {
        $valor = fn (string $attrs) => $this->el($this->dom('<x-ozi-autocomplete name="uf" ' . $attrs . ' />'), '//input')->getAttribute('value');
        $ops = ':options="[\'SP\' => \'São Paulo\', \'PR\' => \'Paraná\']"';
        $this->assertSame('São Paulo', $valor($ops . ' value="SP"'));
        $this->assertSame('XX', $valor($ops . ' value="XX"'));
        $this->assertSame('Livre', $valor('free value="Livre"'));
        $this->assertSame('b', $valor('as="value=id, label=nome" :options="[[\'id\' => 2, \'nome\' => \'b\']]" value="2"'));
        $this->antigo(['uf' => 'PR']);
        $this->assertSame('Paraná', $valor($ops . ' value="SP"'));
    }

    /** @dataProvider horas */
    #[\PHPUnit\Framework\Attributes\DataProvider('horas')]
    public function test_time_converts_dates_and_intervals(mixed $value, string $shown): void
    {
        $this->assertSame($shown, $this->el($this->dom('<x-ozi-time name="h" :value="$v" />', ['v' => $value]), '//input')->getAttribute('value'));
    }

    public static function horas(): array
    {
        $a = new \DateTimeImmutable('2026-12-01 08:00');
        return [
            'Carbon' => [\Illuminate\Support\Carbon::parse('2026-12-27 08:00:00'), '08:00'],
            'Carbon com segundos' => [\Illuminate\Support\Carbon::parse('2026-12-27 08:00:30'), '08:00:30'],
            'DateTime' => [$a, '08:00'],
            'CarbonInterval' => [\Carbon\CarbonInterval::minutes(90), '01:30'],
            'CarbonInterval de 30 h' => [\Carbon\CarbonInterval::hours(30), '30:00'],
            'negativo' => [\Carbon\CarbonInterval::minutes(15)->invert(), '-00:15'],
            'DateInterval' => [new \DateInterval('PT1H30M5S'), '01:30:05'],
            'diferença de 40 dias' => [$a->diff($a->modify('+40 days +1 hour')), '961:00'],
            'diferença negativa' => [$a->diff($a->modify('-90 minutes')), '-01:30'],
            'texto do banco' => ['08:00:00', '08:00:00'],
            'número' => [8, '8'],
            'null' => [null, ''],
        ];
    }

    public function test_time_frame_limits_and_total(): void
    {
        $x = $this->dom('<x-ozi-time wire:model="saida" label="Saída" hint="Pode virar o dia" start="entrada" overnight :min="$m" max="18:00" :exclude="[\'12:00-13:00\', \'15:00-15:30\']" list="button" required />',
            ['m' => \Illuminate\Support\Carbon::parse('2026-12-27 06:30')]);
        $i = $this->el($x, '//div[@data-ozi-field]/input');
        foreach (['type' => 'text', 'name' => 'saida', 'data-ozi-time' => 'saida', 'data-ozi-time-start' => 'entrada', 'data-ozi-time-overnight' => '', 'data-ozi-time-min' => '06:30',
            'data-ozi-time-max' => '18:00', 'data-ozi-time-exclude' => '12:00-13:00, 15:00-15:30', 'data-ozi-time-list' => 'button', 'data-ozi-required' => '',
            'aria-describedby' => 'ozi-saida-hint', 'wire:model' => 'saida'] as $k => $v) {
            $this->assertSame([true, $v], [$i->hasAttribute($k), $i->getAttribute($k)], $k);
        }
        $this->assertSame(0, $x->query('//*[@*[name()="wire:ignore"]]')->length);
        $this->expectException(ViewException::class);
        $this->expectExceptionMessage('data-ozi-time-total');
        Blade::render('<x-ozi-time name="saida" total="x" />');
    }

    public function test_editor_frame_value_and_options(): void
    {
        $html = '<p>Oi <b>Ana</b> &amp; Zé</p></textarea><script>x</script>';
        $x = $this->dom('<x-ozi-editor name="corpo" label="Corpo" :value="$v" :classes="[\'lead\' => \'Destaque\', \'mudo\']" class="mb-4" tools="[bold,italic], link" tools-md="bold" maxlength="500" required disabled />', ['v' => $html]);
        $t = $this->el($x, '//div[@data-ozi-field][contains(@class, "mb-4")]/textarea');
        $this->assertSame($html, $t->textContent);
        $this->assertSame(0, $x->query('//script')->length);
        foreach (['id' => 'ozi-corpo', 'name' => 'corpo', 'data-ozi-editor-html' => 'corpo', 'data-ozi-editor-class' => 'lead:Destaque, mudo', 'data-ozi-editor-tools' => '[bold,italic], link',
            'data-ozi-editor-tools-md' => 'bold', 'data-ozi-editor-maxlength' => '500', 'data-ozi-required' => '', 'class' => 'ozi-input'] as $k => $v) {
            $this->assertSame([true, $v], [$t->hasAttribute($k), $t->getAttribute($k)], $k);
        }
        $this->assertTrue($t->hasAttribute('disabled'));
        $md = $this->el($this->dom('<x-ozi-editor name="n" markdown wire:model="n" value="x" />'), '//textarea');
        $this->assertSame([true, false, ''], [$md->hasAttribute('data-ozi-editor-md'), $md->hasAttribute('data-ozi-editor-html'), $md->textContent]);
        $this->antigo(['corpo' => '<i>velho</i>']);
        $this->assertSame('<i>velho</i>', $this->el($this->dom('<x-ozi-editor name="corpo" value="novo" />'), '//textarea')->textContent);
    }

    public function test_layer_2_error_goes_to_the_frame(): void
    {
        $this->erros(['h' => ['Recusado']]);
        foreach (['autocomplete', 'time', 'editor'] as $tag) {
            $this->assertSame('Recusado', $this->el($this->dom("<x-ozi-{$tag} name=\"h\" />"), '//div[@data-ozi-field]')->getAttribute('data-ozi-error'));
        }
    }

    public function test_lint_markdown_needs_the_editor_md_plugin(): void
    {
        $file = resource_path('views/tags-md.blade.php');
        @mkdir(dirname($file), 0777, true);
        $lint = function (string $tag) use ($file) {
            file_put_contents($file, "@oziScripts(['editor'])\n" . $tag . "\n");
            \Illuminate\Support\Facades\Artisan::call('ozi:check', ['--lint' => true]);
            return str_contains(\Illuminate\Support\Facades\Artisan::output(), "'editor-md'");
        };
        try {
            $this->assertTrue($lint("<x-ozi-editor name=\"a\"\n    label=\"x > y\" markdown />"));
            $this->assertTrue($lint('<x-ozi-editor name="a" :markdown="$m" />'));
            $this->assertFalse($lint('<x-ozi-editor name="a" label="o markdown aqui" />'));
        } finally {
            unlink($file);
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
