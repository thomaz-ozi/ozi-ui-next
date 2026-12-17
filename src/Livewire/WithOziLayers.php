<?php

namespace OziUI\Core\Livewire;

use OziUI\Core\OziLayer;

/**
 * Abrir e fechar camadas (ozi-modal, ozi-sidebar) de um componente Livewire, pelo hospedeiro
 * <livewire:ozi-layer-host /> (K1 camada 5, decidido com o autor, 17/12, ozi-modal.md §11).
 *
 *     use WithOziLayers;
 *
 *     $this->oziModal('cliente.editar', ['id' => 5], title: 'Editar cliente', size: 'lg');
 *     $this->oziSidebar('filtros', [], title: 'Filtros', position: 'start', keep: true, id: 'filtros');
 *     $this->oziClose();            // fecha a camada onde este componente está
 *     $this->oziClose('filtros');   // fecha a camada pelo id
 *
 * As opções têm o nome dos atributos sem o prefixo (`noBackdrop` = `-no-backdrop`). O pedido vai assinado
 * (OziLayer). O resultado volta pelos eventos do próprio Livewire (`$this->dispatch('cliente-salvo')`).
 */
trait WithOziLayers
{
    public function oziModal(string $component, array $params = [], mixed ...$options): void
    {
        $this->dispatch(OziLayer::EVENT, ...OziLayer::modal($component, $params, $options));
    }

    public function oziSidebar(string $component, array $params = [], mixed ...$options): void
    {
        $this->dispatch(OziLayer::EVENT, ...OziLayer::sidebar($component, $params, $options));
    }

    /**
     * O diálogo pronto `OZI.components.modal.alert()` (K2 camada 3, ozi-modal-dialogos.md §8 ponto 3). Opções com os
     * nomes da API: title, variant, icon, okText, cancelText, size. Não precisa do <livewire:ozi-layer-host />.
     *
     *     $this->oziAlert('Nível excluído.', variant: 'success');
     */
    public function oziAlert(string $message, mixed ...$options): void
    {
        $this->js(OziLayer::dialogJs(OziLayer::dialog('alert', $message, $options)));
    }

    /**
     * O diálogo pronto `OZI.components.modal.confirm()`: confirmado, o navegador chama `$then(...$params)` neste mesmo
     * componente; cancelado, `$else(...$elseParams)` (se houver). **Confirmação não é autorização:** o método do `then`
     * confere a permissão de novo (qualquer cliente pode chamá-lo direto).
     *
     *     $this->oziConfirm('Excluir o nível "Gerente"?', then: 'excluir', params: [5], variant: 'danger', okText: 'Excluir');
     */
    public function oziConfirm(string $message, string $then, array $params = [], ?string $else = null,
                               array $elseParams = [], mixed ...$options): void
    {
        foreach (array_filter([$then, $else]) as $method) {
            $ok = method_exists($this, $method) && (new \ReflectionMethod($this, $method))->isPublic();
            if (!$ok) {
                throw new \InvalidArgumentException('oziConfirm: "' . $method . '" is not a public method of ' . static::class);
            }
        }
        $this->js(OziLayer::dialogJs(OziLayer::dialog('confirm', $message, $options, $then, $params, $else, $elseParams)));
    }

    /** Fecha pelo caminho normal do motor (o -close cancelável, a animação, e só então o hospedeiro tira a entrada). */
    public function oziClose(?string $id = null): void
    {
        $this->js('window.OziLayerHost && window.OziLayerHost.close($wire.$el, ' . json_encode($id) . ')');
    }
}
