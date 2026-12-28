<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-select name="state" label="State" value-placeholder="Choose a state"
                  :options="$this->states" wire:model.live="state" required />

    <x-ozi-select name="city_id" label="City" value-placeholder="Choose a city"
                  :options="$this->cities" option-label="name"
                  wire:model="city_id" :disabled="!$state" required />

    <button type="submit">Save</button>
</form>
