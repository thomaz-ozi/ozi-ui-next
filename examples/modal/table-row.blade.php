{{-- Needs <livewire:ozi-layer-host /> once in the layout --}}
<table>
    <thead>
        <tr><th>Name</th><th>State</th><th></th></tr>
    </thead>
    <tbody>
        @foreach ($this->customers as $customer)
            <tr wire:key="customer-{{ $customer->id }}">
                <td>{{ $customer->name }}</td>
                <td>{{ $customer->state }}</td>
                <td><button type="button" wire:click="edit({{ $customer->id }})">Edit</button></td>
            </tr>
        @endforeach
    </tbody>
</table>
