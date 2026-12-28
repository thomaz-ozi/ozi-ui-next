<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />

    <x-ozi-editor name="body" label="Text" tools="[bold, italic], heading, [ul, ol], link"
                  height="140px" maxlength="500" wire:model="body" required />

    <button type="submit">Save</button>
</form>
