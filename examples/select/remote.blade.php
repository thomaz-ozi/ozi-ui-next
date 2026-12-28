<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    {{-- :options is only the customer already chosen; the others come from the search --}}
    <x-ozi-select name="customer_id" label="Customer" hint="Type at least 2 letters"
                  value-placeholder="Find a customer"
                  :load-url="route('customers.search')" load-method="GET" load-min="2"
                  :options="$this->customer" option-label="name" wire:model="customer_id" required />

    <button type="submit">Save</button>
</form>
