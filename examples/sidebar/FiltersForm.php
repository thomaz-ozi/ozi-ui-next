<?php

namespace App\Livewire\Examples\Sidebar;

use Illuminate\Contracts\View\View;
use Livewire\Component;
use OziUI\Core\Livewire\WithOziLayers;

class FiltersForm extends Component
{
    use WithOziLayers;

    public ?string $state = null;

    public function apply(): void
    {
        $this->dispatch('filters-applied', state: $this->state);
        $this->oziClose();
    }

    public function render(): View
    {
        return view('livewire.examples.sidebar.filters-form');
    }
}
