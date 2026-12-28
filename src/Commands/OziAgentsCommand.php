<?php

namespace OziUI\Core\Commands;

use Illuminate\Console\Command;
use OziUI\Core\OziAssets;

/**
 * `php artisan ozi:agents` (3.x, B31): as regras do pacote para um assistente de IA, fora do Laravel Boost.
 *
 * O texto é o mesmo do Boost (resources/boost/guidelines/core.blade.php), sem segunda fonte.
 *
 *   - Sem opção, só mostra (com as marcas, para colar em qualquer arquivo).
 *   - Com --write, grava no AGENTS.md da raiz do app, e só entre as marcas: o resto do arquivo não muda.
 *     Marca faltando, repetida ou fora de ordem: não grava nada e diz por quê.
 */
class OziAgentsCommand extends Command
{
    use OziCommandText;

    public const START = '<!-- ozi-ui:start -->';
    public const END   = '<!-- ozi-ui:end -->';

    protected $signature   = 'ozi:agents {--write} {--lang=}';
    protected $description = '';

    public function __construct()
    {
        $l = OziAssets::normalizeLocale((string) app()->getLocale());
        $this->signature   = 'ozi:agents
        {--write : ' . $this->t('agents.opt.write', [], $l) . '}
        {--lang= : ' . $this->t('opt.lang', [], $l) . '}';
        $this->description = $this->t('agents.description', [], $l);

        parent::__construct();
    }

    public function handle(): int
    {
        $block = self::block();
        if (!$this->option('write')) {
            $this->output->writeln($block, \Symfony\Component\Console\Output\OutputInterface::OUTPUT_RAW);

            return self::SUCCESS;
        }

        $file = base_path('AGENTS.md');
        $old  = is_file($file) ? file_get_contents($file) : '';
        if ($old === false || !mb_check_encoding($old, 'UTF-8')) return $this->refuse('agents.unreadable');

        $starts = substr_count($old, self::START);
        $ends   = substr_count($old, self::END);
        if ($starts === 0 && $ends === 0) {
            // o Boost também escreve no AGENTS.md: com o texto lá, um segundo só faria o assistente ler dobrado
            if (str_contains($old, strtok(self::text(), "\n"))) {
                $this->line('  ' . $this->t('agents.boost'));

                return self::SUCCESS;
            }
            $new = trim($old) === '' ? $block . "\n" : rtrim($old) . self::eol($old, "\n\n" . $block . "\n");
        } else {
            $new = self::replace($old);
            if ($new === null) return $this->refuse('agents.marks');
        }
        if ($new === $old) {
            $this->line('  <fg=green>✔</> ' . $this->t('agents.same'));

            return self::SUCCESS;
        }
        if (@file_put_contents($file, $new) === false) return $this->refuse('agents.not_written');
        $this->line('  <fg=green>✔</> ' . $this->t($old === '' ? 'agents.created' : 'agents.updated'));

        return self::SUCCESS;
    }

    private static function block(): string
    {
        return self::START . "\n" . self::text() . "\n" . self::END;
    }

    /** O que é gravado segue a quebra de linha do arquivo. */
    private static function eol(string $file, string $text): string
    {
        return str_contains($file, "\r\n") ? str_replace("\n", "\r\n", $text) : $text;
    }

    /** O arquivo com o texto da versão instalada entre as marcas; null = marca faltando, repetida ou fora de ordem. */
    public static function replace(string $old): ?string
    {
        $from = strpos($old, self::START);
        $to   = strpos($old, self::END);
        if (substr_count($old, self::START) !== 1 || substr_count($old, self::END) !== 1 || $to < $from) return null;

        return substr($old, 0, $from) . self::eol($old, self::block()) . substr($old, $to + strlen(self::END));
    }

    /** O texto do Boost sem as linhas do Blade (@verbatim), que só servem para o Boost não rodar as diretivas. */
    public static function text(): string
    {
        $src = str_replace("\r\n", "\n", (string) file_get_contents(__DIR__ . '/../../resources/boost/guidelines/core.blade.php'));

        return trim((string) preg_replace('/^@(?:end)?verbatim\n?/m', '', $src));
    }

    private function refuse(string $key): int
    {
        $this->line('  <fg=red>✘</> ' . $this->t($key, ['start' => self::START, 'end' => self::END]));

        return self::FAILURE;
    }
}
