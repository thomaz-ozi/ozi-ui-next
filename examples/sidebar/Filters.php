<?php

namespace App\Livewire\Examples\Sidebar;

use App\Models\Customer;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Collection;
use Livewire\Attributes\Computed;
use Livewire\Attributes\On;
use Livewire\Component;
use OziUI\Core\Livewire\WithOziLayers;

class Filters extends Component
{
    use WithOziLayers;

    public ?string $state = null;

    #[Computed]
    public function customers(): Collection
    {
        return Customer::query()
            ->when($this->state, fn ($query) => $query->where('state', $this->state))
            ->orderBy('name')->take(5)->get();
    }

    public function openFilters(): void
    {
        $this->oziSidebar('examples.sidebar.filters-form', ['state' => $this->state], title: 'Filters');
    }

    #[On('filters-applied')]
    public function apply(?string $state): void
    {
        $this->state = $state;
    }

    public function render(): View
    {
        return view('livewire.examples.sidebar.filters');
    }
}
