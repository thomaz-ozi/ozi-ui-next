<?php

namespace OziUI\Core\Tests;

use InvalidArgumentException;
use Livewire\Component;
use Livewire\Livewire;
use Livewire\LivewireServiceProvider;
use OziUI\Core\Livewire\OziLayerHost;
use OziUI\Core\Livewire\WithOziLayers;
use OziUI\Core\OziCoreServiceProvider;
use OziUI\Core\OziLayer;

/** O componente aberto nas camadas dos testes. */
class LayerChildStub extends Component
{
    public int $n = 0;

    public function render(): string
    {
        return '<div class="filho">filho {{ $n }}</div>';
    }
}

/** Quem pede as camadas (o trait). */
class LayerOpenerStub extends Component
{
    use WithOziLayers;

    public function abrir(): void
    {
        $this->oziModal('test-child', ['n' => 5], title: 'Editar', size: 'lg');
    }

    public function filtros(): void
    {
        $this->oziSidebar('test-child', [], title: 'Filtros', noBackdrop: true, keep: true, id: 'filtros');
    }

    public function fechar(): void
    {
        $this->oziClose();
    }

    public function avisar(): void
    {
        $this->oziAlert('Nível excluído.', variant: 'success', title: 'Pronto');
    }

    public function perguntar(): void
    {
        $this->oziConfirm('Excluir o nível "Gerente"?', then: 'excluir', params: [5], else: 'desistiu',
            variant: 'danger', okText: 'Excluir');
    }

    public function perguntarSemElse(): void
    {
        $this->oziConfirm('Ok?', then: 'excluir');
    }

    public function perguntarRuim(string $caso): void
    {
        match ($caso) {
            'opcao'    => $this->oziConfirm('X?', then: 'excluir', titulo: 'errado'),
            'privado'  => $this->oziConfirm('X?', then: 'segredo'),
            'inexiste' => $this->oziConfirm('X?', then: 'naoExiste'),
            'else'     => $this->oziConfirm('X?', then: 'excluir', else: 'segredo'),
            'alerta'   => $this->oziAlert('X', okTexto: 'errado'),
        };
    }

    public function texto(): void
    {
        $this->oziAlert('</script><script>alert(1)</script> "aspas" \'simples\' & <b>');
    }

    // K3 camada 2: o aviso no canto
    public function salvou(): void
    {
        $this->oziNotify('Cliente salvo.', type: 'success', title: 'Pronto', duration: 0, position: 'bottom-start');
    }

    public function avisoTexto(): void
    {
        $this->oziNotify('</script><script>alert(1)</script> <b>');
    }

    public function avisoRuim(string $caso): void
    {
        match ($caso) {
            'opcao'    => $this->oziNotify('X', variant: 'success'),
            'tipo'     => $this->oziNotify('X', type: 'roxo'),
            'posicao'  => $this->oziNotify('X', position: 'meio'),
            'duracao'  => $this->oziNotify('X', duration: -1),
            'texto'    => $this->oziNotify('X', duration: '5000'),
            'flag'     => $this->oziNotify('X', html: 'sim'),
            'icone'    => $this->oziNotify('X', icon: 3),
        };
    }

    public function excluir(int $id = 0): void {}

    public function desistiu(): void {}

    private function segredo(): void {}

    public function render(): string
    {
        return '<div>abre</div>';
    }
}

/**
 * K1 camada 5 (ozi-modal.md §11): o pedido assinado (OziLayer), o hospedeiro <livewire:ozi-layer-host /> e o trait.
 */
class OziLayerHostTest extends TestCase
{
    /** A fixture que o aceite JS (aceite-layer-host.html) assume e compara com a casca do motor. */
    private const FIXTURE = __DIR__ . '/aceites/_fixture-ozi-layer-host.html';

    protected function getPackageProviders($app): array
    {
        return [LivewireServiceProvider::class, OziCoreServiceProvider::class];
    }

    protected function defineEnvironment($app): void
    {
        $app['config']->set('app.key', 'base64:' . base64_encode(str_repeat('k', 32)));
        $app['config']->set('app.debug', true);
    }

    protected function setUp(): void
    {
        parent::setUp();
        Livewire::component('test-child', LayerChildStub::class);
        Livewire::component('test-opener', LayerOpenerStub::class);
    }

    // ── o pedido assinado ─────────────────────────────────────────────────────────

    public function test_request_is_signed_and_verifies(): void
    {
        $r = OziLayer::modal('test-child', ['id' => 5], ['title' => 'T']);
        $this->assertSame('modal', $r['type']);
        $this->assertTrue(OziLayer::verify($r, $r['signature']));
    }

    public function test_tampered_request_fails(): void
    {
        $r = OziLayer::modal('test-child', ['id' => 5]);
        $this->assertFalse(OziLayer::verify(['params' => ['id' => 6]] + $r, $r['signature']), 'outro parâmetro');
        $this->assertFalse(OziLayer::verify(['name' => 'admin'] + $r, $r['signature']), 'outro componente');
        $this->assertFalse(OziLayer::verify(['options' => ['keep' => true]] + $r, $r['signature']), 'outra opção');
        $this->assertFalse(OziLayer::verify(['type' => 'sidebar'] + $r, $r['signature']), 'outro tipo');
        $this->assertFalse(OziLayer::verify($r, ''), 'sem assinatura');
        $this->assertFalse(OziLayer::verify($r, null), 'assinatura nula');
    }

    public function test_signature_depends_on_the_app_key(): void
    {
        $r = OziLayer::modal('test-child');
        config()->set('app.key', 'base64:' . base64_encode(str_repeat('z', 32)));
        $this->assertFalse(OziLayer::verify($r, $r['signature']));
    }

    public function test_signature_survives_the_trip_through_json(): void
    {
        $r = OziLayer::modal('test-child', ['b' => 1.0, 'a' => [10 => 'x', 2 => 'y'], 'lista' => [3, 1]], ['title' => 'T', 'keep' => true]);
        $volta = json_decode(json_encode($r), true);   // o navegador reordena chaves numéricas e perde o .0
        $volta['params']['a'] = [2 => 'y', 10 => 'x'];
        $this->assertTrue(OziLayer::verify($volta, $volta['signature']));
    }

    public function test_unknown_option_and_bad_type_throw(): void
    {
        try {
            OziLayer::modal('test-child', [], ['position' => 'start']);
            $this->fail('position não é opção do modal');
        } catch (InvalidArgumentException $e) {
            $this->assertStringContainsString('position', $e->getMessage());
        }
        $this->expectException(InvalidArgumentException::class);
        OziLayer::request('toast', 'test-child');
    }

    // ── o hospedeiro ──────────────────────────────────────────────────────────────

    public function test_host_is_registered_with_livewire(): void
    {
        $this->assertNotNull(app('livewire.finder')->resolveClassComponentClassName('ozi-layer-host'));
    }

    public function test_host_opens_a_signed_request_and_renders_the_shell(): void
    {
        $t = Livewire::test(OziLayerHost::class)
            ->dispatch(OziLayer::EVENT, ...OziLayer::modal('test-child', ['n' => 5], ['title' => 'Editar', 'size' => 'lg', 'id' => 'ed']));
        $t->assertSet('layers.0.component', 'test-child')->assertSet('layers.0.id', 'ed');
        $html = $t->html();
        $this->assertMatchesRegularExpression('#<dialog id="ed"[^>]*wire:ignore\.self[^>]*class="ozi-modal"#', $html);
        $this->assertStringContainsString('<div class="ozi-modal-panel" tabindex="-1">', $html);
        $this->assertStringContainsString('<h2 class="ozi-modal-title" id="ed-title" >Editar</h2>', $html);
        $this->assertStringContainsString('data-ozi-modal-close aria-label="Close"', $html);
        $this->assertStringContainsString('filho 5', $html);
        $this->assertStringContainsString('&quot;size&quot;:&quot;lg&quot;', $html);
    }

    public function test_host_refuses_a_forged_request(): void
    {
        Livewire::test(OziLayerHost::class)
            ->dispatch(OziLayer::EVENT, type: 'modal', name: 'test-child', params: ['n' => 1], options: [], signature: 'forjada')
            ->assertSet('layers', [])
            ->assertDispatched('ozi-layer-refused', name: 'test-child');

        $r = OziLayer::modal('test-child', ['n' => 1]);
        $r['params'] = ['n' => 999];   // assinado para 1, pedido com 999
        Livewire::test(OziLayerHost::class)->dispatch(OziLayer::EVENT, ...$r)->assertSet('layers', []);
    }

    public function test_refusal_is_silent_in_production(): void
    {
        config()->set('app.debug', false);
        Livewire::test(OziLayerHost::class)
            ->dispatch(OziLayer::EVENT, type: 'modal', name: 'test-child', signature: 'x')
            ->assertNotDispatched('ozi-layer-refused');
    }

    public function test_layers_stack_and_leave_when_closed(): void
    {
        $t = Livewire::test(OziLayerHost::class)
            ->dispatch(OziLayer::EVENT, ...OziLayer::modal('test-child', ['n' => 1], ['id' => 'um']))
            ->dispatch(OziLayer::EVENT, ...OziLayer::modal('test-child', ['n' => 2], ['id' => 'dois']));
        $this->assertSame(['um', 'dois'], array_column($t->get('layers'), 'id'));
        $t->call('closed', 'dois');
        $this->assertSame(['um'], array_column($t->get('layers'), 'id'));
        $t->call('closed', 'um')->assertSet('layers', []);
    }

    public function test_same_id_does_not_open_twice(): void
    {
        $r = OziLayer::modal('test-child', [], ['id' => 'x']);
        $t = Livewire::test(OziLayerHost::class)->dispatch(OziLayer::EVENT, ...$r)->dispatch(OziLayer::EVENT, ...$r);
        $this->assertCount(1, $t->get('layers'));
    }

    public function test_without_id_each_request_gets_its_own(): void
    {
        $t = Livewire::test(OziLayerHost::class)
            ->dispatch(OziLayer::EVENT, ...OziLayer::modal('test-child'))
            ->dispatch(OziLayer::EVENT, ...OziLayer::modal('test-child'));
        $ids = array_column($t->get('layers'), 'id');
        $this->assertCount(2, array_unique($ids));
        $this->assertMatchesRegularExpression('/^ozi-lw-[a-z0-9]{10}$/', $ids[0]);
    }

    public function test_keep_hides_and_the_same_id_shows_it_again(): void
    {
        $r = OziLayer::sidebar('test-child', ['n' => 3], ['id' => 'filtros', 'keep' => true, 'noBackdrop' => true]);
        $t = Livewire::test(OziLayerHost::class)->dispatch(OziLayer::EVENT, ...$r);
        $t->call('closed', 'filtros')->assertSet('layers.0.hidden', true);
        $this->assertStringContainsString('id="filtros"', $t->html(), 'a guardada continua no DOM');
        $t->dispatch(OziLayer::EVENT, ...$r)
            ->assertSet('layers.0.hidden', false)
            ->assertDispatched('ozi-layer-show', type: 'sidebar', id: 'filtros');
        $this->assertCount(1, $t->get('layers'));
    }

    public function test_sidebar_without_backdrop_is_a_popover_div(): void
    {
        $html = Livewire::test(OziLayerHost::class)
            ->dispatch(OziLayer::EVENT, ...OziLayer::sidebar('test-child', [], ['id' => 's', 'noBackdrop' => true, 'position' => 'start']))
            ->html();
        $this->assertMatchesRegularExpression('#<div id="s"[^>]*class="ozi-sidebar"[^>]*popover="manual" role="dialog"#', $html);
        $this->assertStringContainsString('&quot;no-backdrop&quot;:true', $html, 'a opção no nome do atributo');
        $this->assertStringContainsString('data-ozi-sidebar-close', $html);
    }

    public function test_close_label_follows_the_app_locale(): void
    {
        app()->setLocale('pt_BR');
        $this->assertSame('Fechar', OziLayerHost::closeLabel());
        app()->setLocale('es');
        $this->assertSame('Cerrar', OziLayerHost::closeLabel());
    }

    // ── o trait ───────────────────────────────────────────────────────────────────

    public function test_trait_dispatches_a_signed_request(): void
    {
        $t = Livewire::test(LayerOpenerStub::class)->call('abrir');
        $ev = collect($t->effects['dispatches'] ?? [])->firstWhere('name', OziLayer::EVENT);
        $this->assertNotNull($ev, 'o evento ozi-layer-open saiu');
        $p = $ev['params'];
        $this->assertSame(['modal', 'test-child', ['n' => 5], ['title' => 'Editar', 'size' => 'lg']], [$p['type'], $p['name'], $p['params'], $p['options']]);
        $this->assertTrue(OziLayer::verify($p, $p['signature']));
    }

    public function test_trait_sidebar_options_and_close(): void
    {
        $t = Livewire::test(LayerOpenerStub::class)->call('filtros');
        $p = collect($t->effects['dispatches'] ?? [])->firstWhere('name', OziLayer::EVENT)['params'];
        $this->assertSame(['title' => 'Filtros', 'noBackdrop' => true, 'keep' => true, 'id' => 'filtros'], $p['options']);

        $t = Livewire::test(LayerOpenerStub::class)->call('fechar');
        $js = implode("\n", array_column($t->effects['xjs'] ?? [], 'expression'));
        $this->assertStringContainsString('OziLayerHost.close($wire.$el, null)', $js);
    }

    // ── os diálogos prontos (K2 camada 3, ozi-modal-dialogos.md §8 ponto 3) ───────

    private function dialogRequest(\Livewire\Features\SupportTesting\Testable $t): array
    {
        $js = implode("\n", array_column($t->effects['xjs'] ?? [], 'expression'));
        $this->assertStringContainsString('window.OziLayerHost.dialog(w, r)', $js, 'chama o OziLayerHost.dialog');
        $this->assertSame(1, preg_match('/\}\)\((\{.*\}), \$wire\)$/s', $js, $m), 'o pedido em JSON no fim: ' . $js);

        return json_decode($m[1], true, 512, JSON_THROW_ON_ERROR);
    }

    public function test_trait_alert_sends_the_dialog_request(): void
    {
        $r = $this->dialogRequest(Livewire::test(LayerOpenerStub::class)->call('avisar'));
        $this->assertSame(['kind' => 'alert', 'message' => 'Nível excluído.', 'options' => ['variant' => 'success', 'title' => 'Pronto'],
            'then' => null, 'params' => [], 'else' => null, 'elseParams' => []], $r);
    }

    public function test_trait_confirm_carries_then_params_and_else(): void
    {
        $r = $this->dialogRequest(Livewire::test(LayerOpenerStub::class)->call('perguntar'));
        $this->assertSame(['kind' => 'confirm', 'message' => 'Excluir o nível "Gerente"?',
            'options' => ['variant' => 'danger', 'okText' => 'Excluir'], 'then' => 'excluir', 'params' => [5],
            'else' => 'desistiu', 'elseParams' => []], $r);

        $r = $this->dialogRequest(Livewire::test(LayerOpenerStub::class)->call('perguntarSemElse'));
        $this->assertNull($r['else']);
        $this->assertSame([], $r['options'], 'sem opções: objeto vazio');
    }

    public function test_dialog_without_host_falls_back_to_native(): void
    {
        $js = implode("\n", array_column(Livewire::test(LayerOpenerStub::class)->call('perguntar')->effects['xjs'] ?? [], 'expression'));
        $this->assertStringContainsString('window.confirm(r.message) === true', $js);
        $this->assertStringContainsString('window.alert(r.message)', $js);
        $this->assertStringContainsString('console.warn(', $js, 'sem o layer-host avisa');
    }

    public function test_dialog_message_cannot_break_out_of_the_script(): void
    {
        $t = Livewire::test(LayerOpenerStub::class)->call('texto');
        $js = implode("\n", array_column($t->effects['xjs'] ?? [], 'expression'));
        $this->assertStringNotContainsString('</script>', $js);
        $this->assertStringNotContainsString('<b>', $js);
        $this->assertSame('</script><script>alert(1)</script> "aspas" \'simples\' & <b>', $this->dialogRequest($t)['message']);
    }

    /** @return array<string, array{string}> */
    public static function badDialogs(): array
    {
        return ['opção desconhecida' => ['opcao'], 'then privado' => ['privado'], 'then que não existe' => ['inexiste'],
            'else privado' => ['else'], 'opção do alert' => ['alerta']];
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('badDialogs')]
    public function test_bad_dialog_fails_loudly(string $caso): void
    {
        $this->expectException(InvalidArgumentException::class);
        Livewire::test(LayerOpenerStub::class)->call('perguntarRuim', $caso);
    }

    public function test_dialog_helper_rejects_bad_kind_and_method_name(): void
    {
        foreach ([fn () => OziLayer::dialog('prompt', 'x'), fn () => OziLayer::dialog('confirm', 'x'),
                  fn () => OziLayer::dialog('confirm', 'x', [], 'a.b'), fn () => OziLayer::dialog('confirm', 'x', [], 'ok', [], '$x')] as $i => $f) {
            try {
                $f();
                $this->fail("caso {$i} deveria lançar");
            } catch (InvalidArgumentException) {
                $this->addToAssertionCount(1);
            }
        }
    }

    public function test_layer_host_brings_the_confirm_behavior(): void
    {
        $html = (new \OziUI\Core\OziAssets())->scripts(['livewire']);
        $this->assertStringContainsString('behaviors/ozi-confirm/js/ozi-confirm.js', $html, 'o grupo livewire traz o ozi-confirm pelas deps do layer-host');
    }

    public function test_layer_host_brings_alert_and_notify(): void
    {
        // K3 camada 2: o oziAlert() vai pelo ozi-alert (dono do alert, #68) e o oziNotify() pelo ozi-notify
        $html = (new \OziUI\Core\OziAssets())->scripts(['layer-host']);
        foreach (['behaviors/ozi-alert/js/ozi-alert.js', 'modules/ozi-notify/js/ozi-notify.js', 'components/ozi-modal/js/ozi-modal.js',
                  'behaviors/ozi-confirm/js/ozi-confirm.js'] as $path) {
            $this->assertStringContainsString($path, $html, "o layer-host traz {$path} pelas deps");
        }
    }

    // ── o aviso no canto (K3 camada 2, ozi-notify.md §8 ponto 4) ──────────────────

    private function notifyRequest(\Livewire\Features\SupportTesting\Testable $t): array
    {
        $js = implode("\n", array_column($t->effects['xjs'] ?? [], 'expression'));
        $this->assertStringContainsString('window.OziLayerHost.notify(r)', $js, 'chama o OziLayerHost.notify');
        $this->assertSame(1, preg_match('/\}\)\((\{.*\})\)$/s', $js, $m), 'o pedido em JSON no fim: ' . $js);

        return json_decode($m[1], true, 512, JSON_THROW_ON_ERROR);
    }

    public function test_trait_notify_sends_the_request(): void
    {
        $r = $this->notifyRequest(Livewire::test(LayerOpenerStub::class)->call('salvou'));
        $this->assertSame(['message' => 'Cliente salvo.',
            'options' => ['type' => 'success', 'title' => 'Pronto', 'duration' => 0, 'position' => 'bottom-start']], $r);
    }

    public function test_notify_without_host_uses_the_module_then_the_console(): void
    {
        $js = implode("\n", array_column(Livewire::test(LayerOpenerStub::class)->call('salvou')->effects['xjs'] ?? [], 'expression'));
        $this->assertStringContainsString('n(r.message, r.options)', $js, 'sem o layer-host, o OZI.modules.notify direto');
        $this->assertStringContainsString('console.warn(', $js, 'sem o notify, avisa');
        $this->assertStringNotContainsString('$wire', $js, 'nada volta ao componente');
    }

    public function test_notify_message_cannot_break_out_of_the_script(): void
    {
        $t = Livewire::test(LayerOpenerStub::class)->call('avisoTexto');
        $js = implode("\n", array_column($t->effects['xjs'] ?? [], 'expression'));
        $this->assertStringNotContainsString('</script>', $js);
        $this->assertStringNotContainsString('<b>', $js);
        $r = $this->notifyRequest($t);
        $this->assertSame('</script><script>alert(1)</script> <b>', $r['message']);
        $this->assertSame([], $r['options'], 'sem opções: objeto vazio (e sem html)');
    }

    /** @return array<string, array{string}> */
    public static function badNotifies(): array
    {
        return ['opção desconhecida' => ['opcao'], 'tipo' => ['tipo'], 'posição' => ['posicao'], 'duração negativa' => ['duracao'],
            'duração em texto' => ['texto'], 'html não booleano' => ['flag'], 'ícone número' => ['icone']];
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('badNotifies')]
    public function test_bad_notify_fails_loudly(string $caso): void
    {
        $this->expectException(InvalidArgumentException::class);
        Livewire::test(LayerOpenerStub::class)->call('avisoRuim', $caso);
    }

    public function test_notify_helper_accepts_danger_and_icon_false(): void
    {
        $r = OziLayer::notify('x', ['type' => 'danger', 'icon' => false, 'closable' => false, 'html' => true]);
        $this->assertSame(['type' => 'danger', 'icon' => false, 'closable' => false, 'html' => true], (array) $r['options']);
    }

    // ── a fixture do aceite JS ────────────────────────────────────────────────────

    /**
     * O HTML do hospedeiro (um modal com título e ícone, um sidebar sem fundo) sem os atributos do Livewire, para o
     * aceite JS assumir e comparar com a casca que o motor monta. Com OZI_FIXTURE_WRITE=1 regrava a fixture.
     */
    public function test_fixture_matches_the_host_render(): void
    {
        $html = Livewire::test(OziLayerHost::class)
            ->dispatch(OziLayer::EVENT, ...OziLayer::sidebar('test-child', ['n' => 8], ['id' => 'fx-side', 'title' => 'Filtros', 'noBackdrop' => true, 'keep' => true]))
            ->dispatch(OziLayer::EVENT, ...OziLayer::modal('test-child', ['n' => 7], ['id' => 'fx-modal', 'title' => 'Do servidor', 'icon' => 'mdi mdi-account', 'size' => 'lg']))
            ->html();
        $html = preg_replace('/\s+wire:(snapshot|effects|id|name)="[^"]*"/', '', $html);
        $html = trim(preg_replace("/\n\s*\n/", "\n", $html)) . "\n";

        if (getenv('OZI_FIXTURE_WRITE')) {
            @mkdir(dirname(self::FIXTURE), 0777, true);
            file_put_contents(self::FIXTURE, $html);
        }
        $this->assertFileExists(self::FIXTURE, 'rode com OZI_FIXTURE_WRITE=1 para gerar');
        $this->assertSame(file_get_contents(self::FIXTURE), $html, 'a casca do hospedeiro mudou: regrave a fixture e rode o aceite-layer-host');
    }
}
