<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    {{-- :options is only the customer already chosen; the others come from the search --}}
    <x-ozi-autocomplete name="customer_id" label="Customer" hint="Type at least 2 letters"
                        :load-url="route('customers.search')" load-method="GET" load-min="2"
                        :options="$this->customer" option-label="name" wire:model="customer_id" required />

    <button type="submit">Save</button>
</form>
