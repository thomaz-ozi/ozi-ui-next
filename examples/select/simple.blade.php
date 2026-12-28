<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-select name="state" label="State" value-placeholder="Choose a state"
                  :options="$this->states" wire:model="state" required />

    <button type="submit">Save</button>
</form>
