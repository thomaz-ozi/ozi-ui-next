<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-select name="customer_id" label="Customer" :options="$this->customers" option-label="name"
                  wire:model="customer_id" required />

    <button type="submit">Save</button>
</form>
