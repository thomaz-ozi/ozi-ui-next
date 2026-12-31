# Changelog

All notable changes to `ozi-ui/core`. The package follows [Semantic Versioning](https://semver.org):
any `2.x` release is a drop-in upgrade for `^2.0`; `3.0` is not. Plugin versions (e.g. `ozi-editor` 4.9) are
listed where they changed.

## [Unreleased]

## [3.0.0-beta.1] — 2026-12-31

First public beta of 3.0. **Do not use it in production.** It is only in the `ozi-ui-next` repository, not on Packagist,
so no app on `^2.0` receives it.

- **Things may still be removed before 3.0.0.** The review of what 2.x left behind is not done yet. Names and defaults may also change.
- **Tried in complete apps only on** Windows, Laravel 13, PHP 8.4 and Livewire 4. The automated tests also run on Linux, with
  PHP 8.2 to 8.4 and Laravel 10 to 13, but never with Livewire 3. Reports from other setups help the most.

**What is new**

- Blade components: `<x-ozi-select>`, `<x-ozi-input>` and `<x-ozi-field>`, with label, hint and the Laravel error in place.
- New components: `ozi-modal`, `ozi-sidebar`, `ozi-notify`, `ozi-confirm`, `ozi-alert` and `ozi-time`.
- `@oziScripts` without a list loads only the plugins your app uses, after `php artisan optimize`.
- One key for the theme (`'theme' => 'bootstrap5'`) and one line for your color (`--ozi-color-primary`).
- `el.value` and `wire:model` work directly on the select, autocomplete, editor and audio.

**What breaks** (each one is detailed below)

| In 2.x | In 3.0 |
|---|---|
| `ozi-select` sent the value and the label | Sends only the value: `city_label` stops arriving, with no error. For both: `data-ozi-select-submit-mode="value-label"` |
| `data-ozi-required=""` did not require the field | Requires it. Use `="false"` to turn it off |
| Dark mode followed the operating system | Follows your page. To go back: `oziConf({ themeMode: 'auto' })` |
| Texts were in English outside Laravel | Follow `<html lang>`. To go back: `oziConf({ lang: 'en' })` |
| `ozi:check-change` | `ozi:change` |
| The server received `X-ZLD` from `ozi-loaddata` | Receives `X-OZI-Load: true` from `ozi-load` (the old attributes still work, with a warning) |
| `ozi-audio` came with the core | Is a package of its own: `ozi-device/audio` |
| jQuery, the v1 bridge and `ozi-utilities.css` came with the package | Removed |

**How to test**

In a branch or a copy of your app, with Git installed:

```bash
composer config repositories.ozi-ui git https://github.com/thomaz-ozi/ozi-ui-next
composer require "ozi-ui/core:^3.0@beta"
php artisan ozi:upgrade     # updates the published copy, if any, and lists the 2.x names in your views
php artisan optimize        # writes the list of plugins your app uses
```

If your app uses `ozi-audio`, install both together (instead of the second line above):

```bash
composer config repositories.ozi-device-audio git https://github.com/ozistack-tools/ozi-device-audio
composer require "ozi-ui/core:^3.0@beta" "ozi-device/audio:^1.0@beta"
```

Use `git`, not `vcs`: with `vcs`, Composer asks GitHub about every tag and stops at the limit for those without a token.

Report what you find at <https://github.com/thomaz-ozi/ozi-ui-next/issues>, with the output of `php artisan ozi:check`.

**How to go back to 2.x**

```bash
php artisan optimize:clear
composer remove ozi-device/audio                         # only if you installed it: 2.x brings the audio
composer config --unset repositories.ozi-ui
composer require "ozi-ui/core:^2.0"
php artisan ozi:upgrade
```

Undo in Git what you changed in your views for 3.0: 2.x does not know the new names.

### Added
- **The theme in one place** (3.0): `'theme' => 'bootstrap5'` in `config/ozi-ui.php` makes `@oziStyles` add the CSS of the
  theme, the Blade components write its classes and the JavaScript use it. An `oziConf({ theme })` in the page still wins,
  and the CSS follows it. A theme file your layout already links is not applied twice. Without the key nothing changes:
  an app that only calls `oziConf({ theme })` keeps linking the CSS itself.
- **Your brand color in one line, also with the `bootstrap5` theme** (3.0): `:root { --ozi-color-primary: #7c3aed; }` after `@oziStyles`
  now reaches the focus, the chosen option, the primary alert and dark mode, as in the other themes. It still starts from
  `--bs-primary`, and the tints use Bootstrap's own math, so the default blue looks the same. The theme no longer reads
  `--bs-primary-bg-subtle`, `-text-emphasis` and `-border-subtle`.
- **`vendor:publish --tag=ozi-ui-config`** (3.0) publishes only `config/ozi-ui.php`. `--tag=ozi-ui` still publishes the assets
  and the config.
- **Blade components** (3.0, new, layer 1): `<x-ozi-select>`, `<x-ozi-input>` and `<x-ozi-field>`. The attributes stay the
  contract; the tags write them, with label, hint, ids and ARIA linked, the `wire:ignore` around the select and the
  Laravel error (`$errors`, also `form.city`, `rows[0][uf]` and `tags.*`) shown by the component itself.
  - `<x-ozi-select>` has one prop per attribute of the plugin (generated from the manifest). `:options` takes a plain list,
    `pluck()`/associative array, `Enum::cases()` (its `label()`, if any), arrays with `value`/`label`, and models with
    `option-label` (`option-value`, `option-sub-label`, `option-image`, `option-group`); only the named fields of a model
    reach the HTML. In Livewire a new `:options` after a render updates the list, and so do `:disabled` and `:required`.
  - `<x-ozi-input>` is a native `<input>`; `<x-ozi-field>` frames any control of yours (`textarea`, file, radios).
  - Outside Livewire, `:value` and `old()` fill the field; a password is never written back.
  - `config('ozi-ui.blade.classes')`: your classes for `field`, `label`, `input` and `hint`, in place of the theme's.
    A `components/ozi-select.blade.php` in the app wins over the package's. `ozi:check --lint` counts the tags as plugin use.
- **More Blade components** (3.0, layers 2 and 3): `<x-ozi-autocomplete>`, `<x-ozi-time>`, `<x-ozi-editor>`, `<x-ozi-modal>`,
  `<x-ozi-sidebar>`, `<x-ozi-alert>`, `<x-ozi-alerts />`, `<x-ozi-check>`, `<x-ozi-auth-pass>` and `<x-ozi-auth-confirm>`.
- **Your classes on the Blade components** (3.0, layer 4): `class` goes to the main element and `class:part` to an inner one
  (`class:control`, `class:option`, `class:toolbar`, `class:body`...). An unknown part is an error that lists the valid ones.
  - Without Blade, the parts a plugin builds are attributes: `data-ozi-select-class-option="py-3"`. They are read when the
    component mounts.
  - With `gehrisandro/tailwind-merge-laravel` installed, your class replaces the default one it contradicts (Tailwind only).
- **`<x-ozi-badge>` and `<x-ozi-card>`** (3.0): CSS only, the same look in the three themes. In plain HTML,
  `data-ozi-badge="success"` and `data-ozi-card`. Load them with `@oziStyles` (keys `badge` and `card`);
  `ozi:check --lint` tells you when a view uses one and no `@oziStyles` loads it.
- **`@oziScripts` without a list loads only what the app uses** (3.0, on by default in the beta; `'scripts' => 'all'` in
  `config/ozi-ui.php` goes back to every plugin). `php artisan optimize` (or the
  new `php artisan ozi:cache`, before Laravel 11.27) reads your views, the views of your packages, `app/` and your JavaScript, and writes the
  list of plugins. It is one list for the whole app, the same on every page, so `wire:navigate` and what arrives later are covered.
  - When in doubt it loads everything: without the cache, when any file it read has changed since, or when a name is built at
    run time (`data-ozi-{{ $type }}`, `<x-dynamic-component :component="$name">`). A stale cache is logged once, with what to run.
  - With `APP_DEBUG` on, every plugin is loaded, and the console says which one would be missing in production. HTML that comes from
    the database cannot be read in advance: pass a list to `@oziScripts` in that case.
  - `alert`, `confirm`, `modal`, `sidebar` and `notify` are always in, because they are also called from code.
  - It does not see a PHP class inside a package in `vendor/` that writes `data-ozi-*`, nor `<x-dynamic-component>` in the views of a package.
  - `ozi:check` shows the list, why each plugin is in it, whether the cache is valid and how long the check takes on each page
    (above 10 ms it suggests `'all'`). `ozi:clear` removes it. `@oziScripts([...])` still wins.
- **`examples/`** (3.0): complete, tested files for each Blade component (view and Livewire class: simple, remote, edit...), and a
  plain form with controller. They come with the package, in `vendor/ozi-ui/core/examples/`; the app does not load them.
- **`php artisan ozi:agents`** (3.0): shows the ozi-ui rules for AI assistants, the same text Laravel Boost reads. `--write` saves
  it in the app's `AGENTS.md`, only between `<!-- ozi-ui:start -->` and `<!-- ozi-ui:end -->`. The text was rewritten for 3.0: the
  tags first, what not to do, and the examples of the installed version. `ozi:upgrade` keeps it up to date once it is there.
- **`ozi:check --lint` checks the options of the `<x-ozi-*>` tags** (3.0, `OZI-W006`): Blade turns an unknown option into an HTML
  attribute with no effect. The lint points to the line and suggests the right name (`placeholder` on a select is
  `value-placeholder`). It reads the `@props` of the component, yours if you replaced it.
- **`ozi:check --lint` asks you to check code that reads the label of a select** (3.0): with a select `city` that does not set
  `submit-mode`, a `city_label` or `city_subLabel` in the PHP or JavaScript of your app is listed, because 3.0 sends only the
  value. It is a guess, so the exit code does not change; writing `submit-mode` on the select silences it.
- **`data-ozi-field`** (3.0): the frame of a field. A `data-ozi-error` on it applies to the field inside.
- **A satellite declares the minimum core it needs** (3.0): `"core": "3.0"` in `ozi-satellite.json` (optional; works like
  Composer's `^3.0`, pre-releases included). When the page runs an older core, the browser warns in development and
  loads the satellite anyway; `OZI.inspect()` reports `satellite-core` on its components. Meant for the CDN, where
  nothing else checks the pair. An invalid value is reported by `@oziScripts` and `ozi:check` (OZI-W002).
- **Circular dependencies no longer break the boot** (3.0): the browser warns in development with the path
  (`a → b → a`), ignores the way back and loads the page. `ozi:check` and `build-manifest --check` fail on it.
- **`OZI.version` is the package version** (`3.0.0`) in both boot paths; it used to be a generation marker (`2.2.0`).
- **`ozi-modal`** and **`ozi-sidebar`** (3.0, new, layers 1 to 5): a modal and an offcanvas panel, built on click.
  Keys `modal` and `sidebar` in `@oziScripts` / `@oziStyles` (they bring the internal `ozi-layer` engine).
  - The button carries the attributes: `data-ozi-modal="#template"` (or `data-ozi-sidebar`), `-title`, `-icon`,
    `-id`, `-static`, `-keep`; the modal adds `-size` (`sm`, `md`, `lg`, `xl`, `fullscreen`) and `-scroll`; the
    sidebar adds `-position` (`start`, `end`, `top`, `bottom`), `-width` (sides), `-height` (top and bottom) and
    `-no-backdrop`. A top-level `<footer>`
    in the template becomes the footer; `data-ozi-modal-close` / `data-ozi-sidebar-close` close from inside.
  - Over `<dialog>.showModal()`: top layer, no z-index, the page is inert. Layers stack without limit; Esc and the
    backdrop close only the top one. Focus goes to the element with `autofocus`, else the first form field, else
    the first footer button, else the dialog itself (never the close X); on close, back to the button.
  - `-no-backdrop` uses the Popover API: the page stays usable and scrolling with the panel open. There, Esc closes
    the panel only while the focus is inside it; with the focus on the page, Esc belongs to the page.
  - The sidebar button opens and closes its panel (closing goes through the cancelable `ozi:sidebar-close`) and
    carries `aria-expanded` and `aria-controls`. A double click opens once.
  - Sidebar sizes: `-width` on `start`/`end`, `-height` on `top`/`bottom`; the one that does not fit the
    position is ignored with a development warning; a number without a unit becomes px. Tokens
    `--ozi-sidebar-radius` (only the corners facing the page) and `--ozi-sidebar-shadow` (with and without backdrop).
  - Closing destroys by default: the plugins inside are unmounted and the layer leaves the DOM. `-keep` only hides,
    and reopening by the same `-id` shows it again with what was typed.
  - Events as in `ozi-alert`: `ozi:modal-open` (after opening), `ozi:modal-close` (cancelable, before closing) and
    `ozi:modal-closed` (after the animation, still in the DOM); the same `ozi:sidebar-*` ones. API `OZI.components.modal` / `OZI.components.sidebar`: `open`, `close`, `destroy`, `inspect`.
  - Content by URL: a value that does not start with `#` (or `open({ url })`) is fetched with `ozi-load` (GET,
    no global progress bar; CSRF, timeout and `actions` as in any `ozi-load` request). The layer opens at once with
    its title and X; a thin loading bar and "Loading..." appear only after 150 ms; the content goes in when it
    arrives and its plugins mount. A top-level `<footer>` in the response becomes the footer. The arrival is the
    `ozi:load-done` of the layer element.
  - Errors stay inside the layer: `ozi:modal-error` / `ozi:sidebar-error` (cancelable, with `reason`, `status` and
    `url`), then a `data-ozi-alert="danger"` block with `role="alert"` and the focus on its button: 401/419 say the
    session expired and offer to reload the page; the others say it could not load, with the detail, and offer to
    try again.
  - Closing during the load aborts it (`ozi:load-cancel`, no error). Without `-keep` every opening fetches again;
    with `-keep` only content that arrived is kept. The same button does not open a second layer while its own is
    open. `<script>` tags in the response do not run (a development warning says so once).
  - The `modal` and `sidebar` keys now also bring `ozi-load` and the `ozi-layer` dictionary.
  - A layer that starts to close also closes the popovers open inside it (the select and autocomplete lists, and the
    app's own): in the top layer they would not disappear with the panel, and with `-keep` the layer only hides.
  - Themes: `bootstrap5` links the modal and the sidebar to the `:root` variables Bootstrap 5.3's `.modal` and
    `.offcanvas` rely on (`--bs-body-bg`, `--bs-body-color`, `--bs-border-color-translucent`, `--bs-border-width`,
    `--bs-border-radius-lg` on the modal, `--bs-box-shadow-sm`), so `data-bs-theme` applies; `tailwind` reads the
    app's `@theme` (`--radius-lg`, `--shadow-xl`, `--color-gray-200`, `--color-gray-950` for the backdrop at 50%),
    with a gray-700 border in dark mode. Both fall back to the framework defaults.
  - Livewire components inside a layer: put `<livewire:ozi-layer-host />` once in the layout and `use WithOziLayers`
    in the component: `$this->oziModal('clients.form', ['id' => $id], title: 'Edit', size: 'lg')`,
    `$this->oziSidebar(..., noBackdrop: true, keep: true)` and `$this->oziClose()` (closes the layer the component
    is in). The options are the attribute names without the prefix. The host renders the whole layer on the server,
    with the component in the body, and the engine adopts it in place (`open({ adopt: el })`): validation errors and
    re-renders stay inside, and stacked layers work (a confirmation over a form). Results go back through Livewire's
    own events. The request (`ozi-layer-open`) is signed with an HMAC of the `APP_KEY`: the host opens only valid
    signatures, so the browser cannot mount an arbitrary component; a forged one is logged and, with `APP_DEBUG`,
    reported in the console. To dispatch one by hand, `OziUI\Core\OziLayer::modal()` / `::sidebar()` return the signed
    request. A layer component renders its own buttons in the body (there is no separate footer): use `autofocus` to
    pick the first focus. Livewire stays optional (`suggest`); the host is registered only when it is installed. The
    JS side (`layer-host`) is in the `livewire` group of `@oziScripts`.
  - Ready-made dialogs, built by the modal engine and owned by the plugin of each name:
    `OZI.behaviors.confirm.ask(message, options)` (key `confirm`, which brings `modal`) returns `Promise<boolean>` and
    `OZI.behaviors.alert.open(message, options)` (key `alert`; it needs the `modal` key too, and without it the
    Promise is rejected with a development warning) returns `Promise<void>`. The modal itself has no
    `confirm`/`alert`. Options: `title`, `icon`, `variant`
    (`primary` by default, `danger`, `success`, `warning`, `info`), `okText`, `cancelText`, `static`,
    `size` (`sm` by default) and `id`; any other option is ignored with a development warning.
    - The buttons take their classes from the theme `classMap` (`buttonPrimary`, `buttonDanger` with
      `variant: 'danger'`, `buttonSecondary`), plus `.ozi-modal-btn`. These three keys are now in the core theme
      presets too, with the same classes as `themes/<theme>/classmap.js`: `oziConf({ theme: 'bootstrap5' })` alone
      gives the app's `.btn btn-primary` / `btn-secondary` / `btn-danger`, and `tailwind` its utilities (the
      `@source` of the theme `classmap.js` still covers them). The `default` theme no longer needs
      `ozi-utilities` for them. Cancel sits on the left, OK on the right. Without `icon`, the header shows the
      variant's icon in the `ozi-alert` text color.
    - Focus goes to OK; with `variant: 'danger'`, to Cancel, so a stray Enter does not delete. Enter only presses
      the focused button. Esc, the X, a click outside and `close()` resolve `false`. `static` holds only the click
      outside: Esc still cancels.
    - The Promise resolves when the user chooses, without waiting for the closing animation; the next dialog keeps
      its focus. A canceled `ozi:modal-close` keeps the dialog open and the Promise pending.
    - The message is text only (never HTML), and `\n` becomes a line break. `role="alertdialog"`; without a
      title, the message names the dialog. New i18n key `common.ok`.
    - Events are the modal's own, with `content: 'confirm' | 'alert'` and the choice in `value`. Two dialogs at
      once stack, each with its own Promise (no queue).
  - **Double-click guard (500 ms):** for the first 500 ms after a layer opens, a mouse click (`detail > 0`) on its
    backdrop, on a close control (the X, `data-ozi-modal-close` / `data-ozi-sidebar-close`) or on a button of a
    ready-made dialog is ignored. It is the second click of a double-click on the trigger: before, it closed the layer
    at once or, worse, hit the OK of a dialog that opened under the cursor and confirmed without the person reading
    it. The keyboard and `el.click()` work from the start, and the content of the layer is not affected.
- **`ozi-notify`** (3.0, new): notices that appear and go away. `OZI.modules.notify('Client saved.')` and the
  shortcuts `.success()`, `.error()`, `.warning()`, `.info()`; `.clear()` closes them all. Key `notify` in
  `@oziScripts`/`@oziStyles` (no dependencies, no language file: the X uses `common.close`).
  - Options: `type` (`info`, `success`, `warning`, `error`; `danger` is a synonym of `error`), `title`, `duration`
    (5000 ms; `0` stays until closed), `closable`, `icon` (your icon class; `false` removes it), `position`
    (`top-start`, `top-center`, `top-end` by default, `bottom-start`, `bottom-center`, `bottom-end`). The message
    goes in as text (`\n` becomes a line break). Unknown options warn in development. App defaults:
    `oziConf({ modules: { notify: { duration, position, max, duplicates } } })`.
  - Returns the notice: `{ id, el, close(), closed }`, where `closed` is a Promise of when it leaves the screen.
  - **Above everything, including a modal:** each position is a `popover` in the top layer, with no z-index. While a
    modal (or a sidebar with backdrop) is open, the container moves inside it: outside a `showModal()` dialog the page
    is inert, and the notice would show without taking clicks or reaching screen readers. It moves back when the
    modal starts to close.
  - Stack: the newest next to the edge, up to 5 visible per position (`max`), the rest queued; a queued notice's time
    starts when it shows. An `error` does not wait: the oldest notice with a running time leaves to make room.
  - Accessible: `role="status"` (`role="alert"` for `error`), `aria-atomic`; the text is set one frame after the
    notice is in the page, so screen readers announce it. It never takes the focus. Mouse or focus over the stack
    pauses its notices, a hidden tab pauses all, and the time resumes where it stopped. Esc closes a notice only
    with the focus on it; a notice already leaving (the focus still on the X that closed it) lets Esc reach the modal
    below.
  - **Page swaps:** when the page replaces the `<body>` with the container inside (`wire:navigate`, Turbo), its
    notices, on screen and queued, go away with the page (their `closed` resolves); the next notice starts a clean
    container instead of bringing the old ones back.
  - The same notice (type, title, text and position) does not repeat: the one on screen restarts its time
    (`duplicates: true` turns this off).
  - Look: the `ozi-alert` colors (`--ozi-alert-{color}-*`, `error` → `danger`) painted over a solid surface, with a
    shadow and a time bar, in the three themes, light and dark. Tokens `--ozi-notify-*`. The 2.x toast (white text on
    the full color) failed contrast on every type.
  - **From the server:** the `ozi-actions` action `{ "type": "notify", "message": "Saved.", "variant": "success" }`.
    Fields: `message` (or `msg`); the type in `level` or `variant` (in a `payload`, also `type`); `duration` (or
    `delay`, without them the app default); `title`, `closable`, `icon`, `position`; `html: true` renders HTML (only
    HTML your server built). Unknown fields warn in development. It does not wait: the next action runs at once (with
    a `redirect` after it the notice goes away with the page; to tell before leaving, use the `alert` action). The
    `actions` key now brings `notify` (and so does `load`, through `actions`).
  - **From Livewire:** `$this->oziNotify('Client saved.', type: 'success')` in the `WithOziLayers` trait (no host
    needed). Unknown options, types or positions throw `InvalidArgumentException`. The `layer-host` key now brings
    `alert` and `notify`.
- **`ozi-confirm`** (3.0, new): `data-ozi-confirm="Delete this client?"` asks before the element's action, without
  JS. Key `confirm` in `@oziScripts` (it brings `modal`). Options: `-title`, `-variant`, `-ok`, `-cancel`,
  `-icon`. The attributes are read at click time. The dialog is the one of `OZI.behaviors.confirm.ask()`.
  - On a button or link, the click is held in the capture phase on `document`, before `ozi-load`, `wire:click`,
    `href` or your own listeners. If the person confirms, the click is redone where it happened and runs once.
    Cancel does nothing and the focus goes back. A second click while the dialog is open is held. Ctrl/Shift + click
    on a link asks too.
  - On a `<form>` or a submit button, the question comes on submit, **after `ozi-validate`**: an invalid form does
    not ask. The order does not depend on which script loaded first, because the question is decided on the form
    itself. On confirm, the submit button is clicked again: its click listeners run, and the form sends the
    button's name and value. A second submit while the dialog is open is held.
  - An empty value asks "Confirm this action?" in the page language (new key `confirm.default`). Without `modal`
    loaded, the action goes on and a development warning says why. Events `ozi:confirm-confirmed` and
    `ozi:confirm-canceled` fire on the element.
  - **`data-zld-confirm` now asks** (alias with a development warning, removed in 4.0). The attribute never existed
    in ozi-ui, so buttons that carried it ran **without asking**. After the upgrade they show the question, which is
    what the markup meant. The `data-ozi-confirm-*` options on the same element apply; with both attributes, the new
    one wins. Rename it to `data-ozi-confirm`.
- **Dialogs from the server** (3.0, new):
  - `ozi-actions`: new action types `alert` and `confirm`, using `OZI.components.modal`:
    `{ "type": "alert", "message": "Saved.", "variant": "success" }` and
    `{ "type": "confirm", "message": "Overwrite?", "then": [ ...actions ], "else": [ ...actions ] }`. Fields:
    `message` (or `msg`), `title`, `variant` (`error` becomes `danger`), `icon`, `okText`, `cancelText`, `size`;
    unknown fields warn in development. Text only (`html: true` warns and is ignored). `then`/`else` run with the
    same context (trigger button and form). **The actions after a dialog wait for it to close**: `alert` +
    `redirect` redirects after OK. Without a dialog in the list everything still runs at once; `run()` now returns a
    Promise. Without `modal` loaded, the native `alert()`/`confirm()` is used, with a development warning. A
    `registerHandler('alert', …)` of the app still wins.
  - Livewire, in the `WithOziLayers` trait: `$this->oziAlert('Deleted.', variant: 'success')` and
    `$this->oziConfirm('Delete level "Manager"?', then: 'delete', params: [5], else: null, variant: 'danger',
    okText: 'Delete')`. On confirm the browser calls `delete(5)` on the same component. Options are the API names;
    an unknown option, or a `then`/`else` that is not a public method, throws. No `<livewire:ozi-layer-host />`
    needed. **A confirmation is not an authorization:** the method checks permission again (any client can call a
    public method).
  - `wire:confirm` takes the ozi-ui dialog when `modal` is loaded (the `livewire` group brings it): same message,
    `\n` as a line break, empty = `confirm.default`, and the `data-ozi-confirm-*` options on the element apply. The
    action runs only when OK is chosen; a second click while the dialog is open does nothing; with
    `data-ozi-confirm` on the element or around it, there is one question only. `wire:confirm.prompt` stays native.
    If a Livewire version changes its internal hook, or the listener is on `.window`/`.document`, Livewire's native
    `confirm()` stays: it never runs without asking. The `layer-host` key now brings `confirm`.
- **ozi-select** and **ozi-autocomplete**: the list is a popover (`popover="manual"`, top layer) when the browser has
  the Popover API, kept in the same place in the DOM. It is no longer cut by what scrolls around it (a modal with
  `-scroll`, a sidebar, a fixed-height card, a scrolling table): fixed position computed from the field, same left
  edge and width, opening upward as before when there is no room below. It follows scrolling and **closes when the
  field leaves the visible area**. Without the API nothing changes. The autocomplete no longer holds Esc when its
  list is closed, so Esc closes the modal or sidebar around it.
- **`OZI.destroy(root)`** (core): unmounts every plugin mounted inside an element (the instances in the core
  registry, and the APIs that destroy by scope).
- **`ozi-alert`** (3.0, new): the Bootstrap 5.3 alert, step by step, without depending on Bootstrap. Key `alert` in
  `@oziScripts` / `@oziStyles`.
  - `data-ozi-alert="danger"`: Bootstrap's 8 colors (`primary`, `secondary`, `success`, `danger`, `warning`,
    `info`, `light`, `dark`); no value = `info`. The CSS targets the attribute, so the alert is styled before the JS
    runs.
  - Parts you write, as in Bootstrap: `.ozi-alert-title`, `.ozi-alert-link`, `.ozi-alert-icon`.
  - `data-ozi-alert-dismissible` adds the close button (labeled in the page language); a button of yours with
    `data-ozi-alert-close` also closes it. Closing fades out (`prefers-reduced-motion`: at once) and removes the
    alert. If focus was inside, it moves to the next focusable element.
  - Events `ozi:alert-close` (cancelable) and `ozi:alert-closed` (fired just before the alert leaves the page, so a
    listener on `document` gets it). API `OZI.behaviors.alert.close(el)`.
  - `role="alert"` on `danger`/`warning`, `role="status"` on the others; icons without a label get `aria-hidden`.
  - Look only by tokens `--ozi-alert-*`, in every theme: `bootstrap5` uses the `--bs-{color}-*-subtle` variables
    (and follows `data-bs-theme`); `tailwind` reads the app palette (`--color-red-50`…) from `@theme`.
- Manifest format 2: `"empty"` (the value of a bare attribute) also works on `enum` attributes.
- **`ozi-time`** (3.0, new, layers 1 to 3 of 4): a time field on a plain `<input type="text" data-ozi-time>`. Key `time`
  in `@oziScripts`/`@oziStyles` (it brings `time-engine` and `validate`).
  - The value is always `HH:MM` in 24 h (`HH:MM:SS` with `data-ozi-time-seconds`), whatever is typed: `830`, `1430`,
    `8:30`, `8h30`, `8.30`, `8:5` (08:05), `8pm`, `8:30 PM`. `el.value`, the form `name`, `wire:model` and
    `form.reset()` all see that value, with no hidden field. A `TIME` column value (`08:30:00`) shows as `08:30`;
    `08:30:15` without `-seconds` keeps its seconds and warns in development.
  - Typing first, no mask: the text is not touched while typing. The native `input`/`change` are held until the time
    is complete (4 digits, or a separator plus two minute digits), on Enter (before the form submits), on leaving the
    field and on paste; then `input` + `change` + `ozi:change` go out once. A `wire:model.live` only sees whole times.
  - ↑/↓ change the part under the cursor (hour ±1, minute ±1 or ±`data-ozi-time-step`), carrying over (`08:45` ↑
    with step 15 → `09:00`; `23:59` → `00:00`) and stopping at `data-ozi-time-min`/`-max`. On an empty field, the
    arrow puts the current time on the step. Tab leaves the field; `:` jumps to the minutes.
  - `-step` is in minutes, counted from `-min`. `-min` greater than `-max` (`22:00`–`06:00`) is a range that crosses
    midnight. Out of range or off the step, OZI does not correct the text: `ozi-validate` marks the field.
  - `ozi:change` detail `{ component, name, value, minutes, source }` (`minutes` since 00:00). API
    `OZI.components.time`: `init`, `get`, `getAll`, `value`, `clear`, `reload`, `destroy`, `inspect`.
  - Screen readers: a hidden instruction linked by `aria-describedby` (`data-ozi-time-hint-message` replaces it) and a
    hidden live region that speaks the value after the arrows ("08:00, minimum" at a limit). `inputmode="numeric"`,
    `autocomplete="off"` and a placeholder are added only when the app did not set them.
  - On a `type="time"` input it warns and does not mount (the browser controls that field).
  - **List of times** (layer 2), with `data-ozi-time-list`: a popover with the times from `-min` to `-max` by
    `-step` (every 30 minutes without it; in shift order across midnight), written the language's way (`8:30 AM` in
    en-US, `08:30` in pt-BR) while the value stays `HH:MM`. It opens on a click on the field and with Alt+↓;
    `data-ozi-time-list="button"` adds a clock at the end of the field (out of the Tab order). Entering by Tab does
    not open it. Typing still works while it is open (no filtering: the highlight moves to the nearest time); ↑/↓
    move in the list, PageUp/PageDown jump an hour, Enter picks **without submitting the form**, Esc closes only the
    list (inside a modal, a second Esc closes the modal). The current value is checked. Above 288 items the list is
    not built (development warning) and the field works without it. ARIA as in the autocomplete (combobox on the
    `<input>`, `aria-activedescendant`). Events `ozi:open`/`ozi:close`; API `open(el)`/`close(el)`.
  - **Blocked ranges**, `data-ozi-time-exclude="12:00-13:00, 15:00-15:30"` (start blocked, end free; may cross
    midnight): dimmed in the list (`aria-disabled`, skipped by the arrows), skipped by the field arrows, and a time
    typed inside one is marked by `ozi-validate` (rule `exclude`, `data-ozi-exclude-message`). Works without the list
    too. An invalid piece warns and is ignored.
  - **Durations** (layer 3), `data-ozi-time-duration`: `HH:MM` without the 24 h ceiling (`22030` → `220:30`, `44` →
    `44:00`); negatives only with `data-ozi-time-duration="signed"` (`-230` → `-02:30`). With digits only, the text is
    tidied on Enter or on leaving. `-min`/`-max` become durations; the arrows go past 24 h, ↑ always increases, they
    stop at the limits (and at zero without `signed`), and an empty field starts at `00:00`. `minutes` carries the
    sign. The list needs `-max`. `-exclude` and `-start` do not apply (warning). Laravel's `date_format:H:i` does not
    accept `44:00`: use a `regex`.
  - **Start and end** (layer 3): the end field points to the start, `data-ozi-time-start="name"` (same form) or `#id`.
    The end must come after the start, equal is an error (new `ozi-validate` rule `after`,
    `data-ozi-after-message`); changing the start checks the end again, without correcting it.
    `data-ozi-time-overnight` makes an earlier end the next day (`22:00`–`06:00`). An empty end starts at `00:00` (or
    `-min`) with the arrows. Its list only has times after the start, with the duration beside them: `09:30 (1 h 30 min)`.
  - **Total of the pair** (layer 3), `data-ozi-time-total="end-field"` on another element: a `<span>` shows it, an
    `<input readonly>` also submits it (and fires `input`/`change` for `wire:model`). Empty while a time is missing or
    wrong. Recompute on the server.
  - Look by tokens `--ozi-time-*` on top of the theme's global tokens.
- **`OZI.modules.timeEngine`** (3.0, new; key `time-engine`): the time engine with no DOM, for the app too:
  `parse('830')` → `{ valid, value: '08:30', minutes: 510 }`, `format`, `add('08:30', 45)`, `compare`, `inRange`,
  `onStep`, `complete`; for the list, `slots({ min, max, step })`, `parseRanges('12:00-13:00')` and
  `excluded(time, ranges)`; for durations, `{ duration: true, signed: true }` in `parse`/`format`/`add`, and
  `diff('22:00', '06:00', { overnight: true })` → `480`.
- **`OZI.helpers.popover(el, { field, box, upEl, onLost, onClosed })`** (3.0): the list opened next to a field, in the
  top layer (Popover API; without it, `position: absolute`): opens upwards when there is no room below, closes when
  the field leaves the view, follows resize and scroll while open. The select and the autocomplete had this code
  copied; both use the helper now, with the same behavior (the autocomplete now listens to resize/scroll only while
  its list is open, one update per frame, like the select). The `ozi-time` list uses it too.
- **`ozi-validate`**: an adapter may declare `check(el)` → `{ valid, rule, params, lang }`. The field stays native
  for the validate (required, format on an optional field, feedback, ARIA, messages) and the adapter's rules come
  after the browser's; `lang` is the plugin's text key, used before `common.{rule}`. New rules `format`, `range`,
  `step` and `exclude`, with `data-ozi-format-message`, `data-ozi-range-message`, `data-ozi-step-message`,
  `data-ozi-exclude-message` and the `common.*` keys in the three languages.
- Manifest format 2: attribute type `time` (`HH:MM` or `HH:MM:SS`); an invalid value warns and the default applies.
- **`oziConf()` warns when `plugins` is not a list** (development only, once, in the app's language). `plugins` is the list
  of what to load: an object (`plugins: { select: {…} }`) or a text loaded nothing, with no message. The warning shows the
  right list and where each plugin's settings go (`components`, `modules`, `behaviors`, `integrations`).

### Changed
- **The language follows your page** (3.0): the default of `lang` is now `'app'` (it was `'en'` outside Laravel). The first one
  that exists wins: the Laravel locale (with `@oziScripts`), `<html lang>`, the browser languages, `fallbackLang`. So a page
  with `<html lang="pt-BR">` and no `oziConf({ lang })` now speaks Portuguese. To keep the 2.x behavior: `oziConf({ lang: 'en' })`.
  - `pt` and `pt-PT` use `pt-BR`; `es-MX` uses `es`. With `oziConf({ lang: 'en-GB' })` the texts come from `en` and the time
    format follows the region. A dictionary you register for `en-GB` wins, and `en` fills what it lacks.
  - A `<html lang>` without a dictionary (`fr`) uses `fallbackLang` and says so once in the console, in development.
  - `OZI.inspect(el).lang` shows the language and where it came from. `OZI.conf.lang` is always the real language, never `'app'`.
- **The components follow your page, not the operating system** (3.0): the default of `themeMode` is now `'app'` (it was
  `'auto'`). A light page on a dark Windows used to show dark components; now they are light. To keep the 2.x behavior:
  `oziConf({ themeMode: 'auto' })`. A `data-ozi-theme="dark"` that your app writes on `<html>` still wins.
  - The same without JavaScript and before it runs: the dark of the operating system now needs `data-ozi-theme-mode="auto"` on
    `<html>` (`oziConf({ themeMode: 'auto' })` writes it, and it survives `wire:navigate`, as do `'light'` and `'dark'`). A theme
    of yours with `@media (prefers-color-scheme: dark)`: change `:root:not([data-ozi-theme="light"])` to
    `[data-ozi-theme-mode="auto"]:not([data-ozi-theme="light"])`.
  - `'app'` now also reads gradients and the element that covers the screen (apps that paint a wrapper instead of
    `<body>`), and the new `<body>` after `wire:navigate`. A background image cannot be read: set `'light'` or `'dark'`.
  - The color of the page wins over the `dark` class on `<html>`: Flux adds the class from the operating system, even when
    the layout is only light. The class decides when there is no color to read and while the background is changing.
  - `OZI.inspect(el)` no longer takes the theme attribute of `<html>` for a form field when `el` is outside any component.
- **Tailwind 4: your utility classes now win over the CSS of ozi-ui** (3.0). With the `tailwind` theme and Tailwind 4 on the
  page, the package CSS goes into the cascade layer `utilities.ozi`, so `class="py-6 rounded-none"` on a component works without
  `!important`. A class that had no effect before may start to have one. What you write in `@layer components` still loses.
  Three things always win: the red border of an invalid field, the color of its message and the room for the clock in
  `ozi-time`. `oziConf({ cssLayer: false })` and `config('ozi-ui.css_layer')` = `false` go back to the old behavior; the
  other themes and Tailwind 3 do not change.
- **Required fields are announced as required by screen readers before any error:** `ozi-validate` puts
  `aria-required="true"` on every field with `data-ozi-required` (for radios, on the `role="radiogroup"` around them; in
  `ozi-editor`, on the editing area) and keeps it after a Livewire update. An `aria-required` written by the app is not
  touched. Adapters may declare `control(el)`, the element that receives the focus.
- **`ozi-select`: the chosen option's text has enough contrast** (it was 3.3:1, now at least 4.5:1): the primary color
  mixed with 35% of the text color. New token `--ozi-option-selected-color`, shared with `ozi-time`; the check box of the
  multiple select stays in the primary color (`--ozi-select-check-bg`). In the `bootstrap5` dark theme `gray-700` is now
  inverted: plain options were almost unreadable (1.4:1).
- **More contrast fixes:** the counter of the multiple `ozi-select` uses the chosen option's colors (the themes no longer
  define `--ozi-select-count-bg` and `--ozi-select-count-color`; an app still can); in the `bootstrap5` dark theme
  `gray-200` is a background shade (secondary button, `ozi-auth` badge); in the `tailwind` dark theme the option under the
  mouse is highlighted again.
- **Error message text is darker** (`default` and `tailwind` themes; it was 3.8:1, below the 4.5:1 minimum). New token
  `--ozi-feedback-color`; without it, `--ozi-invalid-color` mixed with 20% of the text color. Border and icon are
  unchanged. In the `tailwind` classMap, `feedback` is now `text-red-600` (red-400 in the dark, through the theme's
  `overrides.css` and `dark.css`).
- **`ozi-validate`: a native `step` mismatch** (e.g. `<input type="number" min="0" step="5">` with 7) is now the
  `step` rule, "Use multiples of 5." (`data-ozi-step-message`), instead of the generic "Invalid value.".
- **The `toast` action is now `notify`** (3.x, rule "the name follows its owner"): `{ "type": "notify" }` draws an
  `ozi-notify` notice. `toast` still works as an alias with a development warning, and so do
  `registerHandler('toast', fn)` and a `toast` in `registerThemeAdapter()` (they serve both names); removed in 4.0.
  **The per-theme toasts are gone:** `ozi-actions` no longer looks for `UIToast`, `toastr` or `bootstrap.Toast`, and
  the `default`/`tailwind` `div.ozi-toast` (and its CSS in the `default` theme) is removed. If your app had `toastr`
  on the page and wants it back, one line: `OZI.modules.actions.registerHandler('notify', a => toastr[a.level || 'info'](a.message))`.
- **The package version comes from the git tag only** (3.x). `composer.json` no longer has a `"version"`
  field. Asset URLs (`?v=`) and `php artisan ozi:upgrade` read the installed version from Composer
  (`InstalledVersions`). Pre-releases (`3.0.0-alpha.1`, `-beta.N`, `-rc.N`) are understood, and a
  development branch shows the branch and commit (`3.x-dev.b18d7ba` in `?v=`).
- **`ozi-loader` is now `ozi-assets`** (3.x). `core/ozi-loader.js` → `core/ozi-assets.js`, `OZI.loader` →
  `OZI.assets`, console prefix `[OZI:assets]`. The "assets" family handles the library's own files; `ozi-load`
  (coming) handles app data. Only the manual path (`ozi.js`) uses it; `@oziScripts` is unaffected.
  `OZI.loader` and `window.OziLoader` still work as aliases and warn once each, in development only (same rule as
  OZI-W001). They are removed in 4.0. `core/ozi-loader.js` is no longer shipped: if you include it by hand, drop
  the tag (`ozi.js` loads `ozi-assets.js` itself).
- **ozi-toggle (3.x pilot):**
  - Close a section by default with the **`hidden`** attribute (opening removes it).
  - New **`data-ozi-toggle-slide`**: on its own it slides in 600 ms; with a value it is the duration in ms.
    `data-ozi-toggle-options="slide-time:N;"` still works with a warning.
  - **Keyboard:** a trigger that is not a `<button>` or `<a href>` gets `role="button"` and `tabindex="0"` and
    opens with Enter/Space.
  - **`prefers-reduced-motion`** turns the slide and the icon fade off.
  - **Events** now come from the trigger that was clicked, and `detail.id` is gone (use `detail.name`).
  - `window.OziToggle`, the `oziToggle*` functions and the `.ozi-toggle-d-none` class still work with a warning;
    they are removed in 4.0.

- **`ozi-loaddata` is now `ozi-load`** (3.x, first part of its port). Every 2.x name still works and warns once,
  in development only; the old names are removed in 4.0.
  - Plugin key `'load'` (`'loaddata'` still loads it, with a warning) and API `OZI.modules.load.send(options)`
    (`window.oziLoadData` is an alias).
  - Attributes `data-ozi-load-*` (`data-zld-*` and `data-ld-*` keep working). With the new names, on/off attributes
    turn on by **presence**; the old names keep the 2.x reading (`="true"`).
  - JavaScript options without `zld` (`url`, `destinyId`, `mode`, `modeMethod`, `json`, `files`…). Settings go in
    `oziConf({ modules: { load: { … } } })`.
  - State attributes `data-ozi-load-busy/-valid/-disabled/-show-errors`; CSS classes `.ozi-load-alert*`,
    `.ozi-load-progress*`, `.ozi-load-busy` (`.ozi-alert*` is now free for a future alert component).
  - Server action `{ type: 'load' }` (`'zld-load'` still works, with a warning).
  - **For your PHP code:** requests now send only the `X-OZI-Load: true` header (no `X-ZLD`), and JSON rows arrive
    as `ozi_json[i]` instead of `zldJson[i]`. During the migration, `oziConf({ modules: { load: { legacyNames: true } } })`
    keeps sending `zldJson[i]`. This also applies to `ozi-audio` recordings.
  - The collector loads as a declared dependency (`load-collector`), not injected by the plugin.
  - `data-zld-reload-script` and `data-zld-checkbox` are gone (they never had an effect).
  - `php artisan ozi:check --lint` points each `data-zld-*` in your views to its new name.

- **ozi-load behavior** (3.x, second part of its port):
  - **Events.** `ozi:load-start` fires before sending, after collection and validation. It is cancelable:
    `e.preventDefault()` stops the send. `e.detail.data` (the `FormData`) can be changed or replaced.
    `e.detail.wait(promise)` holds the send until the promise settles (`false` or a rejection cancels; no time limit),
    e.g. for an "Are you sure?" dialog. Every start ends in exactly one of `ozi:load-done`, `ozi:load-error`
    (`reason`: `http`, `network`, `parse`, `timeout`; with `status` and the server's `html`) or `ozi:load-cancel`
    (`reason`: `start`, `abort`, `replaced`).
  - **`OZI.modules.load.send()` always returns a Promise.** A canceled send resolves `{ ok: false, canceled: true, reason }`;
    pass `cancelReject: true` (or set `oziConf({ modules: { load: { 'cancel-reject': true } } })`) to reject with an
    `AbortError` instead. A send stopped before it starts (validation, busy button) resolves `ok: false` with no event.
  - **`signal`:** pass your own `AbortController`'s signal to cancel a send (`reason: 'abort'`).
  - **`data-ozi-load-cancel-message`** shows a message in the target when a send is canceled (default: nothing).
  - **`GET` sends the collected fields in the query string** (in 2.x they were dropped). Files cannot go in a URL
    and warn; the CSRF token never goes in a URL.
  - **Timeout:** 30 s by default (`data-ozi-load-timeout="ms"`, `0` turns it off, site default
    `oziConf({ modules: { load: { timeout } } })`). A timeout ends in `ozi:load-error` with `reason: 'timeout'`.
  - **The `#logErrorLaravelOzi` iframe is no longer filled.** Listen to `ozi:load-error` and show `e.detail.html` in
    an `<iframe sandbox>` through `srcdoc` (never `innerHTML`).
  - Interactive validation debounces per field, and the progress bar stays on until the last running send ends.
  - Site-wide settings for multi-word attributes (`mode-method`, `form-busy`…) now apply; before, only one-word
    keys did.
  - **CSRF without the meta tag:** when the layout has no `<meta name="csrf-token">` (common in Livewire apps),
    same-origin sends use Laravel's `XSRF-TOKEN` cookie in the `X-XSRF-TOKEN` header. On Laravel 10–12 every POST
    from such a layout used to fail with 419. The meta tag still wins when present. `mode: 'page'` (a real `<form>`,
    which cannot carry headers) still needs the meta or `@csrf` in the collected group, and warns in development.
  - **`php artisan ozi:check --lint` (and so `ozi:upgrade`) points to 2.x `ozi-load` names in your app code**
    (`app/`, `routes/`, `resources/`): `'zld-load'` → `'load'`, `X-ZLD`/`HTTP_X_ZLD` → `X-OZI-Load`/`HTTP_X_OZI_LOAD`,
    `zldJson` → `ozi_json` (OZI-W005). It only reports file and line; it never edits your code. The `X-ZLD` one
    matters most: ozi-load no longer sends that header, so code that checks it stops recognizing OZI requests silently.

- **ozi-validate** (3.x, first part of its port):
  - **`data-ozi-required` turns on by presence, on every field.** In 2.x an empty value (`data-ozi-required` or
    `=""`) made ozi-select and ozi-autocomplete required but **not** ozi-editor or a plain field. In 3.0 it is
    required everywhere; write `="false"` to turn it off. **Check plain fields and editors that had the empty
    attribute**: they become required. The `ozi:check --lint` warning OZI-W004 ("empty is ambiguous") is gone.
  - Components answer "is this field required?" themselves (the adapter's `isRequired(el)`); new
    `OZI.modules.validate.isRequired(el)`.
  - `data-zld-required-message` is gone; use `data-ozi-required-message`.
  - Adapters always receive the `Element` (the jQuery bridge is gone).
  - `window.OziValidate` and `window.oziValidateContainer` still work and warn once; removed in 4.0.
  - `ozi:validate-broken`/`-ready` carry `value: null`, like every `ozi:*` event.
  - The validate CSS always loads with it, and `@oziStyles([...])` now includes the CSS of the dependencies too
    (`@oziStyles(['select'])` brings the validate and load CSS), like `@oziScripts`.
  - Setting: `oziConf({ modules: { validate: { interactiveValidation: false } } })` (the `loaddata` key warns).

- **ozi-validate behavior** (3.x, second part of its port):
  - **The format is checked whenever a field is filled, optional fields too**, through the browser's `el.validity`
    (`type="email"`/`url`/`number`, `pattern`, `min`/`max`, `step`; `minlength`/`maxlength` also for values that came
    from the server). **A form that used to pass can now be blocked** (e.g. an optional email field with `joao@`).
    Email follows the browser and Laravel's `email` rule (`joao@company` passes; 2.x required a dot). A correct
    optional field stays neutral; green is for required fields.
  - **One message per rule**, with parameters (`common.minlength`: "At least {min} characters."…), and
    `data-ozi-{rule}-message` per field (`-email-`, `-minlength-`, `-pattern-`, `-match-`…). Order: the rule's own
    message → `data-ozi-required-message` → the rule's language key.
  - **Accessibility:** `aria-invalid` and `aria-describedby` on invalid fields. If a field has no feedback element
    next to it, the validate creates one, so the message always reaches the screen and screen readers.
  - **Server errors:** print `data-ozi-error="{{ $message }}"` (e.g. inside `@error`) and the field shows as invalid
    with that message until the user changes it, on any field (inside a `data-ozi-validate` container or not). It
    does not block resubmitting. With Livewire, the error comes back after each morph.
  - Validation while typing also listens to components (`ozi:change`).
  - **`data-ozi-match="password"`** (or `#id`): the value must equal the other field. It is where Laravel's
    `confirmed` rule maps.
  - **`OZI.modules.validate.reset(scope)`** clears the validation state of a whole form or container;
    `data-ozi-load-form-clear` calls it.

- **ozi-check** (3.x, first part of its port):
  - **The event is now `ozi:change`**, the same as the other components. `ozi:check-change` is no longer fired:
    a listener on the old name goes silent, and `php artisan ozi:check --lint` points it out in your views and
    `resources/js`.
  - `detail.group` is gone: the group is `detail.name`.
  - A comma list only on `data-ozi-check-switch`. `data-ozi-check-group="a,b"` or `data-ozi-check-item="a,b"` warns
    in development and the element is left out of every group (in 2.x it silently matched nothing).
  - `window.OziCheck` still works with a warning; `window.oziCheckInitFetched` is gone (use
    `OZI.components.check.refresh()`).
- **ozi-check behavior** (3.x, second part of its port):
  - **`detail.value` is the list of checked items' `value`s** (what the form sends: enabled items only; a group
    turned off by its switch is `[]`). `checked`, `enabled` and `level` stay.
  - **The event comes from the element that changed** (the item, the "check all" box or the switch), one per click.
    From the API, it comes from the group's "check all" box, else its first item.
  - **Livewire:** put `wire:model` on the checkboxes. Every box the check changes by JS ("check all", levels, the
    limit) gets native `input` and `change` events, so Livewire follows.
  - **Groups are scoped:** the nearest `data-ozi-check-scope` container, else the `<form>`, else the page. The same
    group name in two forms or two modals no longer mixes. **This can change pages that relied on a group spanning
    two forms.**
  - **Several levels:** a checkbox can be the "check all" of one group and an item of the group above
    (`data-ozi-check-group="sudeste" data-ozi-check-item="brasil"`). Checking goes down; changing an item goes up,
    updating `indeterminate`.
  - **`data-ozi-check-min` / `data-ozi-check-max`** on the container around the items (`<fieldset>`):
    `ozi-validate` blocks the submit below the minimum and marks the container (message right after it;
    `data-ozi-check-min-message`, else `data-ozi-required-message`, else "Check at least {min}."). At the maximum,
    the unchecked items are disabled; "check all" fills up to the limit and, when full, unchecks all.
    `data-ozi-required` on the container means at least 1. A group turned off by its switch never blocks.
  - Without a switch, the check no longer re-enables items your app disabled.
- **ozi-search behavior** (3.x, second part of its port):
  - **With `data-ozi-search-words`, every word must be in the item** (any order): `rio sul` shows Rio Grande do Sul,
    not Rio de Janeiro. `data-ozi-search-match="any"` brings back the 2.x behavior (any word).
  - **Accents and case are ignored:** `sao` finds "São Paulo"; the highlight marks the text as it is on the page.
  - **`data-ozi-search-container="#list"`** limits the items, groups and `setItems()` to that container, so two lists
    with the same class no longer mix. A selector that finds nothing warns and the search does nothing.
  - **Messages:** an element with `data-ozi-search-status="{field name or id}"` shows "Type at least {min}
    characters." and "No results.", with `role="status"` and `aria-live="polite"`.
  - **`setItems()` with columns:** an item as an array (or `{ cols: [...] }`) becomes a row with one `<div>` per
    column (`data-ozi-search-row-class`, `data-ozi-search-col-class`); text always as text. With a selector that is
    not a plain class, `setItems()` warns instead of doing nothing silently.
- **ozi-check / ozi-search, demos and benches** (3.x, third part of their port):
  - **Server errors on the check group:** put `data-ozi-error="{{ $message }}"` on the group's container (inside
    `@error`); the server's message shows until the user changes an item of the group.
  - **ozi-search after a Livewire morph** (or new HTML from `ozi-load`): the list came back unfiltered and without the
    highlight. Fields with a typed term now filter again.
  - Each plugin ships its own `CHANGELOG.md` (`components/ozi-check/`, `components/ozi-search/`), with the 2.x history.
- **ozi-suggest** (3.x, first part of its port), the shared search module of the select and the autocomplete:
  - **Remote search goes through `ozi-load`:** one `fetch` in the whole library. CSRF only to the same origin,
    timeout, the `X-OZI-Load` header and the response `actions` come from the load; `ozi:load-*` events fire from the
    component (`config.trigger`), without the global progress bar.
  - **`createRemoteSearcher(config).fetch(term)` returns `{ options, hasMore, page }`** (it returned the array), or
    `null` when a newer search replaced it. `abort()` resolves the pending search with `null`.
  - `window.OziSuggest` still works with a warning.
  - **Pagination:** every request sends `page` (rename it with `config.pageParam`). The response may be
    `{ options, hasMore }`, Laravel's `->paginate()` / `->simplePaginate()` (list in `data`, more pages while
    `next_page_url` is set) or the same inside a paginated API Resource (`links.next`); a boolean `hasMore` always
    wins, and a plain array means no pagination. **`more()`** fetches the next page of the last term and returns only
    that page; calling it again before the answer returns the same promise; a new search wins (`more()` resolves
    `null`); a failed page does not advance and keeps `hasMore: true`.
  - **Per-term cache** (memory, per searcher, the 50 most recent terms, with their pages): a stored term answers at
    once, without the debounce or a request. Errors are not stored. `clear()` empties it; `config.cache: false` turns
    it off.
- **`OZI.modules.load.send()`** takes `fields` (plain `{ name: value }` fields, in the body or in the `GET` query
  string) and `progress: false` (no global bar; events still fire).
- **Fix: `OZI.helpers.normalize()`** removed the characters `0`, `3`, `6` and `f` and kept the accents (a broken
  character class since 2.0.0). It now removes only the accents: `'Ação Ufo 2036'` → `'acao ufo 2036'`.
- **OZI-W001 no longer flags the validate's shared attributes** (`data-ozi-error`, `data-ozi-match`,
  `data-ozi-{rule}-message`): they were missing from the browser's list of known attributes, so every page that used
  them got a false "unknown attribute" warning in development.
- **ozi-validate**, for components like the check container (generic, no plugin names inside): an adapter can
  declare `selector` (extra elements to validate) and `key(el)` (the field name in `invalidFields`); while typing, the
  adapter element above a changed field is revalidated too.
- **ozi-search** (3.x, first part of its port):
  - `data-ozi-search-words` and `data-ozi-search-no-filter` turn on by **presence**; `="false"` turns them off
    (`="true"` still works).
  - `data-ozi-search-multi` is gone: use `data-ozi-search-words` (the OZI-W001 warning suggests it).
  - `data-ozi-search-min` and `data-ozi-search-pagination` come from the manifest: an invalid value warns in
    development and uses the default (0 and 10), and a site-wide default works
    (`oziConf({ components: { search: { min: 2 } } })`).
  - `ozi:search-filtered` no longer carries `detail.query`: the term is `detail.value`. `ozi:check --lint` points
    out `detail.query` in files that listen to the event.
  - `window.OziSearch` still works with a warning. The API takes an element or a selector, no longer a jQuery
    object.
- **ozi-select** (3.x, first part of its port: structure and names):
  - **Without `data-ozi-select-submit-mode`, only the value is sent** (`customer`). In 2.x the default was
    `value-label` (`customer`, `customer_label`, `customer_subLabel`…): add `data-ozi-select-submit-mode="value-label"`
    if your server reads those fields.
  - **The `legacy` submit mode is gone**, with `data-ozi-select-submit-fields` (`customer[0][id]`…). OZI-W001 says
    it was removed, and `submit-mode="legacy"` warns as an invalid value and sends the value only.
  - **Remote search attributes:** `data-ozi-select-zld-*` → `data-ozi-select-load-*` (`-url`, `-method`, `-param`,
    `-item-name`, `-min`, `-delay`). The old names still work and warn once each, in development only.
  - **Required uses the common attributes** `data-ozi-required` (no value = required, `="false"` = optional) and
    `data-ozi-required-message`. `data-ozi-select-required` and `data-ozi-select-required-message` still work with a
    warning. The select no longer copies `data-ozi-required` onto its root: `ozi-validate` asks the select.
  - On/off attributes (`-multiple`, `-multiple-group`, `-multiple-count`, `-creatable`, `-disabled`, `-log`) turn on
    by presence; `="false"` turns them off. Settings come from the manifest, so an invalid value warns in development
    and uses the default, and a site-wide default works (`oziConf({ components: { select: { 'image-dimension': '32px' } } })`).
    `pluginConf.select.imageDimension` still works with a warning.
  - The internal search field has no `name`: the typed text is no longer sent with the form (`<key>_select_search`).
  - **`data-ozi-select-log`** records `init`, `destroy` (with the caller) and each remote search in the
    `OZI.inspect()` history instead of the console; `data-ozi-select-zld-log` turns on the same.
  - `window.OziSelect` still works with a warning. `OZI.components.select.observe()` does nothing and warns: new
    content is mounted by `OZI.hooks.afterRender`.
- **ozi-select** (3.x, second part: remote search):
  - **Remote search goes through `ozi-suggest`/`ozi-load`:** CSRF only to the same origin, timeout, `X-OZI-Load`,
    the response `actions` and `ozi:load-*` events from the select's root.
  - **The server's result is shown as it came**, without filtering it again by the option text: a person found by a
    document number now appears.
  - **Pages:** scrolling to the end of the list loads the next page ("Loading more..."); a short page loads the next
    one on its own. The response may be `{ options, hasMore }`, Laravel's `->paginate()`/`->simplePaginate()` or a
    paginated API Resource. New `data-ozi-select-load-page-param` (default `page`) and `data-ozi-select-load-cache`
    (on by default; `="false"` turns the per-term cache off).
  - **`data-ozi-select-load-item-name` now works** (in 2.x it was read and did nothing): a form field `name` (another
    select works too) or a fixed `key:value`, sent with the term. Changing the value makes a new search.
  - **`setOptions()` removes from the selection what left the list** and fires `ozi:change` with `source: 'api'` when
    the value changed (a cascade no longer keeps a city of the previous state). It also empties the search cache. A
    search result still never changes the selection.
- **ozi-select** (3.x, third part: form control and Livewire):
  - **The select root behaves like a form field:** `el.value` reads and writes the value (single: a string or
    `null`; multiple: an array), and a user's choice fires `input` and `change` on the root with the value in
    `detail`. So **`wire:model` goes directly on `<div data-ozi-select>`** (Livewire 3 and 4); Alpine's `x-model` and
    plain JS work the same way. A value written before the select mounts becomes its initial value.
  - **`data-ozi-livewire-options="property"`** replaces the list whenever that Livewire property changes, then
    applies the `wire:model` value again (what left the list is cleared), whichever arrives first.
  - **Removed for the select:** the `select-plugin` integration file (asking for it in `@oziScripts` warns, OZI-W002)
    and the 2.x Livewire modes `data-ozi-livewire-model`, `-native`, `-value`, `-options-event`, `-text-model` and
    `-defer`, which now warn. `data-ozi-livewire-call` and `data-ozi-select-footer-call` stay. Other components keep
    the old modes until their own port.
  - `@oziScripts(['livewire'])` still loads the select.
- **ozi-select** (3.x, fourth part: interface and accessibility):
  - **Sizes follow the new `--ozi-rem` token** (`1rem` in every theme's `tokens.css`). An app whose root font size is
    not 16px (Bootstrap 3 sets `html { font-size: 10px }`) fixes the select with `:root { --ozi-rem: 16px; }`.
  - **Theme tokens now reach the select:** `--ozi-select-border`, `-border-focus`, `-padding`, `-dropdown-shadow`,
    `-option-selected-bg`, `-option-selected-color`, `-option-hover-bg` and `-tag-color` (the select used to read
    other names, so a theme's border color never applied). New size tokens: `--ozi-select-font-size`,
    `-control-padding`, `-option-padding`, `-dropdown-border`, `-tag-font-size`.
  - The list **opens upwards** when there is no room below; **Backspace** removes the last tag (multiple mode, empty
    search); several **footer buttons** sit side by side.
  - **`data-ozi-select-template="#tpl"`** draws each list row from an app `<template>`: data goes in as text
    (`data-field`) and only safe attributes (`data-field-attr`: `src`, `href`, `title`, `alt`; URLs relative,
    `http(s)` or `data:image`).
  - **Accessibility:** multi-select announced, the error message as the field description, required state, name from
    `<label for>` (which now focuses the select) or `aria-label`, named groups, "no options" announced; no transitions
    with `prefers-reduced-motion`.
  - **Public parts** in the manifest: `root`, `control`, `dropdown`, `search`, `option`, `tag`, `footer`, `feedback`.
    Other `.ozi-select-*` classes are internal and may change.
- **ozi-autocomplete** (3.x, first part of its port: structure and names):
  - **Remote search attributes:** `data-ozi-autocomplete-zld-*` → `data-ozi-autocomplete-load-*` (`-url`, `-method`,
    `-param`, `-min`, `-delay`). The old names still work with a warning; when both are present, the new one wins.
  - **Required uses the common attributes** of `ozi-validate`: `data-ozi-required` and `data-ozi-required-message`.
    `data-ozi-autocomplete-required` and `-required-message` still work with a warning. The autocomplete no longer
    writes `data-ozi-required="true"` onto the input: `ozi-validate` asks the autocomplete.
  - Settings come from the manifest: an invalid value warns and uses the default, and a site-wide default works
    (`oziConf({ components: { autocomplete: { 'load-delay': 500 } } })`).
  - **`data-ozi-autocomplete-log`** records `init`, `destroy` (with the caller) and each remote search in the
    `OZI.inspect()` history instead of the console; `data-ozi-autocomplete-zld-log` turns on the same.
  - A second autocomplete with a key already in use on the page now **warns** (in 2.x it silently did not mount).
    An invalid options JSON warns too.
  - `window.OziAutocomplete` still works with a warning and is now the whole API (`OZI.components.autocomplete`).
  - **`window.oziAutocompleteInitFetched` is gone** (deprecated in 2.x): new content is mounted by
    `OZI.hooks.afterRender`, or call `OZI.components.autocomplete.init(root)`.
- **ozi-autocomplete** (3.x, second part: remote search):
  - **Remote search goes through `ozi-suggest`/`ozi-load`:** CSRF only to the same origin, timeout, `X-OZI-Load`,
    the response `actions` and `ozi:load-*` events from the `<input>`.
  - **The server's result is shown as it came**, without filtering it again by the option text.
  - **Pages:** scrolling to the end of the list loads the next page ("Loading more..."); a short page loads the next
    one on its own. New `data-ozi-autocomplete-load-page-param` (default `page`) and `data-ozi-autocomplete-load-cache`
    (on by default; `="false"` turns the per-term cache off), named as in the select.
  - **New `data-ozi-autocomplete-load-item-name`:** a form field `name` (another autocomplete or select works too) or a
    fixed `key:value`, sent with the term. Changing the value makes a new search.
  - **`setOptions()` keeps the choice when its value is still in the new list**; otherwise it clears the field and
    fires `ozi:change` with `source: 'api'` (in 2.x it always cleared, without an event). It also empties the search
    cache.
- **ozi-autocomplete** (3.x, third part: form control and Livewire):
  - **`wire:model` goes directly on `<input data-ozi-autocomplete>`.** The input's **`el.value` is now the option
    value** (`"2"`, not the label `"Two"`), and `input`/`change` fire with it when it changes. Read the typed text
    through the native `value` or the option's label (`OZI.components.autocomplete.item(k).label`).
  - **Typing no longer reaches listeners on the field:** the native `input`/`change` of each keystroke are held back,
    so `wire:model` does not get `null` on every key. Editing the label of a chosen option clears the choice and now
    fires `ozi:change` (it used to be silent).
  - **New `data-ozi-autocomplete-free`:** with no matching option, the typed text is the value and the field is not
    cleared on leaving.
  - **`unique` goes through `ozi-validate`:** a repeated value stays, the field is invalid with the message in its
    feedback (`aria-invalid`, `aria-describedby`) and submitting is blocked until fixed. **The toast and the
    `ozi:unique-invalid` event are gone.**
  - **The `autocomplete-plugin` integration file is gone** (`@oziScripts` warns). The 2.x Livewire modes
    (`data-ozi-livewire-model`, `-text-model`…) warn; use `data-ozi-livewire-options="property"` for the list.
    `data-ozi-livewire-call` stays.
- **ozi-autocomplete** (3.x, fourth part: interface and accessibility):
  - **Combobox ARIA** on the input (`role`, `aria-expanded`, `aria-controls`, `aria-activedescendant` on the
    option under the arrow keys, `aria-required`); the list is a `listbox`. **Options are `<div role="option">`**
    (they were `<button>`s, reachable with Tab). `autocomplete="off"` unless the app set it; `destroy()` gives the
    input back the attributes it had.
  - **The typed term is highlighted** in each option label: `<mark class="ozi-autocomplete-mark">` (bold by default,
    `--ozi-autocomplete-mark-*` tokens), accent-insensitive, always on.
  - **Opens upwards** when there is no room below and more room above (`.is-drop-up` on the dropdown), recalculated
    on resize and scroll.
  - Sizes follow `--ozi-rem`; `prefers-reduced-motion` turns the option transition off; 6 public CSS parts in the
    manifest (`control`, `dropdown`, `option`, `empty`, `mark`, `feedback`), the other classes are internal.
- **New `OZI.helpers.highlight(el, terms, { className })` / `unhighlight(el)`:** one shared term highlight (used by
  ozi-search and ozi-autocomplete). Builds `<mark data-ozi-mark>` from text nodes (never HTML), accent- and
  case-insensitive, longest term first; skips script/style/textarea and any existing `<mark>`. The `data-ozi-mark`
  attribute is known to the attribute checker (no OZI-W001 when a Livewire re-render scans an open list).
- **Livewire `wire:navigate`:** the remaining integration files (`audio-plugin`, `auth-plugin`, `editor-plugin`,
  `search-plugin`) no longer register a second time on each navigation (the console showed
  `registerPlugin: "audio" já registrado` after every `wire:navigate`).
- **ozi-audio** (3.x, first part of its port: structure and names):
  - Defaults come from the manifest (`pluginConf.audio` uses the attribute names). Volume and speed are on by
    default; `="false"` turns them off.
  - An invalid mode, or a player without `data-ozi-audio-url`, warns once in development.
  - `data-ozi-audio-log` records the widget's lifecycle in the `OZI.inspect()` history instead of the console.
  - Instances live in the core registry (one per element): `get()` takes the `id`, the element or a selector, and
    an element removed without `destroy()` is destroyed on the next `init()`.
  - Icons only through `OZI.helpers.icon` (the plugin's own SVG fetch is gone). `setIconBase()` warns and is removed
    in 4.0; set `oziConf({ core: { urlBase } })` instead.
  - `window.OziAudio` still works as an alias and warns once (removed in 4.0); `refresh()` warns and calls
    `init()`. The `clarity` skin now uses `OZI.components.audio`.
- **ozi-auth** (3.x, first part of its port: structure, names and a single rules engine):
  - **One engine:** the rules come from `ozi-password-rules` (`OZI.modules.passwordRules`, a declared dependency); the
    engine embedded in `ozi-auth` is gone. With an empty password, "no spaces" no longer shows as met.
  - **Configuration through the core:** attribute → `oziConf({ components: { auth: { 'pass-min', 'pass-max', 'user-min' } } })`
    → manifest default (12 / 64 / 4). The `pluginConf.auth` block left the core's `ozi-conf`; the 2.x keys
    `passMin`, `passMax` and `userCaracter` still work and warn in development.
  - **`data-ozi-auth-user-min`** replaces `data-ozi-auth-user-caracter` (the old name still works and warns; removed in 4.0).
    `ozi-password-rules` takes `userMin` and returns `userMin` (`userCaracter` warns as a parameter and is no longer
    in the result).
  - **Breaking:** `integrations/plugins/ozi-auth.plugin.js` is gone (it called `auth.get()`, which does not exist); the
    `auth-plugin` key in `@oziScripts` warns (OZI-W002, removed in 3.0) and the `livewire` group brings `auth`.
    The fields are native inputs, so `wire:model` works on them; "can save?" is `detail.access` of `ozi:auth-change`.
  - `window.OziAuth`, `window.oziAuth`, `window.oziAuthInit`, `window.oziAuthInitFetched`, `window.OziPasswordRules` and
    `window.oziPasswordRules` still work and warn once each (removed in 4.0). `evaluate()` returns the rule result.
- **ozi-auth** (3.x, second part: behavior):
  - **The username rule is visible:** with a `data-ozi-auth-user` field, "Username: at least N characters" is the first
    item of the list, and in dropdown mode the username field gets its own dropdown. The field gets valid/invalid like
    the e-mail. Before, the button stayed disabled without saying why.
  - **Breaking:** `ozi:auth-ready` fires only when the form turns valid (and once on init if it starts valid), not on
    every keystroke. `ozi:auth-broken` also fires when it turns invalid; `detail.submit` tells the two apart (`false`
    on the turn, `true` when submission is blocked, as before).
  - **New `data-ozi-auth-optional`** on the password field (profile forms): an empty password and confirmation mean
    "keep the current one". Their rules do not block, the items stay neutral and the summary says to leave it blank
    (`result.passKept`). Typing in either turns every rule back on.
  - **New `data-ozi-auth-generate`** on the password field: a button that generates a strong password with
    `crypto.getRandomValues` (16 characters, or the attribute's value, within the min/max), meeting the rules and
    without look-alike characters. It fills the password and the confirmation, shows both, fires native
    `input`/`change` (`wire:model` gets it) and `ozi:auth-generate` (`detail.length`; the password is never in an
    event). Fields without `autocomplete` get `new-password`. Also `OZI.components.auth.generate(form)` and
    `OZI.modules.passwordRules.generate(params)`.
  - **Strength meter:** `result.strength` is `null`, `'weak'` (a rule is missing), `'medium'` (all rules met) or
    `'strong'` (all met and 4+ characters above the minimum), always in `ozi:auth-change`. No common-password
    dictionary. **New `data-ozi-auth-meter`** on the password field shows a bar below it.
- **ozi-auth** (3.x, third part: interface and accessibility):
  - **Breaking:** every password field gets the show/hide button, even without `data-ozi-auth-class`;
    `data-ozi-auth-toggle="false"` turns it off. The button is now in the Tab order (no `tabindex="-1"`), has
    `aria-controls` (the field gets an id if it has none) and its label switches between "show" and "hide". A mouse
    click returns focus to the field; from the keyboard it stays on the button. Without icon classes it shows SVG icons.
  - **Breaking:** the generate button is an icon only (`aria-label` and `title` "Gerar senha").
  - The plugin ships its own SVG icons (`eye`, `eye-off`, `dice-multiple`, from MDI) through `OZI.helpers.icon`.
  - **Caps Lock warning:** while the password or the confirmation has focus and Caps Lock is on, a polite live message
    appears below the field.
  - **Screen readers:** the fields point to the rules, the summary, the meter and the Caps Lock message with
    `aria-describedby`; each rule says whether it is met; a hidden live region reads a short summary ("3 rules missing",
    and the strength if the meter is on) 1 s after the last keystroke. Init and the API stay silent.
  - The dropdown counter has the new class `ozi-auth-count` beside `ozi-badge-count`; `ozi-badge-count` is removed in 4.0.
  - Sizes follow `--ozi-rem`; visible keyboard focus; `prefers-reduced-motion` turns transitions off; 11 public parts
    in the manifest. `destroy()` removes the ARIA attributes the plugin added.
- **ozi-auth** (3.x, fourth part: demo and benches; the port is complete):
  - **Livewire without `wire:ignore`:** after a Livewire response, the morph used to wipe everything ozi-auth adds
    (buttons, rule list, dropdowns, meter, ARIA), drop the field's focus and leave the **submit button enabled**. This
    came from 2.x. Now ozi-auth notices it after each response and rebuilds silently: no `ozi:init`/`ozi:destroy`, no
    repeated `ready`/`broken`, focus and caret back in the field, show/hide kept, submit button locked again. Works with
    deferred `wire:model` and `.live`, `@error`, `reset()`, and with fields the server adds. You can drop the
    `wire:ignore` around auth fields.
  - **A form without an e-mail field no longer stays locked** (password change, reset by link): without
    `data-ozi-auth-mail` there is no e-mail rule, like the username since 4.1.2. With the field, it stays required.
    `OZI.modules.passwordRules.run()` without `mail` has no e-mail rule; `mail: ''` still fails.
  - `init`/`destroy`/`evaluate`/`generate` accept an `id` (else a CSS selector). A scope that does not exist does nothing:
    before, `destroy('missing')` turned off every form on the page.
  - A field with a dropdown and buttons no longer leaves the buttons detached outside Bootstrap. The `default` theme
    no longer ships `.ozi-auth-rules`, `.ozi-auth-rule*` and `.ozi-auth-dropdown`, which the plugin never used.
- **ozi-editor** (3.x, first part of its port: structure and names):
  - **The `<textarea>` is the field.** `el.value` reads and changes the editor content (a change goes through the
    sanitizer), and each user edit fires `input`/`change` on the textarea, so `wire:model` goes straight on it.
    **Breaking:** `integrations/plugins/ozi-editor.plugin.js` is gone (`editor-plugin` in `@oziScripts` is a removed
    name; the `livewire` group loads the editor itself). After loading content, the textarea holds what the editor
    shows, already sanitized (in 2.x it kept the raw HTML until the first keystroke).
  - **One instance per element:** a repeated key now mounts on every textarea (in 2.x the second one did not mount);
    inside the same `<form>` it warns in development. `get('key')` returns the first one, `getAll('key')` all of them.
  - **Site settings** go in `oziConf({ components: { editor: { theme, tools, uicolor, themes } } })`. In 3.x the old
    `OZI.conf.components.editor` path no longer existed, so custom toolbar themes and the default theme were ignored
    since the cut. `defaultTheme`/`defaultTools` still work and warn.
  - On/off attributes (`-counter`, `-disabled`, `-required`, `-log`) turn on by **presence**; `="false"` turns them off.
    An unknown `data-ozi-editor-sanitize` warns in development and uses `default`.
  - Required: `data-ozi-editor-required` or `data-ozi-required` (empty turns it on, `"false"` off). The editor no longer
    adds `data-ozi-required="true"` to the textarea.
  - `ozi:editor-sanitized`: `detail.value` is now the field value, like every other event; the HTML that went into the
    sanitizer is in `detail.input`. `ozi:destroy` carries the value (it was `null`).
  - `data-ozi-editor-log` records in the `OZI.inspect()` history instead of the console.
  - The Markdown converter is `OZI.components.editor.md.toHtml(md)` / `.fromHtml(html)`. `window.OziEditor`,
    `window.OziEditorMd` and `window.OziEditorSanitize` still work and warn once; they are removed in 4.0.
- **ozi-editor** (3.x, second part: command engine and API):
  - New `OZI.components.editor.insert(ref, html)`: inserts at the cursor; with no cursor, at the end; with a
    selection, right after it (the selected text stays). It goes through the editor's sanitizer, can be undone with
    the browser's undo, fires `ozi:change` with `source: 'api'` and gives focus back to the caller (e.g. a button
    outside the editor). Returns `false` with no instance, when disabled, or when nothing is left after sanitizing.
  - New `getSelection(ref)`: `{ text, html, collapsed }` of the selection in the editor, or of the last one when focus
    has left; `null` when there is none. `html` is sanitized.
  - New `registerCommandEngine({ exec, state })`: every formatting command goes through one engine, native
    (`document.execCommand`) by default. A registered engine applies to all editors and may be partial: returning
    `undefined` falls back to native. If it throws, the editor warns and uses native; `null` restores native.
- **ozi-audio** (3.x, fifth part: demo and benches; the port is complete):
  - A `player` without `data-ozi-audio-url` that gets its value right after mounting (`wire:model`, `el.value`) no
    longer warns; the development warning only fires if the player still has no audio and no value after loading.
  - The `clarity` skin now decorates widgets that arrive later (`ozi-load`, `wire:navigate`) even when its hook runs
    before `component:audio` mounts them, and scans on `OZI.ready` itself. Without `ozi-audio` on the page it warns
    once in development instead of calling `console.warn` on every scan.
- **ozi-audio** (3.x, fourth part: interface and accessibility):
  - **The timeline and the volume are keyboard sliders** (`role="slider"`; the `progressbar` role is gone). Timeline:
    arrows ±5 s, PageUp/PageDown ±30 s, Home/End, `aria-valuetext` like "1:23 de 4:05". Volume: arrows ±10%, Home/End.
    Without audio both leave the Tab order (`aria-disabled`).
  - The mute button has `aria-pressed`, the speed button announces the current rate, the status is `aria-live`, and
    the volume block is a labelled group (new keys `audio.seek`, `audio.volumeLevel`, `audio.mute`, `audio.timeOf`).
  - Sizes follow `--ozi-rem`; visible keyboard focus; `prefers-reduced-motion` turns the bar transitions off; 11 public
    CSS parts in the manifest (the class names keep their `.ozi-audio__*` form).
- **ozi-audio** (3.x, third part: form control and Livewire):
  - **The value is the text the server answers when saving** (`{ "value": "audios/123.webm" }`, or `{ value, url }` when
    the address that plays is another one). **Breaking:** recording and discarding no longer change the value nor fire
    `ozi:change` (only a saved value counts), and `ozi:change` no longer carries `file`/`duration` (the file is still in
    `ozi:audio-recorded`). In `player` and `full`, `data-ozi-audio-url` is the initial value, and setting the value
    loads that audio. An ok response without `value` saves, keeps the value and warns in development.
  - **The root is a form field through the core:** `el.value` and `input`/`change` on user changes, so
    `wire:model` works directly on the `<div>`; new API `value(ref, v?)`. **Breaking:** the
    `integrations/plugins/ozi-audio.plugin.js` file is gone; the `audio-plugin` key in `@oziScripts` warns (OZI-W002,
    removed in 3.0) and the `livewire` group now brings `audio`.
  - **Submitting while recording is blocked** by ozi-validate (required or not), with "Pare a gravação antes de enviar"
    below the widget (`audio.stopBeforeSubmit`, with ARIA); stopping clears it. New `data-ozi-audio-required` and
    `data-ozi-audio-required-message` (the generic `data-ozi-required` works too). **Breaking:** the validate
    collection sends the value (text), no longer the `File`.
  - The `clarity` Conclude button sends as a user action, so the saved value reaches `wire:model`.
- **ozi-audio** (3.x, second part: behavior):
  - **One message per cause** when recording fails: permission denied, no microphone, recording not supported in
    this browser, error stopping (new keys `audio.micDenied`, `micNotFound`, `recorderUnsupported`, `stopError`);
    anything else, such as a microphone in use by another program, shows `audio.micUnavailable`.
    `ozi:audio-record-error` gets `detail.reason` (`'denied' | 'not-found' | 'unsupported' | 'unavailable' | 'stop'
    | 'pause' | 'resume'`). A failure after the microphone opened now closes it.
  - **Sending only through `OZI.modules.load`.** Without it, the status shows "Erro ao salvar",
    `ozi:audio-save-error` fires and a development warning names ozi-load. **Breaking:** the "ZLD indisponível"
    text and the `audio.senderError` key are gone.
  - **New `data-ozi-audio-max-duration`** (seconds, `recorder` and `full`): at the limit the recording stops by
    itself (`source: 'api'`) and the status says "Limite de tempo atingido" (`audio.maxReached`).
  - **New Discard button** (`.ozi-audio__discard`) after a recording, in `recorder` and `full`, with or without
    `save-url`. It goes back to the start (in `full`, to the `data-ozi-audio-url` audio, if any) and fires
    `ozi:audio-discard` and `ozi:change` with `value: null`. API: `OZI.components.audio.discard(ref)`. The
    `clarity` trash now really discards (before, the recording stayed in the instance), and a stop the skin did not
    ask for (the time limit, an outside `stopRecord()`) returns it to idle.
- **One instance per element (ozi-select and ozi-autocomplete; B9).** The key (`data-ozi-select="x"`,
  `data-ozi-autocomplete="x"`) is now the field name and a lookup shortcut, and **it may repeat on the page**: every
  element mounts its own instance (in 2.x the second one did not mount and only warned). API:
  - `get(el)` is that element's instance; `get('key')` is the **first** one on the page (then a CSS selector, as
    before); `getAll('key')` lists every instance with that key and `getAll()` every mounted one, in document order.
  - **Breaking:** with a repeated key, `get('key')`, `value('key')` and the other key-based calls act on the first
    element only. Use the element (or `getAll('key')`) to reach the others.
  - A key repeated **inside the same `<form>`** still mounts, but warns once in development (on submit both look like
    the same field), and `OZI.inspect()` reports `duplicate-key-form`. The page-wide `duplicate-key` and the
    plugin's `stale-instance` are gone for these two (ozi-editor keeps `duplicate-key` until its port).
  - An element removed without `destroy()` (re-render, `wire:navigate`) is destroyed on the next `init()`, so its
    window/document listeners are released.
  - ozi-autocomplete `unique`: fields with the same key in the same group are now compared with each other.
  - ozi-select: `setOptions()` on one select no longer rewrites the options `<script>` shared with another select
    of the same key, and a footer `<template>` shows in every select of its key.
- **New `OZI.helpers.registry(attr, tag)`:** the shared instance registry behind the above (WeakMap per element,
  document order, sweep, same-form warning).
- **ozi-search:** the highlight is now a **`<mark>`** with the same class (it was a `<span>`). It looks the same: the
  browser's yellow `<mark>` background is reset, so a custom class without a background still has none.
- **`OZI.integrations.control()`:** a root that is already a field (`<input>`) falls back to its native `value` when
  the plugin is not mounted (after `destroy()`), instead of reading `null`.
- **Server actions `set-value` / `set-options`** (in an `ozi-load` response) now act directly on a ported component
  such as the select, also on pages without Livewire (in 2.x only the Livewire adapter handled them).
- **Core:** `OZI.integrations.control(root, name)`, the generic form control built from the manifest.
- **ozi-suggest:** `createRemoteSearcher({ fields })` sends extra fields with the term (an object, or a function read
  on every search); their values are part of the cache key.
- **`OZI.inspect()`**, for plugins with the new manifest: a `lang:` default shows the text with origin `i18n`, and an
  attribute that lives on another element with the same key (`<script data-ozi-select-options>`) is listed in
  `parts`.

### Core
- **Hooks registered late now run:** `OZI.hooks.afterRender.register()` called after the page's first render pass
  runs the hook right away, with `{ source: 'replay' }`. A plugin loaded after boot no longer needs its own sync.
- Old names warn the same way everywhere: once each, in development only (the same rule as OZI-W001), in the
  page's language.
- **Per-plugin settings by kind:** `oziConf({ components: { select: {…} }, modules: { load: {…} }, behaviors: { toggle: {…} } })`,
  keyed by attribute or option name. `pluginConf` keeps working.
- **Manifest format 2 (first plugin: ozi-toggle):**
  - The part of the manifest the code needs ships inside the plugin's JS, so nothing is fetched to configure it.
  - Each setting comes from the attribute, then the site-wide default (keyed by the attribute name, e.g.
    `oziConf({ behaviors: { toggle: { slide: 400 } } })`; `components`, `modules` and `behaviors` all work, and
    the older `pluginConf` too), then the manifest default.
  - An invalid value warns in development and falls back to the default.
  - New public `OZI.manifest('toggle')` returns a Promise of the full manifest.
  - `OZI.inspect()` shows where each value came from and keeps the plugin's own events in its history (not only
    `ozi:change`).

- **Satellite packages** (3.x, groundwork for `ozi-device/audio`). Some plugins move out of the core into their own
  packages. Installing one is enough: `composer require ozi-device/audio` registers it, and its keys work
  in `@oziScripts` / `@oziStyles` like the core's, with their own version in `?v=`. Without Laravel, add its file to
  `oziConf({ satellites: ['…/ozi-satellite.js'] })`. A satellite's files are served under
  `plugins/ozi-ui/satellites/<name>/` and published with `vendor:publish --tag=ozi-ui`.
  - Packages come from `ozi-ui/<name>` or `ozi-device/<name>`. The final name is unique across both: with `ozi-ui/x` and
    `ozi-device/x` installed, the first one registered stays and a warning names the two.
  - `OZI.inspect()` lists the versions (`versions: { core, satellites }`).
  - `php artisan ozi:check` and `ozi:upgrade` show one line per installed satellite; `ozi:check --lint` knows its
    attributes. A problem in a satellite's files is an OZI-W002 warning, never an error, and the page goes on.
  - An attribute of a plugin that moved to a satellite that is not installed says which package to install, in the
    browser (development) and in `ozi:check --lint`.
  - A satellite can ship CSS per theme (`themes` in its descriptor, e.g. `themes/bootstrap5/ozi-audio.css`). The
    one for the active theme is added before the plugin's own CSS and swapped when `oziConf({ theme })` changes it.

### Removed
- **`shared/css/ozi-utilities.css`.** The `ozi.js` loader no longer requests it, and `@oziStyles(['utilities'])` warns
  (OZI-W002) that it was removed in 3.0; the rest still loads. Components look the same: what they used moved to the
  CSS of the plugin that applies it. If your page links the file by hand, remove the `<link>`.
  - Still in the package: `.ozi-invalid`, `.ozi-valid`, `.ozi-feedback`, `.ozi-validated` and `.ozi-disabled` (in
    `ozi-validate.css`; `ozi-auth.css` repeats the field borders), and `.ozi-loading`, now only on the
    `ozi-autocomplete` field. For another element, write the style in your app.
  - Gone, because no component used them. If your own markup does, replace them:

    | Class | Use instead |
    |---|---|
    | `.ozi-hidden` | the `hidden` attribute, or `d-none` / `hidden` from Bootstrap / Tailwind |
    | `.ozi-invisible`, `.ozi-visible` | `visibility` in your CSS, or `invisible` / `visible` from the framework |
    | `.ozi-sr-only` | `visually-hidden` (Bootstrap) or `sr-only` (Tailwind) |
    | `.ozi-active` | `font-weight: 600` in your CSS |
    | `.ozi-form-busy` | `.ozi-load-busy`, which `ozi-load` applies by itself |
    | `.ozi-badge` with `.ozi-badge-primary`, `-success`, `-danger`, `-warning` | `data-ozi-badge="success"` (and the other variants) on the element, from `ozi-badge.css` |
    | `.ozi-btn`, and `.ozi-btn-primary`, `-secondary`, `-danger` outside a dialog | your app's or framework's button (the dialog buttons keep their style) |
    | `.ozi-spin`, `.ozi-fade-in` and the `ozi-spin`, `ozi-fade-in`, `ozi-slide-down` keyframes | your own `@keyframes`, or `animate-spin` (Tailwind) / `spinner-border` (Bootstrap) |
- **Five `classMap` keys that no plugin read**: `button`, `hidden`, `active`, `badge` and `disabled`, in every theme.
  Setting them had no effect. To change the dialog buttons, use `buttonPrimary`, `buttonSecondary` and `buttonDanger`. If
  your own code reads one of them from `OZI.conf.classMap`, define it in `oziConf({ classMap: { … } })`: your keys are kept.
- **`shared/svg/shared-svgs.svg`**, an icon sheet that nothing loaded. If you copied icons from it, keep them in your app.
- **18 CSS tokens that nothing read** (setting them had no effect): `--ozi-color-black`, `--ozi-color-info-light`,
  `--ozi-color-secondary-hover`, `--ozi-font-size-lg`, `--ozi-font-weight-bold`, `--ozi-font-weight-normal`,
  `--ozi-radius-xl`, `--ozi-shadow-sm`, `--ozi-spacing-5`, `--ozi-spacing-6`, `--ozi-spacing-8`,
  `--ozi-transition-base`, `--ozi-z-modal` and
  `--ozi-editor-bp-sm`, `-md`, `-lg`, `-xl` and `-xxl`. No component changes. If your own CSS uses one of them in a
  `var()`, define it in your app or write the value there.
- **`core/ozi-core.js` and `core/ozi-core.css`**, the v1 entry point, with the v0 names `window.oziCore` and
  `window.OziFrameworks` (and `integrations/ozi-integrations-core.js`, which only defined the latter). Load `ozi.js` or
  `@oziScripts`, and use `oziConf()`, `window.OZI` and `OZI.integrations`. `ozi:check --lint` (and `ozi:upgrade`) points to
  each line that still uses them (OZI-W005). `window.zldConf` and `window.oziLoaddata` stay, with a warning, until 4.0.
- **jQuery and the v1 bridge.** The package no longer ships `core/jquery-3.7.1.min.js` nor the two files that repeated
  OZI events for v1 jQuery code (`ozi-change-v1-compat.shim.js`, `ozi-check-v1-events.shim.js`). Asking for
  `shims-v1`, `change-v1-shim` or `check-v1-shim` in `@oziScripts` warns (OZI-W002) that it was removed in 3.0. If your app
  still has `$(el).on('ozi:change', (event, items) => …)`, listen to the native event and read `event.detail`; an app
  that uses jQuery loads its own copy.
- **`ozi-audio` left the core: it is now the satellite `ozi-device/audio`** (1.0.0). Install it with
  `composer require ozi-device/audio` and nothing else changes: the `audio` key, the attributes, the events and the
  `livewire` group work as before. The audio parts of the core themes (tokens, dark mode, Bootstrap and Tailwind
  adjustments) and the clarity skin go with it. Without the package:
  - `@oziScripts(['audio'])` / `@oziStyles(['audio'])` warn (OZI-W002) with the `composer require` line, and the rest
    still loads;
  - a `data-ozi-audio*` attribute on the page and `'audio'` in `oziConf({ plugins })` warn the same in the browser
    (development);
  - `ozi:check --lint` says the same for each attribute. A name that had already left before (such as
    `data-ozi-audio-preview`, removed in 2.2) keeps its own message.
- **`toggle-plugin`** (the toggle's Livewire integration file). The toggle has no form value: to send its state to
  the server, listen to `ozi:toggle-change`. Asking for `toggle-plugin` in `@oziScripts` warns that it was removed
  in 3.0, and the rest still loads.
- **`check-plugin`** (the check's Livewire integration file, which never worked). In 3.0 Livewire binds through
  `wire:model` on the checkboxes themselves. Asking for `check-plugin` in `@oziScripts` warns that it was removed
  in 3.0.

### Fixed
- **`ozi:check` right after `composer update`**, in an app with a published copy: it compared the package with the old copy, so
  `--lint` said OK to names that changed in 3.0. It now reads the package, says the copy is from another version and points to
  `php artisan ozi:upgrade`. The first line shows the installed version.
- **Dark mode without a theme**: the input was white with white text and the editor text was dark on dark, because nothing loaded
  the dark file of the `default` theme. `@oziStyles` (and `ozi.js`) now load `themes/default/dark.css`. Light does not change.
- **`--ozi-select-radius` had no effect** with the `bootstrap5` and `tailwind` themes. It now rounds the select alone, and still
  starts from `--ozi-radius-md`, which rounds every field.
- **`--ozi-rem` reaches every field**: `<x-ozi-input>`, labels, hints, error messages, the auth fields, and the paddings, font
  sizes, corners and shadows of the `bootstrap5` and `tailwind` themes. With a 16px root nothing changes.
- **`OZI.hooks.beforeRender` with Livewire 4** ran on the whole document at every component update, because the
  `commit` hook now receives a single object. It runs only on the component's element, and does not run when that
  element is unknown. `ctx` carries `component`, `event: 'commit'` and `source` (`livewire4`, or `livewire3` for the
  two-argument form). Calling `beforeRender.run()` yourself is unchanged.

## [2.14.0] — 2026-12-02

### Added
- **`OZI.ready(fn)` and `OZI.version` with `@oziScripts`.** Until now both existed only when ozi-ui was loaded
  through `ozi.js` (manual install or CDN); with the Laravel directive there was only the `OZI.isReady` flag. Now
  the `@oziScripts` boot exposes both, with the same behavior as `ozi.js`: `OZI.ready(fn)` calls `fn(OZI)` once the
  boot is done (right away if it already is), callbacks run in order, and one that throws is logged without
  stopping the others. `OZI.version` has the same value in both paths (the `ozi.js` version, `2.2.0`). Useful for
  app code that runs in a module, such as a Vite bundle (`core/ozi-assets-boot.js` 1.2.0,
  `core/ozi-assets-ready.js` 1.1.0).

## [2.13.3] — 2026-12-01

### Fixed
- **Error toast without color on Bootstrap 5.** With the `bootstrap5` theme and no toastr, a `toast` action with
  `level: 'error'` produced the class `text-bg-error`, which Bootstrap does not have (its red is `danger`), so the
  toast showed no color. It now uses `text-bg-danger`; with toastr the level is still `error` (`ozi-actions` 2.0.2).

## [2.13.2] — 2026-12-01

### Fixed
- **Recorded audio on Chrome: timeline and total time.** Chrome's `MediaRecorder` writes webm without a duration,
  so the recorded file reports `duration = Infinity`: the total time showed `0:00`, the progress bar did not move
  and clicking the timeline threw a `TypeError`. The player now falls back to the duration measured while
  recording (`ozi-audio` 4.4.1).
- **Audio icon fallback shown as code.** When an icon SVG failed to load, the fallback was an HTML entity applied
  as text, so `&#9654;` appeared on the button. The fallbacks are now the characters themselves (`ozi-audio` 4.4.1).
- **`ozi:audio-pause` source.** Automatic pauses (another player started, the audio ended, recording started) now
  report `source: 'api'`; a click still reports `'user'` (`ozi-audio` 4.4.1).
- **Radio buttons with the same `name` in two forms.** `ozi-validate` looked for the checked radio in the whole
  page, so a checked radio in one form made a required radio group in another form pass. It now uses the form's
  own group, like the browser (`ozi-validate` 2.3.1).
- **`ozi-autocomplete` after `reload()` or `destroy()`.** `destroy()` left the input's listeners attached, so after
  `reload()` the old instance kept reacting (duplicate remote searches; on blur it rewrote the field). All listeners
  are now removed, and so is the loading class if a search was running. A key containing a quote no longer breaks
  reading its `<script>` options (`ozi-autocomplete` 4.2.1).

## [2.13.1] — 2026-11-30

### Fixed
- **Configuration lost after `wire:navigate`.** Livewire re-runs the `<body>` scripts on navigation and their order
  is not guaranteed. `core/ozi-conf.js` had no singleton guard: when it ran after the `@oziScripts` boot it replaced
  `OziConf` with an empty instance, so `OziConf.get().core.urlBase` went back to `null` (1–2 out of 8 navigations
  in a real app). `core/ozi-integrations.js` had the same problem on every navigation: the plugin/adapter registry
  was emptied, so `ozi:set-value` / `ozi:set-options` (which look the plugin up there) and `OZI.inspect` failed on
  the destination page. Both files now keep the first instance (`ozi-conf` 3.2.1, `ozi-integrations` 1.0.2).
- **`OziConf.init()` did not reset nested settings.** The active configuration shared the `core` / `pluginConf`
  objects with the defaults, so `apply()` rewrote the defaults and the next screen inherited the previous screen's
  `pluginConf` (e.g. `auth.passMin`). Nested plain objects are now copied (`ozi-conf` 3.2.1).
- **`pluginConf.select.imageDimension` and `pluginConf.editor.uicolor` now work.** Both defaults existed in
  `ozi-conf` and nothing read them. The select uses `pluginConf.select.imageDimension` when the element has no
  `data-ozi-select-image-dimension` (`ozi-select` 6.7.1); the editor uses `pluginConf.editor.uicolor` after
  `OZI.conf.components.editor.uicolor` (`ozi-editor` 4.11.1). Defaults are unchanged (`24px`;
  `var(--ozi-color-primary, #3b82f6)`), so nothing changes for apps that never set them. `OZI.inspect` reports
  the origin (`pluginConf` with its `path`).
- **`OZI-W001` in the page language.** The hint for a removed attribute (`data-ozi-copy` / `-paste`: "use Alpine
  recipes") was always in Portuguese, and with `ozi.js` the warnings of the first scan came out entirely in
  Portuguese, because that scan runs before the language is initialized. Both now follow `oziConf({ lang })`
  (`ozi-attrs` 1.2.1, new `OziAttrs.hintText()`).

### Added
- **`OZI-W004` in `php artisan ozi:check --lint`:** an empty or valueless `data-ozi-required` is ambiguous. On
  `ozi-select` and `ozi-autocomplete` its presence makes the field required; on `ozi-editor` and on a plain field
  (`ozi-validate`) it does not. Write `="true"` or `="false"`. Counts as a finding (exit code 1), like the other
  `--lint` warnings. `OZI.inspect` explains the same case on the element (`ozi-inspect` 1.0.1). No plugin changes
  how it reads the attribute in 2.x.

## [2.13.0] — 2026-11-30

### Added
- **`OZI.inspect()`** (browser). `await OZI.inspect(el)` tells what a component really understood: every attribute
  with its effective value and where it came from (`attribute`, `i18n`, `default`, or `pluginConf` when the plugin
  confirms it), the problems on that element (unknown attribute with the right name, an empty boolean that switches
  the option off, plugin not loaded, did not mount, duplicate key, an instance stuck on an element no longer in the
  DOM, the component CSS missing, a Livewire binding outside `wire:ignore`), its state (value, open, options, rules…),
  the active theme and the last `ozi:change` events. `await OZI.inspect()` with no argument lists every component on
  the page, including the ones whose plugin was not loaded. It returns plain JSON (an agent can read it) and, in
  development, also prints a summary. It is read-only and never includes field values (passwords included).
  New `core/ozi-inspect.js`, loaded by `ozi.js` and `@oziScripts`. The 10 plugins gained an `inspect(el)` hook:
  `ozi-select` 6.7.0, `ozi-autocomplete` 4.2.0, `ozi-editor` 4.11.0, `ozi-audio` 4.4.0, `ozi-auth` 4.2.0,
  `ozi-check` 3.1.0, `ozi-search` 4.1.0, `ozi-toggle` 3.1.0, `ozi-validate` 2.3.0, `ozi-loaddata` 5.1.0;
  `ozi-attrs` 1.2.0 (`meta()`, `gone()`), `ozi.js` 2.2.0.

## [2.12.1] — 2026-11-29

### Security
- **`ozi-editor`: content keeps only the editor's own classes.** The sanitizer restored the `class` of any
  element as it came, so HTML from a third party (a direct POST, a paste) could carry the host's layout
  classes, e.g. `class="position-fixed top-0 start-0 w-100 h-100"` on Bootstrap: a layer over the whole page,
  with a link inside. Now only the classes of that editor's `data-ozi-editor-class` (the "Classes" dropdown,
  the only ones the editor writes) survive loading, `setValue`, leaving source mode and pasting; without
  `data-ozi-editor-class`, no class does. Saved content with other classes loses them the next time it is
  opened in the editor (listed in `lastSanitize.removed`). `ozi-editor` 4.10.4, `ozi-editor-sanitize` 1.3.0
  (new option `sanitize(html, { classes })`). Keep sanitizing on the server before rendering.

### Added
- **Laravel Boost guidelines** (`resources/boost/guidelines/core.blade.php`). With [Laravel Boost](https://laravel.com/docs/boost)
  installed, `php artisan boost:install` (or `boost:update`) offers them for `ozi-ui/core`: which component to use, where the
  attribute manifests are, the Livewire binding, and `ozi:check --lint` to verify the views. Checked with Boost 2.10.4.

### Changed
- `ozi:check` and `ozi:upgrade` speak the app's language: `en`, `pt-BR` or `es`, from the Laravel locale with the
  same rule as the JavaScript dictionaries (anything else falls back to English). Until now they always printed
  Portuguese. `--lang=` overrides the locale; `ozi:upgrade` passes it on to the `ozi:check --lint` it runs. The
  warning codes (`OZI-W001`/`W002`/`W003`), file paths and attribute names are the same in every language.

### Fixed
- `ozi:check --lint`: with findings, the summary no longer says "All good!" right above the findings line
  (the command exits with code 1). It now says the installation is OK and then gives the findings.

## [2.12.0] — 2026-11-28

### Added
- **`php artisan ozi:check --lint`.** Reads the Blade views and checks every `data-ozi-*` / `data-zld-*`
  attribute against the plugin manifests (`OZI-W001`, the same registry as the browser warning, with the
  correct name for a typo, renamed attributes and removed ones), and every plugin used in a view against
  what the `@oziScripts([...])` calls load, groups and dependencies included (`OZI-W003`, new). With
  `--lint`, any finding (including `OZI-W002`) makes the command exit with code 1. Without it,
  `ozi:check` is unchanged. Names built in Blade (`data-ozi-{{ $x }}`) and text inside `<script>` are
  not checked.
- **`php artisan ozi:upgrade`.** The step after `composer update ozi-ui/core`: updates the published copy
  in `public/plugins/ozi-ui` with the files that changed (files no longer in the package are listed, never
  deleted; without a published copy there is nothing to copy), lists the versions since the last run
  (from this changelog, security fixes highlighted; the last version is kept in
  `storage/app/ozi-ui.version`) and runs `ozi:check --lint`, returning its exit code. `--dry-run` shows what
  would change; `--no-lint` skips the lint. It never runs composer or touches `config/ozi-ui.php`.
- `core/ozi-attrs.json`: the attribute registry as JSON (generated by `tools/build-manifest.mjs` from
  the manifests and `core/ozi-attrs.js`, checked in CI), read by `ozi:check --lint`.
- `OziAssets::scriptKeysFor(array $only)`: the script keys an `@oziScripts($only)` call loads, with
  groups and dependencies (`null` = everything).

## [2.11.9] — 2026-11-27

### Fixed
- **Livewire: `data-ozi-livewire-options-event` reaches every element using it.** The `Livewire.on`
  listener was registered once per event name and tied to the first element: a second element with the
  same event never got the options, and after a morph (`wire:key`) the options went to the removed element.
- **Livewire: picking the previous value again after a server-side change is sent.** The repeated-value
  guard only tracked what the adapter had sent; after a `setValue` from Livewire (`source: 'api'`), choosing
  the earlier value again counted as "no change" and Livewire kept the server value.
- **Livewire: `ozi:set-value` / `ozi:set-options` accept quotes in the key** (the selector was not escaped
  and threw a `SyntaxError`). `ozi-livewire.adapter` 2.3.1.

### Added
- `integrations/adapters/ozi-livewire.manifest.json` (8 attributes, 2 internal); the OZI-W001 registry for
  `data-ozi-livewire-*` is generated from it. `ozi-attrs` 1.1.7.

## [2.11.8] — 2026-11-27

### Fixed
- **`ozi-auth`: a form without a username field no longer keeps the submit button locked.** The default
  `pluginConf.auth.userCaracter` is 4, so an empty username failed a rule that is not shown in the list or
  the dropdown: every rule looked green and the button stayed disabled (the common e-mail + password form).
  The username rule now applies only when the form has `data-ozi-auth-user`.
- **`ozi-auth`: "must not contain parts of the e-mail" no longer counts the end of the domain.** With
  `john@company.com`, any password containing "com" was rejected. After the first domain label, labels of
  up to 3 letters (`com`, `net`, `org`, `br`...) are ignored; the user name and the domain name are still blocked.
- **`ozi-auth`: `destroy()` re-enables the submit button** (it stayed disabled and the form could not be
  sent). `ozi-auth` 4.1.2.
- **`ozi-password-rules`: the same two fixes** (no `user` → no username rule; same e-mail parts as
  `ozi-auth`, which also split the user name by `_`, `-` and `+`). `ozi-password-rules` 1.1.1.

### Added
- `ozi-auth.manifest.json` (13 attributes, 5 events, 17 keys); the OZI-W001 registry for `auth` is
  generated from it (same list as before). Every plugin with `data-ozi-*` attributes now has a manifest.
  `ozi-attrs` 1.1.6.

### Known issues
- The `ozi-auth` Livewire binding calls a method that does not exist. Use `wire:model` on the inputs
  themselves (they are regular inputs).

## [2.11.7] — 2026-11-27

### Fixed
- **`ozi-audio`: stopping a paused recording no longer counts the pause in its duration.** The timer was
  only adjusted on `recordResume()`, so stopping while paused sent the paused time to the server
  (`duration`) and to `ozi:audio-recorded`.
- **`ozi-audio`: a double click on Record no longer opens the microphone twice.** The recording state only
  turns on after the browser grants the microphone, so a second click in between started a second
  recording and left the first one orphaned.
- **`ozi-audio`: `destroy()` also removes the state classes** (`is-empty`, `is-paused`,
  `ozi-audio--invalid`). A re-init in another mode (recorder → player) kept `is-empty` and the CSS hid the player.
- **`ozi-audio`: `source` is `'api'` for `stopRecord()` and `save()` called from the API**
  (`ozi:audio-recorded`, `ozi:change`, `ozi:audio-saved`, `ozi:audio-save-error`); it was always `'user'`.
- **`ozi-audio`: the widget has an accessible name.** The root gets `role="group"` and `aria-label`
  ("Audio player" / "Audio recorder", in the page language) unless the app already set one. `ozi-audio` 4.3.1.
- **`OZI-W001`: `data-ozi-audio-preview` (removed in 2.2) now warns.** The hand-written registry still
  accepted it. `ozi-attrs` 1.1.5.

### Added
- `ozi-audio.manifest.json` (10 attributes, 12 events, 24 keys); the OZI-W001 registry for `audio` is
  generated from it.

### Known issues
- The `ozi-audio` Livewire binding sends the recorded `File` as its value, which `wire:model` cannot carry.
  Use `data-ozi-audio-save-url` and listen to `ozi:audio-saved` to notify your component.

## [2.11.6] — 2026-11-27

### Fixed
- **`ozi-toggle`: content hidden by CSS now opens.** Showing only cleared the inline `display`, so content
  hidden by a class (`display: none`) or by the `hidden` attribute never appeared (the jQuery-based v1
  opened it). If CSS still hides it, `display: block` is used. A class with `!important` (Bootstrap's
  `.d-none`) still wins.
- **`ozi-toggle`: labels and ARIA are right on page load.** With `ozi.js` the initial sync never ran
  (both the `-show` and `-hide` labels were visible until the first click), and the state was read from
  the trigger labels instead of the content, so content open at start had `aria-expanded="false"`.
- **`ozi-toggle`: `aria-controls` points to real ids** (those of the contents that have one); it held the
  group name, which is not an element id.
- **`ozi-toggle`: `source` is `'api'` for API calls** (`open`, `close`, `toggle` and the `oziToggle*`
  aliases), as the event contract says; it was always `'user'`. Clicks stay `'user'`. `ozi-toggle` 3.0.1.
- **`ozi-toggle` Livewire binding: the value is no longer always `false`.** The adapter calls
  `getValue(instance)` without the element, and the instance was the shared singleton. The trigger is now
  the instance; `setValue("false")` closes. `ozi-toggle.plugin.js` 3.0.1.

### Added
- `ozi-toggle.manifest.json` (6 attributes, 3 events); the OZI-W001 registry for `toggle` is generated from
  it (same list as before). `ozi-attrs` 1.1.4.

## [2.11.5] — 2026-11-27

### Security
- **`ozi-search`: highlighted item text is no longer parsed as HTML.** The highlight built the marked
  term as a string and inserted it with `innerHTML`, so an item whose text was escaped by Blade
  (`{{ $name }}`) but contained `<img src=x onerror=...>` became a real element and ran the script when
  the term was highlighted. The `data-ozi-search-highlight` class was also inserted raw (a quote opened a
  new attribute). The highlight is now built from text nodes and a `<span>` (`textContent`,
  `className`). **Upgrade if you use `data-ozi-search-highlight` on user-provided text.** `ozi-search` 4.0.1.

### Fixed
- **`ozi-search`: items are no longer rebuilt on every keystroke.** Clearing the previous highlight
  rewrote each item's `innerHTML` from a copy taken on the first search, even with highlight off: a
  checkbox inside an item was unchecked, text typed in an input was lost, button listeners died, and
  content updated after the first search (Livewire) went back to the old one. Now only the highlight
  marks are unwrapped.
- **`ozi-search`: `setItems()` fills the list again after an empty list.** With no item left it could not
  find the container and did nothing; the container is now remembered per input.
- **`ozi-search`: removed the unused keys `search.minCharsMessage` and `search.noResultsMessage`** (no
  screen ever showed them).

### Added
- `ozi-search.manifest.json` (9 attributes, 1 event, 4 keys); the OZI-W001 registry for `search` is
  generated from it (same list as before). `ozi-attrs` 1.1.3.

## [2.11.4] — 2026-11-27

### Fixed
- **`ozi-loaddata`: `data-zld-destiny-append` and `data-zld-destiny-before` now work in HTML.** Both were
  documented but only read from the JavaScript call (`oziLoadData({...})`): in markup the response always
  replaced the target, and a second send to the same target cancelled the first ("load more" lost data).
- **`ozi-loaddata`: `data-zld-log="yes"` (or `on`) no longer breaks the click.** The value went through
  `JSON.parse`, threw a `SyntaxError` and nothing was sent. It now accepts `true`, `1`, `on` and `yes`
  like the other on/off attributes.
- **`ozi-loaddata`: error alerts follow the page language.** "Erro ao carregar.", "Não foi possível
  carregar." and the other alerts were fixed Portuguese strings. They now come from `loadData.*`
  (pt-BR, en, es). The unused keys `loadData.sending` and `loadData.success` were removed (no screen ever
  showed them). `ozi-loaddata` 5.0.3.
- **`ozi-check`: a group name with quotes no longer breaks the page.** The name went into a CSS selector
  unescaped; `querySelectorAll` threw and, since `refresh()` walks every group, no group synced.
- **`ozi-check`: `refresh()` with the switch off keeps the group checkbox.** The tristate only counted
  enabled items, and with the switch off none is, so the group was cleared.
- **`ozi-check`: `source` in `ozi:check-change` is `'api'` for API calls** (`setAllItems`,
  `setGroupEnabledState`), as the event contract says; it was always `'user'`. Clicks stay `'user'`.
- **`ozi-check`: `detail.group` is back** in `ozi:check-change` (the docs list it). `ozi-check` 3.0.1.
- **`OZI-W001`: `data-ozi-check-enabled` and `data-ozi-check-all` warn again**, with the new name
  (`-switch`, `-group`). Both were removed in 2.x but the registry still accepted them. `ozi-attrs` 1.1.2.

### Added
- `ozi-check.manifest.json`; the `OZI-W001` registry for ozi-check is generated from it.
- `ozi-loaddata.manifest.json`, the first manifest with its own prefix (`data-zld-*`). It stays out of the
  `OZI-W001` registry, which only scans `data-ozi-*`. The manifest leaves out `data-zld-file`, which is in
  the docs but no code reads it.

### Changed (tooling)
- `tools/build-manifest.mjs`: accepts `"prefix"` and `"langNamespace"` in a manifest. Its comment
  stripper now recognises regex literals: before, the quotes in `/[&<>"']/g` hid the rest of
  `ozi-loaddata.js` from the drift check. The four existing manifests were not affected.

### Known issue
- The Livewire integration file for `ozi-check` (`data-ozi-livewire-model` on the items) does not sync
  the value. Use `wire:model` on the checkboxes instead; a working integration is planned for 3.0.

## [2.11.3] — 2026-11-27

### Fixed
- **`ozi-editor`: a required editor now blocks the form.** Neither `data-ozi-required="true"` nor
  `data-ozi-editor-required="true"` blocked an empty submit: the adapter ignored the generic attribute and
  the `ozi-validate` submit gate only sees fields marked with `data-ozi-required`. Both now work.
  `ozi-editor` 4.10.3. Note: the editor's on/off attributes still need `="true"`; written empty they are
  ignored (presence alone will turn them on in 3.0).

### Added
- `ozi-editor.manifest.json`: the `ozi-editor` attribute reference on oziui.com is now generated from it
  (it was missing 8 attributes, including `counter`, `upload-url` and the per-breakpoint toolbars).
  `OZI-W001` now suggests `data-ozi-editor-counter` and no longer suggests the internal
  `data-ozi-editor-type`. `ozi-attrs` 1.1.1.
- `ozi-validate.manifest.json`: the `ozi-validate` page now documents `data-ozi-required` and
  `data-ozi-required-message` (read by the validate) next to its own attributes.

## [2.11.2] — 2026-11-26

### Fixed
- **`ozi-autocomplete`: a required field now blocks the form.** The submit gate of `ozi-validate` only sees
  fields marked with `data-ozi-required`, and the autocomplete only read `data-ozi-autocomplete-required`,
  so neither attribute blocked an empty submit. Both now work (same fix as `ozi-select` 6.5.1).
- **`ozi-autocomplete`: default texts follow the page language.** "No results", "Searching...",
  "Required field" and "Value already selected" were fixed English strings. They now come from
  `autocomplete.empty`, `autocomplete.searching`, `common.required` and `autocomplete.uniqueMessage`.
  Your `-msg-*` and `-*-message` attributes still win. `ozi-autocomplete` 4.1.2.

### Added
- `ozi-autocomplete.manifest.json`: the attribute reference for `ozi-autocomplete` on oziui.com is now
  generated from it, and CI checks it against the code. The check also fails when a plugin declares an
  i18n key its JavaScript never reads.

## [2.11.1] — 2026-11-26

### Fixed
- **`ozi-select`: screen-reader labels follow the page language.** The clear button, the open button and
  the × on each tag had fixed Portuguese `aria-label`s ("Limpar seleção", "Abrir opções", "Remover …").
  They now use `select.clearSelection`, `select.openOptions` and `select.removeItem` (pt-BR/en/es).
  `ozi-select` 6.6.6.
- **`ozi-validate`: the error message matches the cause.** A filled but invalid field used to say
  "Required field". A malformed email now shows `common.email` ("Enter a valid email address."), and a
  filled value outside `minlength`/`maxlength`/`min`/`max` shows `common.invalid` ("Invalid value.").
  Empty fields still show `common.required`, and `data-ozi-required-message` still wins in every case.
  `ozi-validate` 2.2.3.

### Changed
- **`@oziStyles([...])` always emits `ozi-reset.css`**, first, also when you pass a list of keys (the
  plain `ozi.js` setup always did). Without it the same component had a different `box-sizing` in Blade
  and in plain PHP. The reset only targets elements with an `ozi-*` class.

## [2.11.0] — 2026-11-26

### Added
- **Plugin manifest (`ozi-select` first).** `components/ozi-select/ozi-select.manifest.json` lists every
  `data-ozi-select-*` attribute (type, accepted values, default, description in pt-BR/en/es), the events,
  the i18n keys and the dependencies. It is the single source for the attribute reference on oziui.com
  and for the `OZI-W001` registry. `tools/build-manifest.mjs --check` runs in CI and fails if the code
  reads an attribute, emits an event or uses an i18n key the manifest does not declare, or the reverse.
  The other plugins get a manifest in later releases.

### Changed
- `OZI-W001`: `data-ozi-select-footer` (the footer `<template>`) is now treated as an author attribute,
  so a typo near it gets suggested. `ozi-attrs` 1.1.0; no plugin JS changed.

## [2.10.8] — 2026-11-25

### Fixed
- **`ozi-auth`: the "N left" counter now counts to the configured minimum.** It counted to a fixed 8.
  The default minimum (`pluginConf.auth.passMin`) is 12, so every form without `data-ozi-auth-pass-min`
  showed no "left" hint at 9 characters while the length rule was still failing.
- **`ozi-auth`: the rule list is built with DOM nodes and `textContent`.** The title, rules and summary
  were HTML strings set with `innerHTML`, using the translated texts; a dictionary registered by the app
  with tags became elements.
- `ozi-auth` 4.1.1 only. `result.passMin` is added to the `ozi:auth-change` detail, next to `passLen`.

## [2.10.7] — 2026-11-25

### Fixed
- **`ozi-audio`: forced dark and system dark now match.** The two dark blocks of `ozi-audio.css`
  disagreed. Forced dark (`[data-ozi-theme="dark"]`) used `--ozi-color-gray-400`, which the inverted
  dark scale turns into `#6b7280` (card text at 3.04:1). System dark used fixed colors that ignored the
  theme, with dark-gray secondary text on the dark card. Both now use `gray-500`/`gray-600`.
- **`ozi-search`: the current page number follows the theme.** It was fixed `#fff`; it now uses
  `var(--ozi-color-white, #fff)`, like the primary button. In light mode nothing changes. In dark mode,
  a theme needs a light primary to contrast with the background, and fixed white text disappeared on it.
- `ozi-audio.css` 1.2.1 and `ozi-search.css` 1.0.3 only. No JS changed.

## [2.10.6] — 2026-11-25

### Fixed
- **`clarity` skin no longer recolors the whole app.** `themes/clarity/tokens.css` declared
  `--ozi-color-primary` under `:root[data-ozi-skin~="clarity"]`, a stronger selector than `:root`. With
  the skin on, 26 tokens outside `ozi-audio` turned blue (select and auth focus, editor highlight…), and
  the app's brand color (`:root { --ozi-color-primary: … }`, 2.10.3) could not win without `!important`.
  The skin now sets only `--ozi-audio-*` tokens; the audio player looks exactly the same.
- `themes/clarity/tokens.css` 1.1.1 only. No JS or component CSS changed.

## [2.10.5] — 2026-11-25

### Fixed
- **Custom theme template: copying it no longer breaks the components.** `themes/_template/tokens.css`
  and `themes/_template/template-theme.css` declared every token with an empty value
  (`--ozi-color-primary: ;`), while the README said undeclared tokens fall back to the `default` theme.
  An empty custom property does not fall back: it wins over the `var()` fallback and the property drops
  to its initial value (black text, missing borders). Linking the template unedited changed 172 tokens.
  The 97 declarations now ship commented out: uncomment only what your theme changes.
- If you copied the template before 2.10.5, delete the token lines you left without a value.
- Template files only. No JS, component CSS or ready-made theme changed.

## [2.10.4] — 2026-11-23

### Fixed
- **`bootstrap5` theme: the `ozi-select` control no longer stacks.** `themes/bootstrap5/overrides.css`
  set `display: block` on `.ozi-select-control`, which overrode the component's flex layout and put the
  icon, the value and the actions on separate lines (96px tall instead of ~42px). Only the
  autocomplete `<input>` keeps `display: block`. The `tailwind` theme had the same defect, fixed in
  its 1.0.1.
- **`bootstrap5` theme: the invalid border now shows.** The theme's class map marks invalid fields with
  `is-invalid`, but no rule styled it on `ozi-select`, `ozi-autocomplete` or `ozi-editor` (Bootstrap only
  styles `.is-invalid` together with `.form-control`/`.form-select`). The border turns red, with a red
  focus ring.
- **`tailwind` theme: the invalid border now shows.** The class map marks invalid fields with the
  `border-red-500` utility, which lost to the component and theme borders loaded after Tailwind.
  `ozi-select`, `ozi-autocomplete` and the `ozi-editor` frame stayed gray.
- CSS only, in the theme files you link by hand (`themes/bootstrap5/overrides.css` 1.0.3,
  `themes/tailwind/overrides.css` 1.0.3). With `@oziStyles` alone, nothing changes.

## [2.10.3] — 2026-11-23

### Fixed
- **White-label: the app's brand color now reaches every component.** Changing only
  `--ozi-color-primary` used to leave the focus ring, the highlight and selected-option backgrounds,
  the `ozi-search` active page and most dark-mode highlights blue. They now derive from the primary
  color with `color-mix()` (8% with white in light mode, 15% translucent in dark mode). One line after
  `@oziStyles` is enough, with no `!important`:
  `<style>:root { --ozi-color-primary: #e11d48; }</style>`.
  CSS only, no JavaScript changed: `ozi-select.css` 1.6.3, `ozi-editor.css` 2.8.2,
  `ozi-autocomplete.css` 3.0.4, `ozi-auth.css` 3.0.2, `ozi-search.css` 1.0.2, and the `default`,
  `tailwind` and `bootstrap5` theme files.
- Without a primary color set, the colors are the same blue as before (the light highlight differs by
  one level, `#eff6ff` → `#eff5fe`).
- `ozi-select`: the selected group header stayed light (`#eff6ff`) in dark mode. In system dark mode,
  `ozi-editor` and `ozi-autocomplete` used a fixed `#60a5fa` for the active color.

### Changed
- **Visible only with a linked theme file:** the `ozi-search` active page now uses the theme's primary
  color (`#3b82f6` in `default`; it was a fixed `#0d6efd`). With `@oziStyles` alone, nothing changes.

## [2.10.2] — 2026-11-23

### Fixed
- `ozi-select` 6.6.5: with `data-ozi-select-multiple-group`, the group header now shows the
  `is-group-selected` (all checked) and `is-group-partial` (some checked) states. They were computed
  against a list that had just been cleared, so they never appeared.

- `ozi-select` 6.6.5: `data-ozi-select-submit-mode="value"` now sends only the value, and
  `data-ozi-select-submit-extra` adds the listed option fields (`subLabel,image` → `name_subLabel`,
  `name_image`). Both were read and ignored since 1.0.0. The default mode (`value-label`) is unchanged:
  it still sends every simple field of the option.

### Changed
- **Possible impact:** if you already set `submit-mode="value"`, the form now receives only the value
  (no more `name_label` and the other fields), as the documentation always said.
- `ozi-select` 6.6.5: screen readers now announce arrow-key navigation (`aria-activedescendant` on the
  combobox and the search field, an `id` on each option). The option list is built in a
  `DocumentFragment` and inserted once. Form submission, events and the JS API are unchanged.

## [2.10.1] — 2026-11-22

### Fixed
- Pages in Spanish no longer log `[OZI:lang] use("es"): dicionario nao registrado`: `ozi-lang` 1.0.2
  ships a base `es` dictionary, like pt-BR and en.
- `ozi-editor` 4.10.2: the Markdown source button no longer logs `t("editor.source.md"): chave nao
  encontrada` and is now labelled in the page language (it was always "Markdown source"). The
  translation key is now `editor.sourceMd`.

## [2.10.0] — 2026-11-22

### Added
- **Unknown attribute warning (`OZI-W001`).** A `data-ozi-*` attribute that no plugin reads now logs a
  console warning with the correct name: `data-ozi-select-requierd` → "Did you mean
  `data-ozi-select-required`?". It also catches a typo in the plugin name (`data-ozi-selcet`),
  `data-ozi-editor` without `-html`/`-md`, remote-search names without `zld-`
  (`data-ozi-autocomplete-url`) and attributes removed in 2.0 (`data-ozi-copy`, `data-ozi-paste`).
  New core file `core/ozi-attrs.js` (`OZI.attrs`: `scan`, `isKnown`, `suggest`, `enabled`, `known`).
- **Unknown key warning (`OZI-W002`).** An unknown key in `@oziScripts([...])` or `@oziStyles([...])`
  used to be dropped silently. It now warns, with a suggestion (`'ozi-validate'` → `'validate'`). The
  page never breaks: the other keys load as before.
- `php artisan ozi:check` lists unknown `@oziScripts`/`@oziStyles` keys found in your views, with file
  and line (warning only; the exit code does not change).
- `oziConf({ warnUnknown: true | false })` forces the warnings on or off.

### Changed
- Warnings appear **only in development**: with `@oziScripts` they follow `APP_DEBUG` (the boot tag
  now carries `data-ozi-debug`); standalone (`ozi.js`) they are on for `localhost`, `127.0.0.1`,
  `*.test`, `*.local` and `file://`. With `APP_DEBUG=false`, `OZI-W002` goes only to the Laravel log.
- `ozi.js` 2.1.0 (`OZI.version` is now `2.1.0`), `ozi-conf` 3.2.0, `ozi-assets-boot` 1.1.0.

## [2.9.6] — 2026-11-22

### Security
- The same CSRF issue fixed in `ozi-select` 6.6.4 also existed in three more places, which sent the
  session token to any URL, including another domain or `//host`:
  - `ozi-autocomplete` 4.1.1: remote search (`X-CSRF-TOKEN` header and `_token` in the body) to
    any `data-ozi-autocomplete-zld-url`;
  - `ozi-suggest` 2.0.1: the shared remote searcher (header) to any `url`;
  - `ozi-editor` 4.10.1: image upload (header, together with the file) to any
    `data-ozi-editor-upload-url`.

  All five places in the package that read `<meta name="csrf-token">` now send it only to the same
  origin. Requests to your own application are unchanged.

## [2.9.5] — 2026-11-22

### Security
- `ozi-select` 6.6.4: remote search sent the CSRF token (`X-CSRF-TOKEN` header and `_token` in the
  body) to any `data-ozi-select-zld-url`, including another domain or `//host`, handing the session
  token to third parties. It is now sent only to the same origin, with the same rule as
  `ozi-loaddata` 5.0.2. Searches against your own application are unchanged.

## [2.9.4] — 2026-11-19

Closes the security audit of `ozi-select`, `ozi-loaddata`, `ozi-actions` and `ozi-auth`. Each one
now has an attack page that runs real payloads in CI.

### Security
- `ozi-loaddata` 5.0.2: the CSRF token (`X-CSRF-TOKEN` header and `_token` in the body) was sent to
  any `zldUrl`, including another domain or `//host`, handing the session token to third parties.
  It is now sent only to the same origin.
- `ozi-loaddata` 5.0.2: the server's `json.message` (a Laravel 422 often echoes what the user typed)
  was inserted as HTML in the error alert and could run script. It is now escaped.
- `ozi-loaddata` 5.0.2: the debug error page (`#logErrorLaravelOzi`) was written into a same-origin
  iframe, where a reflected `<img onerror>` ran with access to the page. The iframe is now sandboxed
  and receives the HTML through `srcdoc`.
- `ozi-actions` 2.0.1: toast messages went to `innerHTML`, so a message such as "Client *<name>*
  saved" ran a malicious name (stored XSS). The message is now text; HTML requires `html: true` in
  the payload. `toastr` receives the message escaped.
- `ozi-actions` 2.0.1: the `redirect` action accepted `javascript:` URLs, even disguised with a TAB.
  It now accepts only http(s) or relative URLs and warns in the console otherwise.

### Changed
- **Possible impact:** a backend that sends HTML in a toast on purpose now sees it escaped and must
  add `html: true` to the action payload.

### Fixed
- `ozi-select` 6.6.3: creating an option whose text contained `$&` or `$'` displayed the wrong
  label. No injection was found in the audit.

### Notes
- `ozi-auth`: no issue found. With debug on, the password does not reach browser storage, DOM
  attributes, console logs, event details or the URL, and typed HTML is not rendered.
- The `eval` action is unchanged by design: it runs code from your own server. Never build an
  `eval` action from user data.

## [2.9.3] — 2026-11-19

### Security
- `ozi-editor-sanitize` 1.2.2 fixes three XSS issues in the `ozi-editor` HTML sanitizer, found
  in an audit against known XSS payloads. **Everyone using `ozi-editor` should update.** Clean
  content is sanitized exactly as before.
  - HTML was parsed in the page's own document, so a discarded `<img>`, `<video>` or `<audio>` still
    loaded and its `onerror` ran while the sanitizer worked. Content saved through a direct request
    could run script for whoever opened it in the editor. Parsing now happens in an inert document.
  - The children of a removed wrapper tag (for example `<font>` or an `<a>` with an unsafe link)
    were moved up without being cleaned, so their event attributes survived. They are now cleaned
    before being kept, and SVG/MathML elements are always unwrapped.
  - Link and image URLs were checked with a regular expression that accepted `java<TAB>script:`
    and similar forms. The scheme now comes from the browser's own URL parser.

## [2.9.2] — 2026-11-18

### Security
- `ozi-loaddata` 5.0.1: the CSRF `_token` no longer goes into the URL. In `window` mode and in
  `page` mode with GET it was sent in the query string, where it ends up in browser history,
  server logs and the `Referer` header. It is now sent only in the body of non-GET requests,
  including a `_token` collected from an `@csrf` field inside the collected group.

### Fixed
- `ozi-loaddata` 5.0.1: `zldFormClear` now clears the fields only when the response is ok. Before
  this, a network error or a 422 also cleared them and the user lost what they had typed.
- `ozi-loaddata` 5.0.1: when the destination is replaced (no append/before), a new request to the
  same destination aborts the previous one, so a slow old response can no longer overwrite a newer
  one. The aborted call resolves with `aborted: true` and renders nothing.
- `ozi-loaddata` 5.0.1: calling `oziLoadData()` from JavaScript no longer leaves an empty `<span>`
  in the `<body>` on every call.
- `ozi-loaddata` 5.0.1: when validation blocks a request with `zldFormBusy`, the button's
  `aria-disabled` and `data-zld-busy` now match its visual state again.
- `ozi-loaddata` 5.0.1: files in `page` mode with POST are sent as a real file field (multipart)
  instead of the text `[object File]`. Where files can't be sent (`window`, `page` with GET), a
  console warning says so instead of dropping them silently.

## [2.9.1] — 2026-11-18

### Fixed
- `ozi.js`: `OZI.hooks` now exists before the boot as a queue with the same shape as the real
  hooks, instead of an empty object. Before this, a plugin that ran before the boot (for example
  after a Livewire `wire:navigate`) threw `Cannot read properties of undefined (reading 'register')`
  or silently skipped its re-render hook. Queued registrations are applied when the boot connects
  the real hooks.
- `ozi-editor-sanitize` 1.2.1: newer Chrome versions expand `border:none` into explicit
  `border-image-*` defaults. The `ozi:editor-sanitized` report counted them as lost formatting,
  so the event fired for nothing. Default values from shorthand expansion are no longer reported.
  The sanitized HTML is unchanged.

## [2.9.0] — 2026-11-18

### Added
- `ozi-editor` 4.10.0 / `ozi-editor-sanitize` 1.2.0: `data-ozi-editor-sanitize="email"` keeps
  the inline styles an email body needs: `<div>` blocks, padding, margin, borders, border radius,
  fonts, widths, and layout table attributes. Every value is checked by its format, and `url()`,
  `calc()`, `position`, `z-index` and event attributes are still removed. The default profile is
  unchanged.
- `ozi-editor` 4.10.0: new `ozi:editor-sanitized` event. It fires when content loaded into the
  editor (on init, through `setValue()`, or when leaving source mode) loses something to the
  sanitizer. The `removed` list in the event says what was dropped. Before this, the loss was
  silent until the first keystroke saved the cleaned version. The last report is also available
  as `instance.lastSanitize`.

### Changed
- `ozi-helpers` 1.2.0: SVG icons are cached per URL, and the editor and audio plugins load all
  their icons from one `svg/icons.json` file instead of one request per icon. On a page with two
  editors the icon requests drop from 28 to 1. Single `icon-*.svg` files are still shipped and used
  as a fallback. Set `core.iconBundle: false` to load the single files only.

## [2.8.2] — 2026-11-18

### Fixed
- `ozi-select` 6.6.2 (CSS 1.6.2): completes the 2.8.1 narrow-label fix. With a wider font (for
  example the default font on Linux) the count was still clipped by a few pixels. The minimum
  space now scales with the font, and the gap after the icon shrinks together with the icon.

## [2.8.1] — 2026-11-17

### Fixed
- `ozi-select` 6.6.1 (CSS 1.6.1): in fixed-label mode (`data-ozi-select-multiple-label` with
  `data-ozi-select-multiple-count`), a narrow select with an icon showed only the count; the label
  shrank to nothing. Now the icon gives up its space first, the label keeps at least a couple of
  characters with an ellipsis, and the count never overlaps the clear button. Other modes are
  unchanged.
- `ozi-select` CSS 1.6.1: the dropdown scrollbar stayed white in dark mode. It now follows the
  select's border color, through the new `--ozi-select-scrollbar-color` token (dark only; light
  mode keeps the native scrollbar).

## [2.8.0] — 2026-11-17

### Added
- Follow the app's own theme: `oziConf({ themeMode: 'app' })` or `<html data-ozi-theme-mode="app">`.
  The new `core/ozi-theme.js` reads the app's theme and sets `data-ozi-theme="light|dark"` on
  `<html>`, which every ozi-ui stylesheet already understands. It checks Bootstrap's
  `data-bs-theme`, then Tailwind's `dark` class, then the brightness of the page background, so
  apps with their own dark mode (e.g. `body.dark-mode`) need no extra code. It re-checks when the
  app switches themes. Exposed as `OZI.theme` (`setMode()`, `mode()`, `current()`, `refresh()`).
- `themeMode: 'light' | 'dark'` now work. The option was declared but had no effect.
- `ozi-select` CSS 1.5: built-in dark colors, like the other components. Before, the select only
  turned dark when a theme `dark.css` was linked, so its list stayed white in dark apps.
- `ozi-select` 6.6: checkboxes in multiple mode. `data-ozi-select-check` draws a checkbox on each
  option. `data-ozi-select-check="all"` starts with every option checked (options without
  `selected`; `selected: false` stays unchecked), turns the clear button into "Select all" and,
  with `data-ozi-select-multiple-count`, shows "All" instead of the number. New translation keys
  `select.selectAll`, `select.allCount`, `select.allSelected`.
- Livewire adapter 2.3: `data-ozi-livewire-call="method"` (with optional
  `data-ozi-livewire-args='["first-arg"]'`) calls a component method on every user change, with the
  arguments followed by the value, so no hand-written `ozi:change` listener is needed.
  `data-ozi-livewire-defer` makes `data-ozi-livewire-model` update without a server round-trip
  (`set(prop, value, false)`), useful for the editor, which changes on every keystroke.

### Fixed
- `@oziScripts` with Livewire `wire:navigate`: on a page reached from a page without ozi-ui, the
  inline boot script ran before the core files had loaded. `OZI.hooks` was left empty (errors
  `Cannot read properties of undefined (reading 'register')`), `OZI.conf` stayed null, translations
  were not loaded and `oziConf()` calls in the Blade view were dropped. The boot now lives in
  `core/ozi-assets-boot.js` and `core/ozi-assets-ready.js`, which load in order with the other
  scripts; `oziConf()` calls made before the boot are queued and applied.
- `ozi-select` 6.6: when two elements on a page share the same `data-ozi-select` key, the second
  one is not initialized. This used to happen silently; it now logs a console warning.
- `ozi-select` 6.5.2: an open select did not close when another select was clicked, or when
  clicking inside a container that stops event propagation (e.g. a modal with `wire:click.stop`).
- `ozi-validate` CSS: the dark icons were used whenever the OS was dark, even with
  `data-ozi-theme="light"`; there was also no `data-ozi-theme="dark"` rule.
- `ozi-check` CSS: the dark-mode rule was invalid CSS and browsers ignored it.

### Unchanged by default
- With no configuration, `themeMode` stays `'auto'` and ozi-ui follows the OS as before. The only
  visible difference is the select, which now goes dark with the OS like the editor and
  autocomplete already did.

## [2.7.2] — 2026-11-15

### Fixed
- `ozi-select` 6.5.1: `data-ozi-required` now makes a select required. Only
  `data-ozi-select-required` worked, so a select marked the way the `ozi-validate` docs show was
  submitted empty with no error. A required select is now also seen by the `ozi-validate` submit
  gate, which emitted `ozi:validate-ready` while the select itself blocked the submission.
- `ozi-select` 6.5.1: in multiple mode the dropdown closed after every click on an option.
- `ozi-validate` 2.2.2: the submit gate now moves focus into the first invalid component instead of
  its non-focusable root element.
- `ozi-editor` 4.9.2: a popover limited by the viewport height no longer runs past the bottom of the
  screen when the page does not load the ozi reset stylesheet. The image alignment buttons show
  their icons again (`ozi-editor.css` 2.8.1).

## [2.7.1] — 2026-11-01

### Fixed
- `LICENSE` was an empty file in every release up to 2.7.0. It now contains the MIT license text
  that `composer.json` and the README already declared.
- README: lists the plugin keys, shows how to load and style `ozi-validate`, adds a required-select
  example and gives the full path of the theme template. Gaps found by installing the package on a
  clean Laravel app using only the README.

## [2.7.0] — 2026-10-01

### Added
- `ozi-select` 6.5: fixed label and counter for multiple selects.
  `data-ozi-select-multiple-label="Seller"` always shows that text on the button instead of
  chips, and `data-ozi-select-multiple-count` adds the number of selected items. New translation
  key `select.selectedCount` (en, pt-BR, es).

### Fixed
- `ozi-validate` 2.2.1: a required component without `name`/`id` (e.g.
  `<div data-ozi-select="team" data-ozi-required="true">`) was silently skipped, so the form was
  submitted with it empty. It is now validated and reported by its key (`team`).
- `ozi-loader` 1.0.2: theme stylesheets (`themes/<theme>/*.css`) lost the cascade to plugin CSS
  injected later in standalone mode. Plugin CSS is now inserted before the first theme stylesheet.
- `ozi-editor` 4.9.1: popovers did not open when the toolbar was scrolled out of view (long
  documents); scrolling inside a popover no longer repositions or closes it.

### Changed
- Bundled Markdown files follow one naming pattern (`ozi-<name>.CHANGELOG.md` /
  `ozi-<name>.README.md`); `core/md/coi-conf.README.md` is now `ozi-conf.README.md`.

## [2.6.2] — 2026-10-01

### Fixed
- `@oziScripts` now emits the translation files when assets are served from the package (no
  `vendor:publish`). Since 2.1.0, apps installed with `composer require` alone got no dictionaries
  and every plugin text fell back to its built-in default.

### Added
- Test suite in the repository: PHPUnit via Orchestra Testbench (PHP 8.2–8.4 × Laravel 10–13) and
  34 browser acceptance pages in headless Chrome, both on GitHub Actions.
- README with examples and screenshots, `CONTRIBUTING.md`, `SECURITY.md`, issue templates.

## [2.6.1] — 2026-09-30

No code changes.
- Smaller dist: `.gitattributes` keeps CI and IDE files out of `vendor/`.
- Author metadata in `composer.json`.
- Continuous integration on PHP 8.2–8.4 × Laravel 10–13.

## [2.6.0] — 2026-09-23

### Added
- `@oziScripts` resolves plugin dependencies: `@oziScripts(['editor'])` also loads the validator
  and the sanitizer the editor needs. Tags are emitted in canonical load order.
- `php artisan ozi:check` detects drift in plugin dependencies.

### Fixed
- `php artisan route:cache` no longer runs out of memory because of the asset route.
- Livewire adapter for `ozi-editor` binds `data-ozi-livewire-model` on `data-ozi-editor-html` /
  `-md` textareas.

### Changed
- The order of emitted `<script>` tags is now the canonical load order, not the order the keys
  were typed. No key is removed.

## [2.5.0] — 2026-09-21

### Added
- `ozi-editor` 4.8: table tool with an insert grid and row/column editing.
- `ozi-editor` 4.9: list indentation (`indent` / `outdent`, Tab / Shift+Tab), also in Markdown.

### Fixed
- Editor focus ring and active-state colors when no theme tokens are linked.
- `justify` disabled in Markdown mode; heading icons (`h1`–`h6`) no longer 404.

## [2.4.0] — 2026-09-11

### Added
- `ozi-editor` 4.2–4.7: strike, justify, quote, horizontal rule, undo/redo, word count, links,
  text color and highlight, paste as plain text, images (URL and upload), image alignment and
  free positioning, responsive toolbar (collapse and scroll modes).
- `ozi-select` 6.4: per-option action buttons (`ozi:option-action`), opt-in `labelHtml`.
- New internal module `ozi-editor-sanitize`, required by the editor.

### Security
- `ozi-select` 6.3.1: option `label` / `subLabel` are rendered as text, not HTML.

## [2.3.1] — 2026-08-24

### Added
- `ozi-select` 6.3: creatable mode (add an option from the search text, `ozi:select-create`).
- `ozi-validate` 2.2: submit gate (`data-ozi-validate` on the submit button), which also blocks
  Livewire's `wire:submit` while the form is invalid.

## [2.3.0] — 2026-08-24

### Added
- `ozi-audio` 4.3: pause / resume recording and the `clarity` skin.

Note: 2.3.0 shipped without the select and validate changes announced for it; they are in 2.3.1.

## [2.2.0] — 2026-08-20

### Added
- `ozi-audio` 4.2: three-step recorder with review before saving.
- Per-instance debug flag `data-ozi-{plugin}-log` (audio, select, autocomplete, editor).
- `ozi-select` 6.2: action footer inside the dropdown (`ozi:select-footer`, Livewire call support).

## [2.1.2] — 2026-08-19

### Fixed
- `ozi:check` understands assets served from the package route and stops reporting false
  "not published" errors.

## [2.1.1] — 2026-08-19

### Fixed
- `ozi-audio`: missing translations and a stable time display; flat skin with the ozi accent color.

## [2.1.0] — 2026-08-19

### Added
- Fallback route that serves assets straight from the package: `composer require` is enough,
  `vendor:publish` becomes a production optimization.
- Config is merged from the package, no publish needed.
- `php artisan ozi:check` is registered.

## [2.0.0] — 2026-08-02

Version 2: every plugin rewritten in plain JavaScript, no jQuery, zero runtime dependencies.
A v1 compatibility ramp (jQuery shims, `zld*` aliases) is included and opt-in. `ozi-copy` and
`ozi-paste` were discontinued. See the [migration guide](https://oziui.com/en/docs/migration).

[Unreleased]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.13.3...HEAD
[3.0.0-beta.1]: https://github.com/thomaz-ozi/ozi-ui-next/compare/v2.14.0...v3.0.0-beta.1
[2.13.3]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.13.2...v2.13.3
[2.13.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.13.1...v2.13.2
[2.13.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.13.0...v2.13.1
[2.13.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.12.1...v2.13.0
[2.12.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.12.0...v2.12.1
[2.12.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.9...v2.12.0
[2.11.9]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.8...v2.11.9
[2.11.8]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.7...v2.11.8
[2.11.7]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.6...v2.11.7
[2.11.6]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.5...v2.11.6
[2.11.5]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.4...v2.11.5
[2.11.4]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.3...v2.11.4
[2.11.3]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.2...v2.11.3
[2.11.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.1...v2.11.2
[2.11.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.11.0...v2.11.1
[2.11.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.8...v2.11.0
[2.10.8]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.7...v2.10.8
[2.10.7]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.6...v2.10.7
[2.10.6]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.5...v2.10.6
[2.10.5]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.4...v2.10.5
[2.10.4]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.3...v2.10.4
[2.10.3]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.2...v2.10.3
[2.10.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.1...v2.10.2
[2.10.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.10.0...v2.10.1
[2.10.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.6...v2.10.0
[2.9.6]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.5...v2.9.6
[2.9.5]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.4...v2.9.5
[2.9.4]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.3...v2.9.4
[2.9.3]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.2...v2.9.3
[2.9.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.1...v2.9.2
[2.9.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.9.0...v2.9.1
[2.9.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.8.2...v2.9.0
[2.8.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.8.1...v2.8.2
[2.8.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.8.0...v2.8.1
[2.8.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.7.2...v2.8.0
[2.7.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.7.1...v2.7.2
[2.7.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.7.0...v2.7.1
[2.7.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.6.2...v2.7.0
[2.6.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.6.1...v2.6.2
[2.6.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.6.0...v2.6.1
[2.6.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.5.0...v2.6.0
[2.5.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.3.1...v2.4.0
[2.3.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.3...v2.3.1
[2.3.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.2.0...v2.3
[2.2.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.1.2...v2.2.0
[2.1.2]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.1.1...v2.1.2
[2.1.1]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/thomaz-ozi/ozi-ui/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/thomaz-ozi/ozi-ui/releases/tag/v2.0.0
