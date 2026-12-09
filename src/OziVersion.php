<?php

namespace OziUI\Core;

/**
 * Versão do pacote instalado (3.x, decisão #56): sem campo "version" no composer.json, a versão vem
 * só da tag, lida pelo Composer\InstalledVersions. Fonte única para o ?v= dos assets (OziAssets) e
 * para o ozi:upgrade.
 *
 *   instalado por tag      pretty "v3.0.0-alpha.1" → release "3.0.0-alpha.1"
 *   instalado por branch   pretty "3.x-dev" + reference → sem release; cacheKey "3.x-dev.b18d7ba"
 *   sem InstalledVersions  → cacheKey "dev", label "?"
 */
final class OziVersion
{
    public const PACKAGE = 'ozi-ui/core';

    /** Lançamento: X.Y.Z ou pré-release X.Y.Z-alpha|beta|rc.N (ordenáveis por version_compare). */
    public const RELEASE = '/^\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/';

    /** @var array{0:?string,1:?string}|null  só para testes */
    private static ?array $fake = null;

    /** Versão de lançamento sem o "v" da tag; null num branch de desenvolvimento ou se desconhecida. */
    public static function release(?string $pretty = null): ?string
    {
        $v = ltrim((string) ($pretty ?? self::read()[0]), 'v');
        return preg_match(self::RELEASE, $v) ? $v : null;
    }

    /** Valor do ?v= dos assets: o lançamento; num branch, branch + hash curto; senão "dev". */
    public static function cacheKey(?string $pretty = null, ?string $reference = null): string
    {
        [$pretty, $reference] = self::pick($pretty, $reference);
        if ($release = self::release($pretty)) return $release;
        if ($pretty === null || $pretty === '') return 'dev';
        $hash = self::short($reference);
        return $hash !== '' ? $pretty . '.' . $hash : $pretty;
    }

    /** Texto para pessoas: "3.0.0-alpha.1", "3.x-dev (b18d7ba)" ou "?". */
    public static function label(?string $pretty = null, ?string $reference = null): string
    {
        [$pretty, $reference] = self::pick($pretty, $reference);
        if ($release = self::release($pretty)) return $release;
        if ($pretty === null || $pretty === '') return '?';
        $hash = self::short($reference);
        return $hash !== '' ? $pretty . ' (' . $hash . ')' : $pretty;
    }

    /** Branch de desenvolvimento (instalado, mas sem versão de lançamento). */
    public static function isDev(?string $pretty = null): bool
    {
        $pretty ??= self::read()[0];
        return $pretty !== null && $pretty !== '' && self::release($pretty) === null;
    }

    /** Testes: simula o que o InstalledVersions diria (pretty null = pacote não instalado). */
    public static function fake(?string $pretty, ?string $reference = null): void
    {
        self::$fake = [$pretty, $reference];
    }

    /** Testes: volta a ler o InstalledVersions. */
    public static function reset(): void
    {
        self::$fake = null;
    }

    /** Valores passados (testes) ou os do InstalledVersions. @return array{0:?string,1:?string} */
    private static function pick(?string $pretty, ?string $reference): array
    {
        return $pretty === null ? self::read() : [$pretty, $reference];
    }

    /** @return array{0:?string,1:?string} [pretty_version, reference] */
    private static function read(): array
    {
        if (self::$fake !== null) return self::$fake;
        if (!class_exists(\Composer\InstalledVersions::class)
            || !\Composer\InstalledVersions::isInstalled(self::PACKAGE)) {
            return [null, null];
        }
        return [
            \Composer\InstalledVersions::getPrettyVersion(self::PACKAGE),
            \Composer\InstalledVersions::getReference(self::PACKAGE),
        ];
    }

    private static function short(?string $reference): string
    {
        return preg_match('/^[0-9a-f]{7,}$/i', (string) $reference) ? substr((string) $reference, 0, 7) : '';
    }
}
