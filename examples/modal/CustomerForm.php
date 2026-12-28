<?php

namespace App\Livewire\Examples\Modal;

use App\Models\Customer;
use Illuminate\Contracts\View\View;
use Livewire\Component;
use OziUI\Core\Livewire\WithOziLayers;

class CustomerForm extends Component
{
    use WithOziLayers;

    public ?Customer $customer = null;
    public string $name = '';
    public ?string $state = null;

    public function mount(?int $id = null): void
    {
        if ($id === null) return;

        // Check here if this user may edit this customer: $this->authorize('update', $this->customer).
        $this->customer = Customer::findOrFail($id);
        $this->fill($this->customer->only('name', 'state'));
    }

    public function save(): void
    {
        $data = $this->validate(['name' => 'required|min:3', 'state' => 'required|in:CA,NY,TX']);

        $this->customer ? $this->customer->update($data) : Customer::create($data);

        $this->dispatch('customer-saved', name: $this->name);
        $this->oziClose();
    }

    public function render(): View
    {
        return view('livewire.examples.modal.customer-form');
    }
}
