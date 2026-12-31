<?php

namespace OziUI\Core\Commands;

use Illuminate\Support\Str;

/**
 * As opções das tags `<x-ozi-*>` nas views do app (3.x, OZI-W006, no `ozi:check --lint`).
 *
 * O Blade não reclama de uma opção que não existe: ela vira um atributo HTML sem efeito. Aqui cada nome escrito na tag
 * é conferido com o `@props` do arquivo dela (o do app, em resources/views/components, vence o do pacote) e com os
 * atributos HTML que fazem sentido no elemento que a tag escreve.
 */
final class OziTagLint
{
    /** Valem em qualquer elemento. */
    private const HTML = ['accesskey', 'autofocus', 'class', 'contenteditable', 'dir', 'draggable', 'hidden', 'id', 'inert', 'lang',
        'nonce', 'popover', 'role', 'slot', 'spellcheck', 'style', 'tabindex', 'title', 'translate'];

    /** Só nas tags que escrevem um campo nativo: num select ou numa lista de caixas não teriam efeito. */
    private const FIELD = ['accept', 'alt', 'autocapitalize', 'autocomplete', 'autocorrect', 'capture', 'checked', 'cols', 'dirname',
        'disabled', 'enterkeyhint', 'form', 'height', 'inputmode', 'list', 'max', 'maxlength', 'min', 'minlength', 'multiple',
        'pattern', 'placeholder', 'readonly', 'required', 'rows', 'size', 'src', 'step', 'width', 'wrap'];

    private const FIELD_TAGS = ['input', 'time', 'autocomplete', 'editor', 'auth-pass', 'auth-confirm'];

    /** @var array<string,list<string>|null> */
    private array $props = [];

    /** @return list<array{line:int,tag:string,name:string,props:list<string>,suggest:list<string>}> */
    public function check(string $src): array
    {
        $src = self::withoutComments($src);

        $found = [];
        preg_match_all('/<x-ozi-([a-z][a-z0-9-]*)(?=[\s\/>])/', $src, $tags, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
        foreach ($tags as [[$open, $at], [$tag]]) {
            $props = $this->propsOf($tag);
            if ($props === null) continue;
            foreach (self::attributes($src, $at + strlen($open)) as [$name, $pos]) {
                if ($this->exists($tag, $name, $props)) continue;
                $found[] = ['line' => substr_count($src, "\n", 0, $pos) + 1, 'tag' => $tag, 'name' => $name, 'props' => $props,
                    'suggest' => self::suggest($name, $props)];
            }
        }

        return $found;
    }

    /**
     * Os ozi-select da view que não escolhem o submit-mode: na 3.0 eles enviam só o valor. Nome montado em tempo de execução
     * fica de fora (não dá para saber o campo).
     *
     * @return list<array{line:int,field:string,attr:string,extra:list<string>}>
     */
    public static function selectsWithoutMode(string $src): array
    {
        if (!str_contains($src, 'ozi-select')) return [];
        $src = self::withoutComments($src);
        $out = [];
        preg_match_all('/<([a-z][\w.-]*)(?=[\s\/>])/', $src, $tags, PREG_SET_ORDER | PREG_OFFSET_CAPTURE);
        foreach ($tags as [[$open, $at], [$tag]]) {
            $attrs = [];
            foreach (self::attributes($src, $at + strlen($open)) as [$name, , $value]) $attrs[$name] = $value;
            [$key, $pre] = $tag === 'x-ozi-select' ? ['name', ''] : ['data-ozi-select', 'data-ozi-select-'];
            if (!array_key_exists($key, $attrs)) continue;

            $mode  = array_key_exists($pre . 'submit-mode', $attrs) ? $attrs[$pre . 'submit-mode'] : '';
            $field = array_key_exists($pre . 'submit-name', $attrs) ? $attrs[$pre . 'submit-name'] : $attrs[$key];
            if ($mode === null || in_array($mode, ['value', 'value-label'], true)) continue;
            if ($field === null || !preg_match('/^\w[\w-]*$/', $field)) continue;
            $out[] = ['line' => substr_count($src, "\n", 0, $at) + 1, 'field' => $field, 'attr' => $pre . 'submit-mode',
                'extra' => array_map('strtolower', preg_split('/[\s,]+/', (string) ($attrs[$pre . 'submit-extra'] ?? ''), -1, PREG_SPLIT_NO_EMPTY))];
        }

        return $out;
    }

    /** O que está em comentário ou em @verbatim não vira tag; as linhas continuam contando. */
    private static function withoutComments(string $src): string
    {
        $blank = static fn (array $m) => preg_replace('/[^\n]/', ' ', $m[0]);
        return (string) preg_replace_callback(['/\{\{--.*?--\}\}/s', '/@verbatim\b.*?@endverbatim\b/s'], $blank, $src);
    }

    /** @param list<string> $props */
    private function exists(string $tag, string $name, array $props): bool
    {
        // wire:model, x-on, @click, ::class, class:parte, data-*, aria-*, onclick: não são opções da tag
        if (preg_match('/^(?:[a-z][\w-]*:|x-|[@:]|data-|aria-|on[a-z]+$)/i', $name)) return true;

        return in_array(Str::kebab($name), $props, true)
            || in_array(strtolower($name), self::HTML, true)
            || (in_array($tag, self::FIELD_TAGS, true) && in_array(strtolower($name), self::FIELD, true));
    }

    /**
     * Os nomes escritos numa tag, a partir do fim do `<x-ozi-…`, até o `>` que a fecha (o que está entre aspas não conta).
     *
     * @return list<array{0:string,1:int,2:?string}> nome (sem o `:` do Blade), posição e valor (null = expressão do PHP)
     */
    private static function attributes(string $src, int $i): array
    {
        $out = [];
        $end = strlen($src);
        while ($i < $end) {
            $i += strspn($src, " \t\r\n/", $i);
            if ($i >= $end || $src[$i] === '>') break;
            // {{ $attributes }}, @class([...]) e @style([...])
            if (preg_match('/\G(?:\{\{.*?\}\}|@(?:class|style)\s*(\((?:[^()\'"]|\'[^\']*\'|"[^"]*"|(?1))*\)))/s', $src, $m, 0, $i)) {
                $i += strlen($m[0]);
                continue;
            }
            if (!preg_match('/\G([^\s=>\/"\']+)(\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]*))?/', $src, $m, 0, $i)) {
                $i++;
                continue;
            }
            // `:name="…"` e o atalho `:$name`; `::class` (do Alpine) fica como está
            $out[] = [preg_replace('/^:\$?(?=\w)/', '', $m[1]), $i,
                $m[1][0] === ':' ? null : trim(ltrim($m[2] ?? '', "= \t\r\n"), '"\'')];
            $i += strlen($m[0]);
        }

        return $out;
    }

    /** @return list<string>|null em kebab-case; null = tag que não é daqui, ou arquivo do app sem @props */
    private function propsOf(string $tag): ?array
    {
        if (array_key_exists($tag, $this->props)) return $this->props[$tag];

        // <x-ozi-alerts> repassa o que recebe para cada <x-ozi-alert>
        $name = $tag === 'alerts' ? 'alert' : $tag;
        $file = resource_path("views/components/ozi-{$name}.blade.php");
        if (!is_file($file)) $file = __DIR__ . "/../../resources/views/components/ozi-{$name}.blade.php";
        $src  = is_file($file) ? (string) file_get_contents($file) : '';
        if (!preg_match('/@props\s*(\((?:[^()\'"]|\'[^\']*\'|"[^"]*"|(?1))*\))/s', $src, $m)) return $this->props[$tag] = null;

        // 'nome' => valor, ou 'nome' solto na lista
        preg_match_all('/(?<=[\[,\n])\s*[\'"](\w+)[\'"]\s*(?==>|,|\])/', $m[1], $names);

        return $this->props[$tag] = array_values(array_unique(array_map([Str::class, 'kebab'], $names[1])));
    }

    /**
     * Quase igual (`multple`; as duas primeiras letras batem, ou `clearable` daria `creatable`, que é outra coisa); senão, o que termina igual (`placeholder` → `value-placeholder`) ou começa igual
     * (`option-text` → `option-label`).
     *
     * @param  list<string> $props
     * @return list<string>
     */
    private static function suggest(string $name, array $props): array
    {
        $name  = str_replace('_', '-', Str::kebab($name));
        $near  = array_filter($props, fn ($p) => strncmp($name, $p, 2) === 0 && levenshtein($name, $p) <= (strlen($name) > 4 ? 2 : 1));
        $tail  = array_filter($props, fn ($p) => str_ends_with($p, '-' . $name));
        $head  = array_filter($props, fn ($p) => str_contains($name, '-') && str_starts_with($p, strtok($name, '-') . '-'));

        return array_slice(array_values($near ?: $tail ?: $head), 0, 5);
    }
}
