<?php

namespace OziUI\Core\Tests;

use Illuminate\Support\Facades\Artisan;
use OziUI\Core\Commands\OziAgentsCommand as Agents;

/** `ozi:agents` (3.x, B31): mostra as regras; com --write, grava no AGENTS.md só entre as marcas. */
class OziAgentsCommandTest extends TestCase
{
    private string $file;

    protected function setUp(): void
    {
        parent::setUp();
        $this->file = base_path('AGENTS.md');
        @unlink($this->file);
    }

    protected function tearDown(): void
    {
        @unlink($this->file);
        parent::tearDown();
    }

    private function block(): string
    {
        return Agents::START . "\n" . Agents::text() . "\n" . Agents::END;
    }

    /** @return array{0:int,1:string} */
    private function write(?string $before = null): array
    {
        if ($before !== null) file_put_contents($this->file, $before);
        $exit = Artisan::call('ozi:agents', ['--write' => true, '--lang' => 'en']);

        return [$exit, Artisan::output()];
    }

    public function test_it_only_shows_the_text(): void
    {
        $this->assertSame(0, Artisan::call('ozi:agents'));
        $this->assertSame($this->block(), trim(str_replace("\r\n", "\n", Artisan::output())));
        $this->assertFileDoesNotExist($this->file);
    }

    public function test_it_creates_the_file_and_runs_again_without_changes(): void
    {
        [$exit, $out] = $this->write();
        $this->assertSame(0, $exit);
        $this->assertStringContainsString('created', $out);
        $this->assertSame($this->block() . "\n", file_get_contents($this->file));

        [$exit, $out] = $this->write();
        $this->assertSame(0, $exit);
        $this->assertStringContainsString('already has the rules', $out);
    }

    public function test_it_goes_after_the_text_of_the_app(): void
    {
        $this->write("# My app\n\nUse tabs.\n");
        $this->assertSame("# My app\n\nUse tabs.\n\n" . $this->block() . "\n", file_get_contents($this->file));
    }

    public function test_it_changes_only_what_is_between_the_marks(): void
    {
        $this->write("# My app  \n\n" . Agents::START . "\nold \$1 text\n" . Agents::END . "\n\n## Mine\n\n");
        $this->assertSame("# My app  \n\n" . $this->block() . "\n\n## Mine\n\n", file_get_contents($this->file));
    }

    public function test_it_keeps_windows_line_breaks(): void
    {
        $this->write("# My app\r\n\r\n" . Agents::START . "\r\nold\r\n" . Agents::END . "\r\nend\r\n");
        $new = file_get_contents($this->file);
        $this->assertSame("# My app\r\n\r\n" . str_replace("\n", "\r\n", $this->block()) . "\r\nend\r\n", $new);
        $this->assertStringContainsString('already has the rules', $this->write()[1]);
    }

    public function test_with_broken_marks_it_writes_nothing(): void
    {
        [$s, $e] = [Agents::START, Agents::END];
        foreach (["a {$s} b", "a {$e} b", "{$e} a {$s}", "{$s} a {$s} b {$e}", "{$s} a {$e} b {$e}"] as $text) {
            [$exit, $out] = $this->write($text);
            $this->assertSame(1, $exit, $text);
            $this->assertStringContainsString('Nothing was written', $out);
            $this->assertSame($text, file_get_contents($this->file));
        }
    }

    public function test_it_does_not_repeat_what_boost_wrote(): void
    {
        $text = "<laravel-boost-guidelines>\n" . Agents::text() . "\n</laravel-boost-guidelines>\n";
        [$exit, $out] = $this->write($text);
        $this->assertSame(0, $exit);
        $this->assertStringContainsString('Boost', $out);
        $this->assertSame($text, file_get_contents($this->file));
    }

    public function test_it_does_not_touch_a_file_that_is_not_utf8(): void
    {
        $text = "\xFF\xFE" . mb_convert_encoding('# Olá', 'UTF-16LE', 'UTF-8');
        $this->assertSame(1, $this->write($text)[0]);
        $this->assertSame($text, file_get_contents($this->file));
    }

    /** @return string saída do ozi:upgrade */
    private function upgrade(string $before, array $opts = []): string
    {
        file_put_contents($this->file, $before);
        Artisan::call('ozi:upgrade', ['--no-lint' => true, '--lang' => 'en'] + $opts);

        return Artisan::output();
    }

    public function test_the_upgrade_keeps_the_rules_up_to_date(): void
    {
        $old = "# My app\n" . Agents::START . "\nold\n" . Agents::END . "\nend\n";
        $this->assertStringContainsString('would be updated', $this->upgrade($old, ['--dry-run' => true]));
        $this->assertSame($old, file_get_contents($this->file));

        $this->assertStringContainsString('ozi-ui rules updated', $this->upgrade($old));
        $this->assertSame("# My app\n" . $this->block() . "\nend\n", file_get_contents($this->file));
        $this->assertStringNotContainsString('AGENTS.md', $this->upgrade(file_get_contents($this->file)), 'em dia: nada a dizer');
    }

    public function test_the_upgrade_only_touches_what_ozi_agents_wrote(): void
    {
        $this->assertStringNotContainsString('AGENTS.md', $this->upgrade("# My app\n"));
        $this->assertSame("# My app\n", file_get_contents($this->file));

        $broken = 'a ' . Agents::START . ' b';
        $this->assertStringContainsString('marks are broken', $this->upgrade($broken));
        $this->assertSame($broken, file_get_contents($this->file));

        unlink($this->file);
        Artisan::call('ozi:upgrade', ['--no-lint' => true]);
        $this->assertFileDoesNotExist($this->file);
    }
}
