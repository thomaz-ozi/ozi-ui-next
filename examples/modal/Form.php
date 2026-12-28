<?php

namespace App\Livewire\Examples\Modal;

use Illuminate\Contracts\View\View;
use Livewire\Attributes\On;
use Livewire\Component;
use OziUI\Core\Livewire\WithOziLayers;

class Form extends Component
{
    use WithOziLayers;

    public string $saved = '';

    public function create(): void
    {
        $this->reset('saved');
        $this->oziModal('examples.modal.customer-form', title: 'New customer');
    }

    #[On('customer-saved')]
    public function customerSaved(string $name): void
    {
        $this->saved = "{$name} saved.";
    }

    public function render(): View
    {
        return view('livewire.examples.modal.form');
    }
}
