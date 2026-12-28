<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-check name="tags" label="Tags" :options="$this->allTags" option-label="name" wire:model="tags" />

    <button type="submit">Save</button>
</form>
