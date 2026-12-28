{{-- Needs <livewire:ozi-layer-host /> once in the layout --}}
<div>
    <x-ozi-alert type="success" :message="$saved" />

    <button type="button" wire:click="create">New customer</button>
</div>
