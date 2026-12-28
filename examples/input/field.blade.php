<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-field name="delivery" label="Delivery">
        <label><input type="radio" name="delivery" value="home" wire:model="delivery"> At home</label>
        <label><input type="radio" name="delivery" value="store" wire:model="delivery"> In the store</label>
    </x-ozi-field>

    <x-ozi-field name="notes" label="Notes" hint="Up to 200 letters">
        <textarea name="notes" rows="3" wire:model="notes"></textarea>
    </x-ozi-field>

    <button type="submit">Save</button>
</form>
