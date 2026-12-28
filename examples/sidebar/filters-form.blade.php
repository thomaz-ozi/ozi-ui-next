<form wire:submit="apply">
    <x-ozi-select name="state" label="State" value-placeholder="All"
                  :options="['CA' => 'California', 'NY' => 'New York', 'TX' => 'Texas']"
                  wire:model="state" />

    <button type="submit">Apply</button>
</form>
