@verbatim
## ozi-ui (`ozi-ui/core`)

Declarative UI plugins for Blade and Livewire 3/4: select, rich-text/Markdown editor, validation,
autocomplete, search, hierarchical checkboxes, toggle, alerts and data loading (audio is the satellite package
`ozi-ui/audio`). Plain JavaScript, no
npm, no build step, no jQuery. Configuration is by `data-ozi-*` attributes.

### Rules

- Use the ozi-ui component instead of writing your own: `ozi-select` (custom select), `ozi-autocomplete`
  (input with suggestions), `ozi-editor` (rich text or Markdown), `ozi-validate`, `ozi-search` (live
  filter), `ozi-check` (switch → group → items checkboxes; it has NO radio buttons), `ozi-toggle`
  (show/hide), `ozi-alert` (`data-ozi-alert="danger"`: an alert box, closable), `ozi-modal` / `ozi-sidebar`
  (`data-ozi-modal="#template"` or `data-ozi-modal="/route"` on a button: a dialog or an offcanvas panel; a route returns an HTML fragment, its `<script>` does not run), `ozi-loaddata` (`data-zld-*`: send fields, put the answer in the page); `ozi-audio` only when
  `ozi-ui/audio` is installed (its manifest is `vendor/ozi-ui/audio/public/ozi-audio.manifest.json`).
- Never invent attribute names. Every attribute is listed in the plugin manifest, e.g.
  `vendor/ozi-ui/core/public/plugins/ozi-ui/components/ozi-select/ozi-select.manifest.json`
  (also `modules/ozi-validate/`, `modules/ozi-loaddata/`, `behaviors/ozi-toggle/`, `behaviors/ozi-alert/`, `components/ozi-modal/`, `components/ozi-sidebar/`,
  `integrations/adapters/ozi-livewire.manifest.json`). An attribute that is not there does not exist.
- On/off attributes need a value: `data-ozi-required="true"`, not a bare `data-ozi-required`.
- Load only what the page uses, with the keys of the directives (dependencies come along):
  `@oziStyles(['select', 'editor'])` in the `<head>` and `@oziScripts(['select', 'editor', 'livewire'])`.
- Listen to changes with `addEventListener('ozi:change', e => e.detail)`;
  `detail = { component, name, value, source }` (`source` is `'user'` or `'api'`).
- `ozi-copy` and `ozi-paste` were removed in 2.0: write the small Alpine snippet instead
  (`navigator.clipboard.writeText(...)`; to paste, set the value and dispatch `input` + `change`).
- No component authorizes anything: validate and authorize every value again on the server.
- HTML from `data-ozi-editor-html` is sanitized in the browser; sanitize again on the server before
  `{!! !!}`. Markdown (`data-ozi-editor-md`): render with
  `Str::markdown($text, ['html_input' => 'strip', 'allow_unsafe_links' => false])`.

### Livewire

Add `'livewire'` to `@oziScripts` and wrap the component in `wire:ignore`. Preferred binding:
`data-ozi-livewire-native="#input-id"` pointing to a hidden `<input wire:model...>`, so `.live`,
`.debounce` and `.lazy` apply. `data-ozi-livewire-model="property"` (sets the property directly) also
works. Multiple selects bind to an `array` property. Dependent selects (State → City): put the
child's `wire:ignore` inside a `wire:key` that includes the parent value and clear the child in
`updated...()`; do not use `data-ozi-livewire-options-event` for that.

<code-snippet name="ozi-select bound to a Livewire property" lang="blade">
@oziScripts(['select', 'livewire'])

<input id="state-input" type="hidden" wire:model.live="state">
<div wire:ignore>
    <div data-ozi-select="state"
         data-ozi-livewire-native="#state-input"
         data-ozi-select-value-placeholder="Pick a state"
         data-ozi-select-required="true"></div>
    <script type="application/json" data-ozi-select-options="state">@json($states)</script>
</div>
</code-snippet>

A Livewire component inside a modal or sidebar: put `<livewire:ozi-layer-host />` once in the layout,
`use OziUI\Core\Livewire\WithOziLayers;` in the component and call
`$this->oziModal('clients.form', ['clientId' => $id], title: 'Edit client')` (or `oziSidebar(...)`, options
named like the attributes without the prefix: `noBackdrop`, `keep`, `size`). Inside the layer, `$this->oziClose()`
closes it; send results with `$this->dispatch(...)`. Do not dispatch `ozi-layer-open` by hand: the request is
signed, so use the trait or `OziUI\Core\OziLayer::modal()`. The layer component renders its own buttons; mark the
one that should get the focus with `autofocus`.

For a yes/no question in JS, use the ready-made dialog instead of the browser's `confirm()`:
`if (await OZI.behaviors.confirm.ask('Delete this client?', { variant: 'danger', okText: 'Delete' })) { ... }`
(keys `confirm`, which brings `modal`). It resolves `true` only on OK; Esc, the X and a click outside give `false`.
`await OZI.behaviors.alert.open(message)` (keys `alert` and `modal`) shows a dialog with one OK button; without the
`modal` key it rejects. The message is plain text (HTML is not rendered; `\n` is a line break). There is no
`OZI.components.modal.confirm()`/`.alert()`: each name belongs to the plugin that owns it.
Without JS, put `data-ozi-confirm="Delete this client?"` on the button, link or `<form>` (add the `confirm` key
to `@oziScripts`); `data-ozi-confirm-variant="danger"` and `data-ozi-confirm-ok="Delete"` are optional. It works with
`wire:click`, `wire:submit` and `ozi-load`, and on a form it asks only after `ozi-validate` passes.
Livewire's own `wire:confirm="..."` also shows this dialog when the `livewire` group is loaded.

From a Livewire component, with the `WithOziLayers` trait: `$this->oziAlert('Client deleted.', variant: 'success')`
and `$this->oziConfirm('Delete this client?', then: 'delete', params: [$id], variant: 'danger', okText: 'Delete')`
(on OK the browser calls `delete($id)` on the same component). The confirmed method must check authorization
again: anyone can call a public Livewire method. From a JSON response handled by `ozi-load`, return the actions
`{ "type": "alert", "message": "Saved." }` or `{ "type": "confirm", "message": "Overwrite?", "then": [...] }`;
the actions after a dialog wait for it to close.

For a notice that appears and goes away by itself (never `alert()` for "saved"), use `OZI.modules.notify`:
`OZI.modules.notify.success('Client saved.')` (also `.error`, `.warning`, `.info`; options `title`, `duration` in ms
with `0` to stay, `position`, `closable`). From Livewire: `$this->oziNotify('Client saved.', type: 'success')`. From a
JSON response: `{ "type": "notify", "message": "Saved.", "variant": "success" }` (it does not wait). The old action
name `toast` still works with a warning until 4.0: write `notify`.

### Check your work

- `php artisan ozi:check --lint` checks every `data-ozi-*` attribute in the Blade views against the
  manifests (`OZI-W001`, with the correct name for a typo) and that each plugin used is loaded by an
  `@oziScripts` (`OZI-W003`), and flags an empty `data-ozi-required` (`OZI-W004`: write `="true"` or
  `="false"`, the empty value means opposite things on different plugins). It exits with code 1 on any
  finding: run it after editing views and fix what it reports.
- In the browser (development), the same mistakes log `OZI-W001`/`OZI-W002` in the console with the
  suggested name: use the suggestion.
- In the browser, `await OZI.inspect()` lists every component on the page (plugin, key, mounted,
  problems) and `await OZI.inspect(el)` returns one as JSON: each attribute with its effective value and
  where it came from (`attribute`, `i18n`, `default`, `pluginConf`), the problems on that element (wrong
  name, empty boolean that switches the option off, plugin not loaded, duplicate key, CSS missing) and its
  state. Use it to confirm a change did what you meant, instead of guessing from the markup.
- After `composer update ozi-ui/core`, run `php artisan ozi:upgrade`: it updates the published copy in
  `public/plugins/ozi-ui` (if there is one), lists what changed with security fixes first, and runs
  the lint.

Docs: https://oziui.com/en/docs/introduction · every page as Markdown with `.md` · full text for
assistants: https://oziui.com/llms-full.txt
@endverbatim
