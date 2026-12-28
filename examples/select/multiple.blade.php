<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-select name="tags" label="Tags" value-placeholder="Choose the tags" multiple
                  :options="$this->allTags" option-label="name" wire:model="tags" />

    <button type="submit">Save</button>
</form>
