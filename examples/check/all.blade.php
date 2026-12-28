<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-check name="tags" label="Tags" all="All" hint="At least one"
                 :options="$this->allTags" option-label="name" wire:model="tags" required />

    <button type="submit">Save</button>
</form>
