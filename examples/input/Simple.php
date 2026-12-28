<?php

namespace App\Livewire\Examples\Input;

use App\Models\Customer;
use Illuminate\Contracts\View\View;
use Illuminate\Validation\Rule;
use Livewire\Component;

class Simple extends Component
{
    public string $name = '';
    public string $email = '';
    public string $saved = '';

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate([
            'name'  => 'required|min:3',
            'email' => ['required', 'email', Rule::unique(Customer::class)],
        ]);

        Customer::create($data);
        $this->reset();
        $this->saved = 'Customer saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.input.simple');
    }
}
