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

    /** Fecha pelo caminho normal do motor (o -close cancelável, a animação, e só então o hospedeiro tira a entrada). */
    public function oziClose(?string $id = null): void
    {
        $this->js('window.OziLayerHost && window.OziLayerHost.close($wire.$el, ' . json_encode($id) . ')');
    }
}
