<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-time name="starts_at" label="Start" list="button" wire:model="starts_at" required />
    <x-ozi-time name="ends_at" label="End" start="starts_at" list="button" wire:model="ends_at" required />

    <p>Total: <strong data-ozi-time-total="ends_at"></strong></p>

    <button type="submit">Save</button>
</form>
