<?php

namespace App\Livewire\Examples\Select;

use App\Models\City;
use App\Models\Customer;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Livewire\Attributes\Computed;
use Livewire\Component;

class Dependent extends Component
{
    public ?string $state = null;
    public ?int $city_id = null;
    public string $saved = '';

    public function updatedState(): void
    {
        $this->reset('city_id');
    }

    #[Computed]
    public function states(): array
    {
        return ['CA' => 'California', 'NY' => 'New York', 'TX' => 'Texas'];
    }

    #[Computed]
    public function cities(): Collection
    {
        return City::where('state', $this->state)->orderBy('name')->get();
    }

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate([
            'state'   => ['required', Rule::in(array_keys($this->states))],
            'city_id' => ['required', Rule::exists(City::class, 'id')->where('state', $this->state)],
        ]);

        Customer::create($data + ['name' => 'New customer']);
        $this->saved = 'Customer saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.select.dependent');
    }
}
