<?php

namespace OziUI\Core\Tests;

use OziUI\Core\OziVersion;

/**
 * Versão do pacote na 3.x (#56): sem campo "version", vem da tag pelo InstalledVersions.
 */
class OziVersionTest extends TestCase
{
    private const REF = 'b18d7ba397584bf0b905a30254bea2363da503ee';

    public function test_release_strips_the_tag_v_and_accepts_prereleases(): void
    {
        $this->assertSame('3.0.0', OziVersion::release('v3.0.0'));
        $this->assertSame('3.0.0-alpha.1', OziVersion::release('v3.0.0-alpha.1'));
        $this->assertSame('3.0.0-beta.12', OziVersion::release('3.0.0-beta.12'));
        $this->assertSame('3.1.0-rc.2', OziVersion::release('v3.1.0-rc.2'));
    }

    public function test_branches_and_unknown_are_not_releases(): void
    {
        $this->assertNull(OziVersion::release('3.x-dev'));
        $this->assertNull(OziVersion::release('dev-main'));
        $this->assertNull(OziVersion::release('3.0.0-dev'));
        $this->assertNull(OziVersion::release(''));
    }

    public function test_cache_key(): void
    {
        $this->assertSame('3.0.0-alpha.1', OziVersion::cacheKey('v3.0.0-alpha.1', self::REF));
        $this->assertSame('3.x-dev.b18d7ba', OziVersion::cacheKey('3.x-dev', self::REF));
        $this->assertSame('3.x-dev', OziVersion::cacheKey('3.x-dev', null), 'sem hash válido, só o branch');
        OziVersion::fake(null);
        $this->assertSame('dev', OziVersion::cacheKey());
    }

    public function test_label(): void
    {
        $this->assertSame('3.0.0', OziVersion::label('v3.0.0', self::REF));
        $this->assertSame('3.x-dev (b18d7ba)', OziVersion::label('3.x-dev', self::REF));
        OziVersion::fake(null);
        $this->assertSame('?', OziVersion::label());
        $this->assertFalse(OziVersion::isDev());
    }

    public function test_is_dev(): void
    {
        OziVersion::fake('3.x-dev', self::REF);
        $this->assertTrue(OziVersion::isDev());
        OziVersion::fake('v3.0.0-beta.1', self::REF);
        $this->assertFalse(OziVersion::isDev());
    }

    /** O ozi:upgrade ordena com version_compare: alpha < beta < rc < final. */
    public function test_prereleases_order_with_version_compare(): void
    {
        $vs = ['3.0.0', '3.0.0-rc.1', '2.14.0', '3.0.0-beta.2', '3.0.0-alpha.10', '3.0.0-alpha.2', '3.0.0-beta.10'];
        usort($vs, 'version_compare');
        $this->assertSame(['2.14.0', '3.0.0-alpha.2', '3.0.0-alpha.10', '3.0.0-beta.2', '3.0.0-beta.10', '3.0.0-rc.1', '3.0.0'], $vs);
    }
}
