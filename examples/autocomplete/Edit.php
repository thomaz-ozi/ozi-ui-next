<?php

namespace App\Livewire\Examples\Autocomplete;

use App\Models\Customer;
use App\Models\Order;
use Illuminate\Contracts\View\View;
use Illuminate\Validation\Rule;
use Livewire\Attributes\Computed;
use Livewire\Component;

class Edit extends Component
{
    public Order $order;
    public ?int $customer_id = null;
    public string $saved = '';

    public function mount(Order $order): void
    {
        $this->order = $order;
        $this->customer_id = $order->customer_id;
    }

    #[Computed]
    public function customer(): ?Customer
    {
        return Customer::find($this->customer_id);
    }

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate(['customer_id' => ['required', Rule::exists(Customer::class, 'id')]]);

        $this->order->update($data);
        $this->saved = 'Order saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.autocomplete.edit');
    }
}
