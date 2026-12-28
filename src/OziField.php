<?php

namespace OziUI\Core;

use BackedEnum;
use Carbon\CarbonInterval;
use DateInterval;
use DateTimeInterface;
use Illuminate\Contracts\Support\MessageBag;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\HtmlString;
use Illuminate\Support\Str;
use Illuminate\Support\ViewErrorBag;
use Illuminate\View\ComponentAttributeBag;
use InvalidArgumentException;
use Traversable;
use UnitEnum;

/**
 * O que os componentes Blade <x-ozi-*> têm em comum (3.x, B13): nome, id, erro, dica, valor e classes de um campo,
 * e a leitura do `:options`. Interno: o contrato público são as tags e os atributos data-ozi-*.
 */
final class OziField
{
    /** Classes por tema. `default` e `tailwind`: o visual básico do pacote (ozi-validate.css), trocável no config. */
    private const CLASSES = [
        'bootstrap5' => ['field' => 'mb-3', 'label' => 'form-label', 'input' => 'form-control', 'hint' => 'form-text',
            'check' => 'form-check', 'checkInput' => 'form-check-input', 'checkLabel' => 'form-check-label'],
        'default'    => ['field' => 'ozi-field', 'label' => 'ozi-label', 'input' => 'ozi-input', 'hint' => 'ozi-hint',
            'check' => 'ozi-check', 'checkInput' => '', 'checkLabel' => ''],
    ];

    /** Tipos de <input> em que `value` é o que a pessoa escreveu. Senha fica de fora: nunca volta para a página. */
    private const TEXT_TYPES = ['text', 'email', 'url', 'tel', 'search', 'number', 'range', 'color',
        'date', 'time', 'datetime-local', 'month', 'week'];

    private function __construct(
        public readonly string $name,
        public readonly string $id,
        public readonly ?string $error,
        public readonly ?string $hintId,
        /** Ligado a um modelo do navegador (wire:model, x-model): o valor não sai no HTML. */
        public readonly bool $bound,
    ) {
    }

    public static function make(string $tag, ?string $name, ?string $id, mixed $hint, ComponentAttributeBag $attributes, mixed $errors): self
    {
        $model = self::model($attributes);
        // `tags[]` é só o jeito do HTML de mandar vários: o campo é "tags"
        $name = preg_replace('/\[\]$/', '', trim((string) ($name ?? $model ?? '')));
        if ($name === '') {
            throw new InvalidArgumentException("<x-ozi-{$tag}>: needs \"name\" (or wire:model)");
        }
        $id = $id !== null && $id !== '' ? $id : 'ozi-' . trim((string) preg_replace('/[^A-Za-z0-9_-]+/', '-', $name), '-');

        return new self($name, $id, self::error($errors, array_filter([$model, self::dotted($name)])),
            self::filled($hint) ? $id . '-hint' : null, $model !== null || $attributes->has('x-model'));
    }

    /** Propriedade do wire:model (com qualquer modificador), ou null. */
    private static function model(ComponentAttributeBag $attributes): ?string
    {
        foreach ($attributes->getAttributes() as $key => $value) {
            if (($key === 'wire:model' || str_starts_with($key, 'wire:model.')) && is_string($value) && $value !== '') {
                return $value;
            }
        }
        return null;
    }

    /** `itens[0][uf]` → `itens.0.uf`, como o validador e o old() do Laravel chamam. */
    private static function dotted(string $name): string
    {
        return str_replace(['[', ']'], ['.', ''], $name);
    }

    private static function error(mixed $errors, array $keys): ?string
    {
        if (!$errors instanceof ViewErrorBag && !$errors instanceof MessageBag) return null;
        foreach ($keys as $key) {
            // `tags.*`: a regra de cada item de um campo múltiplo
            foreach ([$key, $key . '.*'] as $k) {
                $message = trim((string) $errors->first($k));
                if ($message !== '') return $message;
            }
        }
        return null;
    }

    public static function filled(mixed $text): bool
    {
        return $text !== null && $text !== false && trim((string) $text) !== '';
    }

    /** Classe de uma parte (`field`, `label`, `input`, `hint`, `check`, `checkInput`, `checkLabel`): config → tema. */
    public static function css(string $part): string
    {
        $own = config('ozi-ui.blade.classes.' . $part);
        if ($own !== null) return (string) $own;
        $theme = (string) config('ozi-ui.blade.theme', 'default');

        return (self::CLASSES[$theme] ?? self::CLASSES['default'])[$part];
    }

    /** Valor do campo: null com wire:model (o Livewire põe); senão o old(), depois o `:value`. */
    public function value(mixed $value): mixed
    {
        if ($this->bound) return null;
        // um registro vale pelo id (inteiro, ele sairia como JSON no HTML)
        $value = old(self::dotted($this->name), $value instanceof Model ? $value->getKey() : $value);

        return $value instanceof BackedEnum ? $value->value : $value;
    }

    /** `value` de um <input>: em senha e arquivo, nunca; em checkbox, radio e botão, é o texto da própria opção. */
    public function inputValue(string $type, mixed $value): ?string
    {
        if (in_array($type, ['password', 'file'], true)) return null;
        $value = in_array($type, self::TEXT_TYPES, true) ? $this->value($value) : ($value instanceof BackedEnum ? $value->value : $value);

        return is_scalar($value) || $value instanceof \Stringable ? (string) $value : null;
    }

    /**
     * Hora de um DateTime/Carbon (`08:00`) ou duração de um CarbonInterval/DateInterval (`01:30`, `-00:15`); segundos só
     * quando existem. O resto passa como veio: um número já quer dizer horas, como ao digitar.
     */
    public static function clock(mixed $value): mixed
    {
        if ($value instanceof DateTimeInterface) return $value->format((int) $value->format('s') === 0 ? 'H:i' : 'H:i:s');
        if (!$value instanceof DateInterval) return $value;

        // diferença entre duas datas: os dias são contados (um mês não tem tamanho fixo)
        $total = is_int($value->days) && $value->days > 0
            ? ($value->days * 86400 + $value->h * 3600 + $value->i * 60 + $value->s) * ($value->invert ? -1 : 1)
            : (int) round(CarbonInterval::instance($value)->totalSeconds);
        $s = abs($total);

        return ($total < 0 ? '-' : '') . sprintf('%02d:%02d', intdiv($s, 3600), intdiv($s, 60) % 60) . ($s % 60 ? sprintf(':%02d', $s % 60) : '');
    }

    /**
     * Propriedades do manifesto → atributos `data-ozi-{plugin}-*`. null não sai; true é a presença; false sai como
     * "false" (vence o oziConf do site); lista vira texto com vírgulas e mapa vira `a=b, c=d`.
     *
     * @param array<string,mixed> $props
     * @return array<string,string>
     */
    public static function data(string $plugin, array $props): array
    {
        $out = [];
        foreach ($props as $key => $value) {
            if ($value === null) continue;
            if (is_array($value)) {
                $list  = array_is_list($value);
                $value = implode(', ', array_map(static fn ($k, $v) => $list ? (string) $v : $k . '=' . $v, array_keys($value), $value));
            }
            $out["data-ozi-{$plugin}-{$key}"] = $value === true ? '' : ($value === false ? 'false' : (string) $value);
        }
        return $out;
    }

    /** @return array<string,string> obrigatório e mensagem, os mesmos em todo componente */
    public static function required(mixed $required, mixed $message): array
    {
        $out = [];
        if ($required !== null && $required !== false && !in_array(strtolower((string) $required), ['false', '0', 'no', 'off'], true)) {
            $out['data-ozi-required'] = '';
        }
        if (self::filled($message)) $out['data-ozi-required-message'] = (string) $message;

        return $out;
    }

    // ─── :options ────────────────────────────────────────────────────────────────────────────────

    /**
     * A lista do `:options` como o componente lê: `[['value' => …, 'label' => …], …]`, na ordem recebida. Um registro só
     * (Model) é a lista de um item: a opção atual de um campo com busca remota.
     *
     * @param array{value?:?string,label?:?string,subLabel?:?string,image?:?string,group?:?string} $fields  nomes dos campos
     * @return array<int,array<string,mixed>>
     */
    public static function options(string $tag, mixed $options, array $fields = []): array
    {
        if ($options === null) return [];
        if ($options instanceof Model) $options = [$options];
        if ($options instanceof Traversable) $options = iterator_to_array($options);
        if (!is_array($options)) {
            throw new InvalidArgumentException("<x-ozi-{$tag}>: :options must be an array or a Collection, got " . get_debug_type($options));
        }

        $fields = array_filter($fields, static fn ($f) => $f !== null && $f !== '');
        $list   = array_is_list($options);
        $out    = [];
        foreach ($options as $key => $item) {
            $out[] = self::option($tag, $list, $key, $item, $fields);
        }
        return $out;
    }

    private static function option(string $tag, bool $list, int|string $key, mixed $item, array $fields): array
    {
        if ($item instanceof UnitEnum) {
            return ['value' => $item instanceof BackedEnum ? $item->value : $item->name,
                    'label' => method_exists($item, 'label') ? (string) $item->label() : $item->name];
        }
        if ($item === null || is_scalar($item) || $item instanceof \Stringable && !$item instanceof Model) {
            return ['value' => $list ? (is_scalar($item) ? $item : (string) $item) : $key, 'label' => (string) $item];
        }
        // array já no formato do componente: vai inteiro (preço, telefone… para o template)
        if (is_array($item) && !isset($fields['label'])) {
            if (array_key_exists('value', $item) && array_key_exists('label', $item)) return $item;
            throw new InvalidArgumentException("<x-ozi-{$tag}>: each array in :options needs \"value\" and \"label\""
                . ' (or name the fields: option-value="id" option-label="name")');
        }
        if (!isset($fields['label'])) {
            throw new InvalidArgumentException("<x-ozi-{$tag}>: :options has " . get_debug_type($item)
                . ' items; say which field is the text: option-label="name"');
        }

        // de um registro só saem os campos nomeados: nada do resto vai para o HTML
        $value = isset($fields['value']) ? data_get($item, $fields['value'])
            : ($item instanceof Model ? $item->getKey() : data_get($item, is_array($item) && array_key_exists('value', $item) ? 'value' : 'id'));
        if ($value === null) {
            throw new InvalidArgumentException("<x-ozi-{$tag}>: an item in :options has no value"
                . ' (field "' . ($fields['value'] ?? 'id') . '"); use option-value="field"');
        }
        $out = ['value' => self::plain($value)];
        foreach (['label', 'subLabel', 'image', 'group'] as $part) {
            if (!isset($fields[$part])) continue;
            $text = self::plain(data_get($item, $fields[$part]));
            if ($part === 'label' || $text !== null) $out[$part] = (string) $text;
        }
        return $out;
    }

    private static function plain(mixed $value): mixed
    {
        if ($value instanceof Model) return $value->getKey();
        if ($value instanceof BackedEnum) return $value->value;
        if ($value instanceof UnitEnum) return $value->name;

        return $value === null || is_scalar($value) ? $value : (string) $value;
    }

    /** Marca o que já vem escolhido (fora do Livewire: `:value` e old()). null = a lista decide sozinha. */
    public static function select(array $options, mixed $value, string $key = 'value'): array
    {
        if ($value === null) return $options;
        if ($value instanceof Traversable) $value = iterator_to_array($value);
        $picked = array_map(static fn ($v) => (string) self::plain($v), is_array($value) ? $value : [$value]);

        return array_map(static function (array $o) use ($picked, $key) {
            $o['selected'] = in_array((string) ($o[$key] ?? ''), $picked, true);
            return $o;
        }, $options);
    }

    /**
     * Lista com os nomes do app (`as="value=id, label=nome"`): só arrays, porque ela sai inteira no HTML.
     *
     * @return array<int,array<string,mixed>>
     */
    public static function aliased(string $tag, mixed $options, string|array $as, mixed $value): array
    {
        if ($options === null) return [];
        if ($options instanceof Model) $options = [$options];
        $options = array_values($options instanceof Traversable ? iterator_to_array($options) : (array) $options);
        foreach ($options as $item) {
            if (!is_array($item)) {
                throw new InvalidArgumentException("<x-ozi-{$tag}>: with \"as\", :options takes arrays only, got " . get_debug_type($item)
                    . '; for records use option-value / option-label');
            }
        }
        return self::select($options, $value, self::alias($as, 'value'));
    }

    /** Nome do app para um campo da opção (`as="value=id, label=nome"`); sem `as`, o próprio. */
    public static function alias(string|array|null $as, string $part): string
    {
        if (is_array($as)) return (string) ($as[$part] ?? $part);

        return preg_match('/(?:^|,)\s*' . $part . '\s*=\s*([^,\s]+)/', (string) $as, $m) ? $m[1] : $part;
    }

    /** Valores pedidos que não estão na lista, separados por vírgula (o JS avisa em desenvolvimento), ou null. */
    public static function missing(array $options, mixed $value, string $key = 'value'): ?string
    {
        if ($value instanceof Traversable) $value = iterator_to_array($value);
        $wanted = array_map(static fn ($v) => (string) self::plain($v), is_array($value) ? $value : [$value]);
        $gone   = array_diff(array_filter($wanted, static fn ($v) => $v !== ''), array_map(static fn ($o) => (string) ($o[$key] ?? ''), $options));

        return $gone ? implode(', ', $gone) : null;
    }

    /** JSON que pode ficar dentro de um <script> (sem `</script>` nem `<!--`). */
    public static function json(array $options): HtmlString
    {
        return new HtmlString(json_encode($options, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR));
    }

    // ─── <x-ozi-alert> ───────────────────────────────────────────────────────────────────────────

    private const ALERT_TYPES = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'];

    /** Tipo do alert; `error` = `danger`, como no oziNotify(). */
    public static function alertType(string $type): string
    {
        if ($type === 'error') return 'danger';
        if (in_array($type, self::ALERT_TYPES, true)) return $type;
        throw new InvalidArgumentException("<x-ozi-alert>: unknown type \"{$type}\"; use " . implode(', ', self::ALERT_TYPES) . ' or error');
    }

    /** Texto do alert (string) ou itens da lista (array); vazio = ''. */
    public static function message(mixed $message): string|array
    {
        if ($message instanceof ViewErrorBag || $message instanceof MessageBag) $message = $message->all();
        if ($message instanceof Traversable) $message = iterator_to_array($message);
        if (is_array($message)) {
            return array_values(array_map('strval', array_filter($message, static fn ($m) => self::filled($m)))) ?: '';
        }
        return self::filled($message) ? (string) $message : '';
    }

    /** Há conteúdo na tag? Espaço e comentário HTML (o Livewire deixa os dele) não contam. */
    public static function hasContent(mixed $slot): bool
    {
        return trim((string) preg_replace('/<!--.*?-->/s', '', (string) $slot)) !== '';
    }

    // ─── <x-ozi-field> ───────────────────────────────────────────────────────────────────────────

    /**
     * Liga o campo que o app pôs na moldura ao label e à dica. Sem `id` no campo, escreve o da moldura; com `id`, o
     * label passa a usar esse. Vários rádios ou caixas: a moldura vira o grupo (`group`), sem `for`.
     *
     * @return array{html:HtmlString,id:?string,group:bool}
     */
    public function wire(string $html): array
    {
        $attrs = '(?:[^"\'>]|"[^"]*"|\'[^\']*\')*';
        preg_match_all('/<(input|select|textarea)\b(' . $attrs . ')>/i', $html, $tags, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
        $tags = array_values(array_filter($tags, static fn ($t) => !preg_match('/\stype\s*=\s*["\']?hidden\b/i', $t[2][0])));
        $many = array_filter($tags, static fn ($t) => preg_match('/\stype\s*=\s*["\']?(radio|checkbox)\b/i', $t[2][0]) === 1);
        if (!$tags || count($many) > 1) return ['html' => new HtmlString($html), 'id' => null, 'group' => count($many) > 1];

        [$name, $rest] = [$tags[0][1], $tags[0][2][0]];
        $id  = $this->id;
        $add = '';
        if (preg_match('/\sid\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))/i', $rest, $own)) $id = html_entity_decode(end($own));
        else $add .= ' id="' . e($id) . '"';
        if ($this->hintId !== null && !preg_match('/\saria-describedby\s*=/i', $rest)) $add .= ' aria-describedby="' . e($this->hintId) . '"';

        return ['html' => new HtmlString(substr_replace($html, $add, $name[1] + strlen($name[0]), 0)), 'id' => $id, 'group' => false];
    }
}
