<form wire:submit="save">
    <x-ozi-input name="name" label="Name" wire:model="name" required minlength="3" autofocus />
    <x-ozi-select name="state" label="State" value-placeholder="Choose a state"
                  :options="['CA' => 'California', 'NY' => 'New York', 'TX' => 'Texas']"
                  wire:model="state" required />

    <button type="submit">Save</button>
</form>
