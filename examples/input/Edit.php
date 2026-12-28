<?php

namespace App\Livewire\Examples\Input;

use App\Models\Customer;
use Illuminate\Contracts\View\View;
use Illuminate\Validation\Rule;
use Livewire\Component;

class Edit extends Component
{
    public Customer $customer;
    public string $name = '';
    public string $email = '';
    public string $saved = '';

    public function mount(Customer $customer): void
    {
        $this->customer = $customer;
        $this->fill($customer->only('name', 'email'));
    }

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate([
            'name'  => 'required|min:3',
            'email' => ['required', 'email', Rule::unique(Customer::class)->ignore($this->customer)],
        ]);

        $this->customer->update($data);
        $this->saved = 'Customer saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.input.edit');
    }
}
