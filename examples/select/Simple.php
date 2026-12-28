<?php

namespace App\Livewire\Examples\Select;

use App\Models\Customer;
use Illuminate\Contracts\View\View;
use Illuminate\Validation\Rule;
use Livewire\Attributes\Computed;
use Livewire\Component;

class Simple extends Component
{
    public ?string $state = null;
    public string $saved = '';

    #[Computed]
    public function states(): array
    {
        return ['CA' => 'California', 'NY' => 'New York', 'TX' => 'Texas'];
    }

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate(['state' => ['required', Rule::in(array_keys($this->states))]]);

        Customer::create($data + ['name' => 'New customer']);
        $this->saved = 'Customer saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.select.simple');
    }
}
