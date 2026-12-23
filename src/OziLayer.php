<?php

namespace OziUI\Core;

use InvalidArgumentException;

/**
 * Pedido de camada para o hospedeiro Livewire (<livewire:ozi-layer-host />), assinado pelo servidor.
 *
 * 3.x (K1 camada 5, decidido com o autor, 17/12, ozi-modal.md §11): o pedido de abrir passa pelo navegador (evento
 * Livewire), então qualquer um poderia disparar um à mão e montar qualquer componente do app com quaisquer
 * parâmetros. Por isso ele vai assinado (HMAC-SHA256 com a APP_KEY) e o hospedeiro só abre o que vem com assinatura
 * válida. `oziModal()`/`oziSidebar()` do trait WithOziLayers usam este helper; o dispatch direto também:
 *
 *     $this->dispatch(OziLayer::EVENT, ...OziLayer::modal('cliente.editar', ['id' => 5], ['title' => 'Editar']));
 */
final class OziLayer
{
    /** O evento do pedido (o aviso `ozi:modal-open` do motor é outra coisa: sai depois de abrir). */
    public const EVENT = 'ozi-layer-open';

    /** As opções de cada tipo, com o nome dos atributos sem o prefixo (camelCase no PHP). */
    public const OPTIONS = [
        'modal'   => ['title', 'icon', 'id', 'keep', 'static', 'size', 'scroll'],
        'sidebar' => ['title', 'icon', 'id', 'keep', 'static', 'position', 'width', 'height', 'noBackdrop'],
    ];

    /**
     * As opções dos diálogos prontos (K2 camada 3, ozi-modal-dialogos.md §8 ponto 3): os nomes da API
     * OZI.behaviors.alert.open()/OZI.behaviors.confirm.ask() (desde a K3 camada 2, #68: o alert é do ozi-alert e o
     * confirm do ozi-confirm).
     */
    public const DIALOG_OPTIONS = ['title', 'variant', 'icon', 'okText', 'cancelText', 'size'];

    /**
     * As opções do aviso no canto (K3 camada 2, ozi-notify.md §8 ponto 4): os nomes da API OZI.modules.notify, os
     * mesmos campos da ação `notify` (D2). `html: true` só com HTML que o SEU servidor montou, nunca com dado de usuário.
     */
    public const NOTIFY_OPTIONS = ['type', 'title', 'duration', 'closable', 'icon', 'position', 'html'];

    /** Os tipos do aviso (`danger` é sinônimo de `error`). */
    public const NOTIFY_TYPES = ['info', 'success', 'warning', 'error', 'danger'];

    /** As posições do aviso. */
    public const NOTIFY_POSITIONS = ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-center', 'bottom-end'];

    /**
     * O pedido de um diálogo pronto (`oziAlert()`/`oziConfirm()` do trait), para o `OziLayerHost.dialog()` do navegador.
     * Sem assinatura (decidido com o autor): o `then`/`else` é método público do próprio componente, que qualquer cliente
     * já pode chamar. Confirmação não é autorização: o método confere a permissão de novo.
     *
     * @return array{kind:string, message:string, options:array, then:?string, params:array, else:?string, elseParams:array}
     */
    public static function dialog(string $kind, string $message, array $options = [], ?string $then = null,
                                  array $params = [], ?string $else = null, array $elseParams = []): array
    {
        if ($kind !== 'alert' && $kind !== 'confirm') {
            throw new InvalidArgumentException("ozi-dialog: kind \"{$kind}\" (use alert or confirm)");
        }
        $unknown = array_diff(array_keys($options), self::DIALOG_OPTIONS);
        if ($unknown) {
            throw new InvalidArgumentException('ozi-dialog: unknown ' . $kind . ' option(s): ' . implode(', ', $unknown)
                . ' (known: ' . implode(', ', self::DIALOG_OPTIONS) . ')');
        }
        if ($kind === 'confirm' && ($then === null || trim($then) === '')) {
            throw new InvalidArgumentException('ozi-dialog: confirm needs "then" (the method to call when confirmed)');
        }
        foreach (['then' => $then, 'else' => $else] as $key => $method) {
            if ($method !== null && !preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $method)) {
                throw new InvalidArgumentException("ozi-dialog: \"{$key}\" must be a method name, got \"{$method}\"");
            }
        }

        return [
            'kind'       => $kind,
            'message'    => $message,
            'options'    => (object) $options,
            'then'       => $kind === 'confirm' ? $then : null,
            'params'     => array_values($params),
            'else'       => $kind === 'confirm' ? $else : null,
            'elseParams' => array_values($elseParams),
        ];
    }

    /**
     * O JavaScript do `$this->js()`: o `OziLayerHost.dialog($wire, pedido)`; sem o layer-host na página, o diálogo
     * nativo do navegador com aviso no console (a mensagem nunca se perde calada).
     */
    public static function dialogJs(array $request): string
    {
        $json = json_encode($request, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
            | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);

        return '(function (r, w) {'
            . ' if (window.OziLayerHost && window.OziLayerHost.dialog) return window.OziLayerHost.dialog(w, r);'
            . ' console.warn("[OZI] oziAlert()/oziConfirm() sem o layer-host do ozi-ui (grupo livewire no @oziScripts): diálogo nativo");'
            . ' if (r.kind === "alert") { window.alert(r.message); return; }'
            . ' var ok = window.confirm(r.message) === true, m = ok ? r.then : r["else"];'
            . ' if (m) (w.$call || w.call).apply(w, [m].concat((ok ? r.params : r.elseParams) || []));'
            . ' })(' . $json . ', $wire)';
    }

    /**
     * O pedido do aviso no canto (`oziNotify()` do trait), para o `OziLayerHost.notify()` do navegador. Opção, tipo ou
     * posição desconhecidos falham alto aqui (no PHP o erro aparece no teste e no log; no navegador seria só um aviso).
     *
     * @return array{message:string, options:object}
     */
    public static function notify(string $message, array $options = []): array
    {
        $unknown = array_diff(array_keys($options), self::NOTIFY_OPTIONS);
        if ($unknown) {
            throw new InvalidArgumentException('ozi-notify: unknown option(s): ' . implode(', ', $unknown)
                . ' (known: ' . implode(', ', self::NOTIFY_OPTIONS) . ')');
        }
        if (isset($options['type']) && !in_array($options['type'], self::NOTIFY_TYPES, true)) {
            throw new InvalidArgumentException('ozi-notify: type "' . $options['type'] . '" (use ' . implode(', ', self::NOTIFY_TYPES) . ')');
        }
        if (isset($options['position']) && !in_array($options['position'], self::NOTIFY_POSITIONS, true)) {
            throw new InvalidArgumentException('ozi-notify: position "' . $options['position'] . '" (use ' . implode(', ', self::NOTIFY_POSITIONS) . ')');
        }
        if (isset($options['duration']) && (!is_int($options['duration']) || $options['duration'] < 0)) {
            throw new InvalidArgumentException('ozi-notify: duration must be an int >= 0 (milliseconds; 0 = stays)');
        }
        foreach (['closable', 'html'] as $flag) {
            if (isset($options[$flag]) && !is_bool($options[$flag])) {
                throw new InvalidArgumentException("ozi-notify: \"{$flag}\" must be a bool");
            }
        }
        if (isset($options['icon']) && !is_string($options['icon']) && $options['icon'] !== false) {
            throw new InvalidArgumentException('ozi-notify: "icon" must be a string (icon classes) or false');
        }

        return ['message' => $message, 'options' => (object) $options];
    }

    /**
     * O JavaScript do `$this->js()` do `oziNotify()`: o `OziLayerHost.notify(pedido)`; sem o layer-host na página, o
     * `OZI.modules.notify` direto e, sem ele também, o console com aviso (a mensagem nunca se perde calada).
     */
    public static function notifyJs(array $request): string
    {
        $json = json_encode($request, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
            | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);

        return '(function (r) {'
            . ' if (window.OziLayerHost && window.OziLayerHost.notify) return window.OziLayerHost.notify(r);'
            . ' var n = window.OZI && window.OZI.modules && window.OZI.modules.notify;'
            . ' if (typeof n === "function") return n(r.message, r.options);'
            . ' console.warn("[OZI] oziNotify() sem o ozi-notify (chave notify no @oziScripts): " + r.message);'
            . ' })(' . $json . ')';
    }

    /** @return array{type:string, name:string, params:array, options:array, signature:string} */
    public static function modal(string $component, array $params = [], array $options = []): array
    {
        return self::request('modal', $component, $params, $options);
    }

    /** @return array{type:string, name:string, params:array, options:array, signature:string} */
    public static function sidebar(string $component, array $params = [], array $options = []): array
    {
        return self::request('sidebar', $component, $params, $options);
    }

    /** @return array{type:string, name:string, params:array, options:array, signature:string} */
    public static function request(string $type, string $component, array $params = [], array $options = []): array
    {
        if (!isset(self::OPTIONS[$type])) {
            throw new InvalidArgumentException("ozi-layer: type \"{$type}\" (use modal or sidebar)");
        }
        if (trim($component) === '') {
            throw new InvalidArgumentException('ozi-layer: component is empty');
        }
        $unknown = array_diff(array_keys($options), self::OPTIONS[$type]);
        if ($unknown) {
            throw new InvalidArgumentException('ozi-layer: unknown ' . $type . ' option(s): ' . implode(', ', $unknown)
                . ' (known: ' . implode(', ', self::OPTIONS[$type]) . ')');
        }
        // a chave é "name", não "component": o dispatch do Livewire toma component/to como o alvo do evento
        $payload = ['type' => $type, 'name' => $component, 'params' => $params, 'options' => $options];
        $payload['signature'] = self::sign($payload);

        return $payload;
    }

    /** A assinatura de type + name + params + options (o resto do array não conta). */
    public static function sign(array $payload): string
    {
        return hash_hmac('sha256', self::canonical($payload), self::key());
    }

    public static function verify(array $payload, ?string $signature): bool
    {
        return is_string($signature) && $signature !== '' && hash_equals(self::sign($payload), $signature);
    }

    /**
     * O mesmo texto antes e depois da ida ao navegador: o JSON reordena as chaves numéricas e transforma 1.0 em 1,
     * então as chaves são ordenadas e o float inteiro vira int.
     */
    private static function canonical(array $payload): string
    {
        $data = [
            'type'      => (string) ($payload['type'] ?? ''),
            'name' => (string) ($payload['name'] ?? ''),
            'params'    => self::normalize($payload['params'] ?? []),
            'options'   => self::normalize($payload['options'] ?? []),
        ];

        return (string) json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    }

    private static function normalize(mixed $value): mixed
    {
        if (is_float($value) && floor($value) === $value && abs($value) < PHP_INT_MAX) {
            return (int) $value;
        }
        if (!is_array($value)) {
            return $value;
        }
        if (!array_is_list($value)) {
            ksort($value, SORT_STRING);
        }

        return array_map([self::class, 'normalize'], $value);
    }

    private static function key(): string
    {
        return 'ozi-layer|' . (string) config('app.key');
    }
}
