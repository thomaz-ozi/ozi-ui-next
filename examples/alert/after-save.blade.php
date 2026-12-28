<form wire:submit="save">
    <x-ozi-alert type="success" :message="$saved" />
    <x-ozi-alert type="danger" title="Please check the form" :message="$errors->all()" />

    <x-ozi-input name="name" label="Name" wire:model="name" />
    <x-ozi-input name="email" label="E-mail" type="email" wire:model="email" />

    <button type="submit">Save</button>
</form>
