<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-autocomplete name="city_id" label="City" hint="Start typing the name"
                        :options="$this->cities" option-label="name" wire:model="city_id" required />

    <button type="submit">Save</button>
</form>
