<?php

namespace App\Livewire\Examples\Modal;

use App\Models\Customer;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Collection;
use Livewire\Attributes\Computed;
use Livewire\Attributes\On;
use Livewire\Component;
use OziUI\Core\Livewire\WithOziLayers;

class TableRow extends Component
{
    use WithOziLayers;

    #[Computed]
    public function customers(): Collection
    {
        return Customer::orderBy('id')->take(5)->get();
    }

    public function edit(int $id): void
    {
        $this->oziModal('examples.modal.customer-form', ['id' => $id], title: 'Edit customer');
    }

    // Listening is enough: the component renders again, with the new data.
    #[On('customer-saved')]
    public function refresh(): void
    {
    }

    public function render(): View
    {
        return view('livewire.examples.modal.table-row');
    }
}
