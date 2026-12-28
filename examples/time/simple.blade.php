<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-time name="starts_at" label="Start" hint="Type 830 for 08:30" wire:model="starts_at" required />

    <button type="submit">Save</button>
</form>
