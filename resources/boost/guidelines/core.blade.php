@verbatim
## ozi-ui (`ozi-ui/core`)

Form fields and UI for Laravel Blade and Livewire 3/4, written as Blade tags: `<x-ozi-select>`, `<x-ozi-input>`...
Plain JavaScript: no npm, no build step, no jQuery. The layout loads it with `@oziStyles` and `@oziScripts`.

### Before you write

1. **Open the example** of the installed version in `vendor/ozi-ui/core/examples/` and start from it. Each scenario is a
   complete file pair: `select/edit.blade.php` (view) and `select/Edit.php` (Livewire class).
2. **Never invent an option.** The options of a tag are the `@props` at the top of its file, e.g.
   `vendor/ozi-ui/core/resources/views/components/ozi-select.blade.php` (`valuePlaceholder` is written `value-placeholder`). What
   each one does is in the manifest of the plugin, as `data-ozi-select-value-placeholder`:
   `vendor/ozi-ui/core/public/plugins/ozi-ui/components/ozi-select/ozi-select.manifest.json`. An invented option does nothing on
   the page: only `ozi:check --lint` points it out.
3. **Run `php artisan ozi:check --lint`** after editing views and fix what it reports.

| Tag | Use it for | Examples |
|---|---|---|
| `<x-ozi-select>` | one or many from a list, remote search | `select/` |
| `<x-ozi-autocomplete>` | typing with suggestions | `autocomplete/` |
| `<x-ozi-input>` | any native `<input>` with label, hint and error | `input/` |
| `<x-ozi-field>` | the same frame around your own `<textarea>`, radios or file | `input/field.blade.php` |
| `<x-ozi-time>` | time of day, duration, start and end | `time/` |
| `<x-ozi-editor>` | rich text, or Markdown with `markdown` | `editor/` |
| `<x-ozi-check>` | a list of checkboxes, with "all" | `check/` |
| `<x-ozi-auth-pass>`, `<x-ozi-auth-confirm>` | passwords | `auth/` |
| `<x-ozi-modal>`, `<x-ozi-sidebar>` | dialog and side panel | `modal/`, `sidebar/` |
| `<x-ozi-alert>`, `<x-ozi-alerts />` | a notice on the page; the session messages, once in the layout | `alert/` |
| `<x-ozi-badge>`, `<x-ozi-card>` | a status label; a box with title, actions and footer | `badge/`, `card/` |

A plain form (controller, `old()`, `$errors`) is in `form/`. Fields take `name`, `label`,
`hint` and `required` (in `<x-ozi-field>`, `required` goes on your control). Outside Livewire, `:value` is the current value; never
for a password.

```blade
<x-ozi-select name="state" label="State" :options="['CA' => 'California', 'NY' => 'New York']" wire:model="state" required />
<x-ozi-input name="email" label="E-mail" type="email" hint="We send the invoice here" wire:model="email" required />
```

`:options` takes a list, an associative array or `pluck()`, `Enum::cases()`, or models with `option-label="name"` (required
for models; only the named fields reach the HTML).

Your classes: `class` goes to the main element and `class:part` to an inner one (`class:label`, `class:control`). A wrong part
is an error that lists the valid ones.

### Do not

- **Do not write `@error` under a tag.** It already shows the server error; the message would appear twice.
- **Do not wrap a tag in `wire:ignore`** or add `data-ozi-livewire-*` to it: use `wire:model` and `:options`, also for dependent
  lists (state and city). The wrapper would keep the server error and the new options out.
- **Do not forget the current record in a remote field.** With `load-url`, pass it: `:options="$customer"`. Without it the
  field cannot show the name, and saving a plain form sends it empty.
- **Do not put `wire:model` or `wire:click` inside `<x-ozi-modal>` or `<x-ozi-sidebar>`.** The content moves to the end of
  `<body>`, outside the component. Open a Livewire component instead (next section).
- **Do not use `<x-ozi-auth-pass>` on a login form without `login`**: it would show the rules for creating a password.
- **Do not bind `<x-ozi-time>` to a `datetime` with `wire:model`:** the property is text (`'08:00'`). In a duration, `90` is 90
  hours; for minutes use `CarbonInterval::minutes(90)`.
- **Do not validate `<x-ozi-check>` of a plain form with only `array`:** nothing checked arrives as `null`, so use
  `nullable|array`.
- **Do not trust the browser.** Validate and authorize everything again on the server. Sanitize the editor's HTML there before
  `{!! !!}`; for Markdown, `Str::markdown($text, ['html_input' => 'strip', 'allow_unsafe_links' => false])`.

### Livewire: modals, messages and confirmation

Put `<livewire:ozi-layer-host />` once in the layout, before `@oziScripts`, and use the trait:

```php
use Livewire\Component;
use OziUI\Core\Livewire\WithOziLayers;

class Customers extends Component
{
    use WithOziLayers;

    public function edit(int $id): void
    {
        $this->oziModal('customer-form', ['id' => $id], title: 'Edit customer');
    }

    public function askToDelete(int $id): void
    {
        $this->oziConfirm('Delete this customer?', then: 'delete', params: [$id], variant: 'danger', okText: 'Delete');
    }

    public function delete(int $id): void
    {
        // Authorize again here: anyone can call a public Livewire method.
        $this->oziNotify('Customer deleted.', type: 'success');
    }
}
```

`$this->oziSidebar(...)` works like `oziModal()`. The component inside sends its result with `$this->dispatch(...)` and closes
itself with `$this->oziClose()`. `$this->oziAlert('...')` shows a dialog with one OK button.

### Without a tag

These are only attributes, on your own HTML. Read the manifest of the plugin before using one:

- `data-ozi-confirm="Delete this customer?"` on a button, link or form: asks before going on. Not the browser's `confirm()`.
- `data-ozi-search=".item"` on a text `<input>`: filters the elements of that CSS selector while the person types.
- `data-ozi-toggle-trigger="id"` on the button and `data-ozi-toggle-content="id"` on the element: shows and hides it.
- `data-ozi-load-url="/route"` and the other `data-ozi-load-*`: sends fields and puts the answer in the page.
- `data-ozi-validate` on the submit button: blocks the form (and `wire:submit`) while a field is invalid and shows the message in
  the field, not the browser bubble (no `novalidate` needed).

In JavaScript, listen to changes with `addEventListener('ozi:change', e => e.detail)` (`component`, `name`, `value`,
`source`). For a message that goes away by itself: `OZI.modules.notify.success('Saved.')`.

### Check your work

- `php artisan ozi:check --lint` finds options that a tag does not have, unknown `data-ozi-*` attributes, and plugins that the page
  uses and does not load.
- With keys, `@oziScripts(['select', 'livewire'])` loads only those plugins (`livewire` is needed with Livewire); without keys it
  loads all.
- In the browser, during development, mistakes appear in the console with the right name. `await OZI.inspect()` lists every
  component on the page and its problems.
- After `composer update ozi-ui/core`, run `php artisan ozi:upgrade`: it also updates this text in `AGENTS.md`.

Docs: https://oziui.com/en/docs/introduction (every page also as Markdown, with `.md`).
@endverbatim
