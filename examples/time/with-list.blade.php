<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-time name="starts_at" label="Start" list="button" min="08:00" max="18:00" step="30"
                wire:model="starts_at" required />

    <button type="submit">Save</button>
</form>
