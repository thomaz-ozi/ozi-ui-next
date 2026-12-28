<?php

namespace App\Livewire\Examples\Autocomplete;

use App\Models\City;
use App\Models\Customer;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Livewire\Attributes\Computed;
use Livewire\Component;

class Simple extends Component
{
    public ?int $city_id = null;
    public string $saved = '';

    #[Computed]
    public function cities(): Collection
    {
        return City::orderBy('name')->get();
    }

    public function save(): void
    {
        $this->reset('saved');
        $data = $this->validate(['city_id' => ['required', Rule::exists(City::class, 'id')]]);

        Customer::create($data + ['name' => 'New customer']);
        $this->saved = 'Customer saved.';
    }

    public function render(): View
    {
        return view('livewire.examples.autocomplete.simple');
    }
}
