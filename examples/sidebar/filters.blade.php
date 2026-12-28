{{-- Needs <livewire:ozi-layer-host /> once in the layout --}}
<div>
    <button type="button" wire:click="openFilters">Filters</button>

    <ul>
        @forelse ($this->customers as $customer)
            <li wire:key="customer-{{ $customer->id }}">{{ $customer->name }} ({{ $customer->state }})</li>
        @empty
            <li>No customers found.</li>
        @endforelse
    </ul>
</div>
