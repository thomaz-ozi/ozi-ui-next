/**
 * ozi-editor-table.js — ferramenta `table` do ozi-editor (3.x)
 *
 * [3.x #52 E8] Módulo à parte, carregado só quando uma toolbar declara `table` (a toolbar padrão do tipo
 * html tem): o editor pede o arquivo na hora (mesma pasta e mesmo `?v=` do ozi-editor.js), ou ele já vem no
 * carregamento quando a chave `editor-table` está no @oziScripts/oziConf. Até chegar, o botão fica
 * desabilitado no lugar dele.
 * Popover com grade + campos (inserir) e ações de linha/coluna (editar). Textos e CSS continuam no editor
 * (autor, 15/12). Tabela que já está no conteúdo aparece e edita como texto sem este módulo.
 * Histórico até a 4.11.x: ozi-editor.js.
 */
(function (window, document) {
    'use strict';

    function factory(kit) {
        // o código abaixo veio do ozi-editor.js sem mudar de forma: `OziEditor.prototype` é o da instância
        var OziEditor = { prototype: kit.proto };
        var _el = kit.el, _t = kit.t;

        /* ─────────────────────────────────────────────
         * [7d] TABELA — grade do seletor e acoes de edicao  (v4.8.0)
         * ───────────────────────────────────────────── */

        /* a grade cobre o caso comum; os campos numericos sao o escape pra
           qualquer tamanho (decisao de 2026-09-14). Descartada a grade que
           cresce ao chegar na borda: o popover e `fixed` e posicionado contra o
           trigger desde a 4.7.1, entao mudar de tamanho durante o movimento
           obrigaria a reposicionar no meio do gesto. */
        var TABLE_GRID_COLS = 10;
        var TABLE_GRID_ROWS = 8;

        /* teto dos campos numericos. Nao e limite do HTML (uma tabela maior e
           valida) — e limite de UX: 50x50 ja sao 2500 celulas, e o que passa
           disso quase sempre e erro de digitacao. */
        var TABLE_MAX = 50;

        /* acoes do painel de edicao. Lista de TEXTO (mesmo padrao dos dropdowns
           de heading/classes) em vez de botoes com icone: seriam 7 SVGs novos
           pra acoes que so fazem sentido lidas. `danger` separa visualmente as
           3 destrutivas. */
        var TABLE_ACTIONS = [
            { action: 'rowAbove',  labelKey: 'editor.tableRowAbove'  },
            { action: 'rowBelow',  labelKey: 'editor.tableRowBelow'  },
            { action: 'colBefore', labelKey: 'editor.tableColBefore' },
            { action: 'colAfter',  labelKey: 'editor.tableColAfter'  },
            { action: 'rowRemove', labelKey: 'editor.tableRowRemove', danger: true },
            { action: 'colRemove', labelKey: 'editor.tableColRemove', danger: true },
            { action: 'remove',    labelKey: 'editor.tableRemove',    danger: true }
        ];

        /* inteiro em [1, TABLE_MAX]; qualquer lixo cai no fallback. Os campos ja
           sao <input type=number min=1 max=50>, mas o valor chega aqui como
           STRING do DOM e o usuario pode digitar o que quiser dentro dele — o
           `max` do input nao impede a digitacao, so marca :invalid. */
        function _tableSize(value, fallback) {
            var n = parseInt(value, 10);
            if (!isFinite(n) || n < 1) return fallback;
            return Math.min(n, TABLE_MAX);
        }

        /* ─────────────────────────────────────────────
         * [13e] POPOVER DE TABELA — v4.8.0
         *
         * Um popover, DOIS paineis: o `onOpen` mostra o de INSERCAO quando o
         * caret esta fora de tabela e o de EDICAO quando esta dentro de um
         * TD/TH. E o mesmo precedente do popover de imagem (que ja reabria
         * sobre uma imagem existente), e por isso a edicao nao custou botao
         * novo na toolbar.
         *
         * Nenhum elemento daqui leva `.ozi-editor-btn` nem
         * `data-ozi-editor-tool`: os dois fariam o dispatcher generico de
         * mousedown (primeiro handler do _bindEvents) trata-los como
         * ferramenta. Mesmo cuidado dos botoes de alinhamento de imagem
         * (v4.7.0), que aprenderam isso por tentativa.
         * ───────────────────────────────────────────── */

        OziEditor.prototype._buildTableButton = function (label) {
            var self = this;

            return self._buildPopoverButton('table', label, function (popover) {
                popover.classList.add('ozi-editor-popover--table');

                /* ── painel de INSERCAO ── */
                var insert = _el('div', 'ozi-editor-table-panel', { 'data-ozi-editor-table-panel': 'insert' });

                /* celulas sao <span> num container [role=grid] com tabindex=0, nao
                   80 botoes: 80 elementos focaveis destruiriam o tab-order do
                   popover (o caminho de teclado util sao os campos numericos), e o
                   highlight ja e delegado por mousemove no proprio container. */
                var grid = _el('div', 'ozi-editor-table-grid', {
                    role: 'grid', tabindex: '0',
                    'aria-label': _t('editor.tableGrid'),
                    'data-ozi-editor-table-grid': 'true'
                });
                grid.style.gridTemplateColumns = 'repeat(' + TABLE_GRID_COLS + ', 16px)';

                for (var r = 1; r <= TABLE_GRID_ROWS; r++) {
                    for (var c = 1; c <= TABLE_GRID_COLS; c++) {
                        grid.appendChild(_el('span', 'ozi-editor-table-cell', {
                            'data-ozi-editor-table-col': c,
                            'data-ozi-editor-table-row': r
                        }));
                    }
                }

                var label_ = _el('div', 'ozi-editor-table-label', {
                    'data-ozi-editor-table-size-label': 'true', 'aria-live': 'polite'
                });

                /* cabecalho: ligado por padrao. No modo md fica ligado E
                   desabilitado — GFM exige linha de cabecalho, e sem <thead> o
                   _tableToMd promove a primeira linha do corpo (fallback correto
                   pra HTML vindo de fora, mas aqui vira perda silenciosa). Um
                   checkbox que o usuario pode desligar sem efeito seria pior que
                   nao ter checkbox. */
                var headerField = _el('label', 'ozi-editor-table-header-field');
                var headerCb    = _el('input', null, {
                    type: 'checkbox', 'data-ozi-editor-table-header': 'true'
                });
                headerCb.checked = true;
                if (self.editorType === 'md') headerCb.disabled = true;
                var headerTxt = _el('span', null);
                headerTxt.textContent = _t('editor.tableHeader');
                headerField.appendChild(headerCb);
                headerField.appendChild(headerTxt);

                var fields   = _el('div', 'ozi-editor-table-fields');
                var colField = _el('div', 'ozi-editor-table-field');
                var colLbl   = _el('span', 'ozi-editor-table-field-label');
                colLbl.textContent = _t('editor.tableCols');
                var colInput = _el('input', 'ozi-editor-table-input', {
                    type: 'number', min: '1', max: String(TABLE_MAX),
                    'data-ozi-editor-table-cols': 'true', 'aria-label': _t('editor.tableCols')
                });
                colInput.value = '2';
                colField.appendChild(colLbl); colField.appendChild(colInput);

                var rowField = _el('div', 'ozi-editor-table-field');
                var rowLbl   = _el('span', 'ozi-editor-table-field-label');
                rowLbl.textContent = _t('editor.tableRows');
                var rowInput = _el('input', 'ozi-editor-table-input', {
                    type: 'number', min: '1', max: String(TABLE_MAX),
                    'data-ozi-editor-table-rows': 'true', 'aria-label': _t('editor.tableRows')
                });
                rowInput.value = '2';
                rowField.appendChild(rowLbl); rowField.appendChild(rowInput);

                var insertBtn = _el('button', 'ozi-editor-table-insert', {
                    type: 'button', 'data-ozi-editor-table-apply': 'true'
                });
                insertBtn.textContent = _t('editor.tableInsert');

                fields.appendChild(colField);
                fields.appendChild(rowField);
                fields.appendChild(insertBtn);

                insert.appendChild(grid);
                insert.appendChild(label_);
                insert.appendChild(headerField);
                insert.appendChild(fields);

                /* ── painel de EDICAO ── */
                var edit = _el('div', 'ozi-editor-table-panel', { 'data-ozi-editor-table-panel': 'edit' });
                edit.style.display = 'none';

                var editLbl = _el('span', 'ozi-editor-popover-label');
                editLbl.textContent = _t('editor.tableEdit');
                edit.appendChild(editLbl);

                TABLE_ACTIONS.forEach(function (item) {
                    var it = _el('button',
                        'ozi-editor-table-action' + (item.danger ? ' ozi-editor-table-action--danger' : ''),
                        { type: 'button', 'data-ozi-editor-table-action': item.action });
                    it.textContent = _t(item.labelKey);
                    edit.appendChild(it);
                });

                popover.appendChild(insert);
                popover.appendChild(edit);

            }, function (popoverEl) {
                /* le/preenche o PROPRIO popover que esta abrindo — a toolbar
                   responsiva permite mais de um popover "table" no DOM ao mesmo
                   tempo (um por variante de breakpoint) */
                var inEdit = !!self._getSelectedTableCell();
                self._setTablePanel(popoverEl, inEdit ? 'edit' : 'insert');

                if (inEdit) return;

                /* o popover e reaproveitado entre aberturas: sem este reset, a
                   proxima insercao herdaria o tamanho da anterior sem o usuario
                   pedir (mesmo motivo do reset de alinhamento no popover de
                   imagem, v4.7.0) */
                var colInput = popoverEl.querySelector('[data-ozi-editor-table-cols]');
                var rowInput = popoverEl.querySelector('[data-ozi-editor-table-rows]');
                var headerCb = popoverEl.querySelector('[data-ozi-editor-table-header]');
                if (colInput) colInput.value = '2';
                if (rowInput) rowInput.value = '2';
                if (headerCb && !headerCb.disabled) headerCb.checked = true;

                self._syncTableGrid(popoverEl, 2, 2);
            });
        };

        /* alterna insercao <-> edicao dentro do mesmo popover */
        OziEditor.prototype._setTablePanel = function (popoverEl, which) {
            Array.prototype.forEach.call(
                popoverEl.querySelectorAll('[data-ozi-editor-table-panel]'),
                function (p) {
                    p.style.display = (p.getAttribute('data-ozi-editor-table-panel') === which) ? '' : 'none';
                }
            );
        };

        /* pinta o retangulo 1..cols x 1..rows e atualiza o label vivo. Fonte
           unica pro hover do mouse, pras setas do teclado e pros campos
           numericos — os tres so calculam o par (cols, rows) e chamam aqui. */
        OziEditor.prototype._syncTableGrid = function (popoverEl, cols, rows) {
            var grid = popoverEl.querySelector('[data-ozi-editor-table-grid]');
            if (grid) {
                Array.prototype.forEach.call(grid.querySelectorAll('.ozi-editor-table-cell'), function (cell) {
                    var c  = parseInt(cell.getAttribute('data-ozi-editor-table-col'), 10);
                    var r  = parseInt(cell.getAttribute('data-ozi-editor-table-row'), 10);
                    var on = (c <= cols && r <= rows);
                    cell.classList.toggle('is-on', on);
                });
            }

            var label = popoverEl.querySelector('[data-ozi-editor-table-size-label]');
            if (label) label.textContent = cols + ' × ' + rows + ' ' + _t('editor.tableSize');
        };

        /* par (cols, rows) que os campos numericos estao pedindo agora — o que o
           botao Inserir usa, e o estado pro qual a grade volta quando o mouse
           sai dela */
        OziEditor.prototype._tableFieldValues = function (popoverEl) {
            var colInput = popoverEl.querySelector('[data-ozi-editor-table-cols]');
            var rowInput = popoverEl.querySelector('[data-ozi-editor-table-rows]');
            return {
                cols: _tableSize(colInput && colInput.value, 2),
                rows: _tableSize(rowInput && rowInput.value, 2)
            };
        };

        /* true = o host pediu cabecalho. No modo md o checkbox esta desabilitado
           e marcado; ler `.checked` cobre os dois casos sem ramo especial. */
        OziEditor.prototype._tableWantsHeader = function (popoverEl) {
            var cb = popoverEl.querySelector('[data-ozi-editor-table-header]');
            return cb ? !!cb.checked : true;
        };

        /* insere a partir do popover: escreve o tamanho escolhido de volta nos
           campos (clique na grade tem que refleti-los) e fecha. Ponto unico dos
           tres caminhos de insercao — clique na celula, Enter na grade e botao
           Inserir. */
        OziEditor.prototype._applyTableFromPopover = function (popoverEl, cols, rows) {
            var values = this._tableFieldValues(popoverEl);
            cols = _tableSize(cols, values.cols);
            rows = _tableSize(rows, values.rows);

            var colInput = popoverEl.querySelector('[data-ozi-editor-table-cols]');
            var rowInput = popoverEl.querySelector('[data-ozi-editor-table-rows]');
            if (colInput) colInput.value = String(cols);
            if (rowInput) rowInput.value = String(rows);

            this._restoreSelection();
            this._insertTable(cols, rows, this._tableWantsHeader(popoverEl));
            this._syncToTextarea();
            this._updateToolbarState();
            this.emitChange();
        };

        /* ─────────────────────────────────────────────
         * [13e-2] EDICAO DE TABELA — v4.8.0
         *
         * A API nativa de HTMLTableElement (insertRow/deleteRow/insertCell/
         * deleteCell) faz quase tudo. O que sobra e manter a contagem de
         * celulas consistente entre <thead> e <tbody> ao mexer em COLUNA: as
         * duas secoes tem que andar juntas, senao a tabela fica com linhas de
         * larguras diferentes (e o _tableToMd, que casa celula com cabecalho
         * por indice, passa a descartar dado).
         * ───────────────────────────────────────────── */

        OziEditor.prototype._getSelectedTableCell = function () {
            return this._getClosestSelectionNode(['TD', 'TH']);
        };

        /* indice da celula na PROPRIA linha (nao no <table>) — e o indice de
           coluna, porque sem colspan/rowspan toda linha tem a mesma largura */
        OziEditor.prototype._cellColumnIndex = function (cell) {
            var row = cell.parentNode;
            return Array.prototype.indexOf.call(row.cells, cell);
        };

        /* celula nova respeitando a secao: linha de <thead> leva <th>, corpo
           leva <td>. insertCell() cria <td> sempre, entao thead precisa do
           caminho manual. O <br> nao e enfeite: celula totalmente vazia nao
           recebe caret em nenhum navegador. */
        OziEditor.prototype._insertCellInto = function (row, index) {
            var isHead = !!(row.parentNode && row.parentNode.tagName === 'THEAD');
            var cell;
            if (isHead) {
                cell = document.createElement('th');
                row.insertBefore(cell, row.cells[index] || null);
            } else {
                cell = row.insertCell(index);
            }
            cell.appendChild(document.createElement('br'));
            return cell;
        };

        OziEditor.prototype._tableAction = function (action) {
            var cell = this._getSelectedTableCell();
            if (!cell) return false;

            var row   = cell.parentNode;
            var table = this._closestIn(cell, 'table');
            if (!row || !table) return false;

            var colIndex = this._cellColumnIndex(cell);
            var self     = this;

            /* linha nova sempre no <tbody>, mesmo partindo de uma celula do
               <thead>: uma 2a linha de cabecalho nao tem representacao em GFM e
               quase nunca e o que se quer. Partindo do thead, "acima" nao tem
               destino valido — cai na primeira posicao do corpo. */
            function addRow(below) {
                var body = table.tBodies[0];
                if (!body) {
                    body = document.createElement('tbody');
                    table.appendChild(body);
                }

                var width = row.cells.length;
                /* veio do <thead>: "acima" nao tem destino valido no corpo, entao
                   as duas direcoes caem na primeira posicao dele */
                var at = (row.parentNode === body)
                    ? Array.prototype.indexOf.call(body.rows, row) + (below ? 1 : 0)
                    : 0;

                var newRow = body.insertRow(at);
                for (var i = 0; i < width; i++) self._insertCellInto(newRow, i);
                return true;
            }

            /* coluna mexe em TODAS as linhas da tabela (thead + tbody), senao as
               secoes ficam com larguras diferentes */
            function addCol(after) {
                var at = colIndex + (after ? 1 : 0);
                Array.prototype.forEach.call(table.rows, function (r) {
                    self._insertCellInto(r, Math.min(at, r.cells.length));
                });
                return true;
            }

            switch (action) {
                case 'rowAbove': return addRow(false);
                case 'rowBelow': return addRow(true);
                case 'colBefore': return addCol(false);
                case 'colAfter':  return addCol(true);

                /* remover a ultima linha do corpo (ou a unica que existe)
                   deixaria uma tabela sem conteudo — remove a tabela inteira,
                   que e o que o usuario quer dizer com isso */
                case 'rowRemove':
                    if (table.rows.length <= 1) { table.parentNode.removeChild(table); return true; }
                    row.parentNode.removeChild(row);
                    return true;

                case 'colRemove':
                    if (row.cells.length <= 1) { table.parentNode.removeChild(table); return true; }
                    Array.prototype.forEach.call(table.rows, function (r) {
                        if (r.cells[colIndex]) r.deleteCell(colIndex);
                    });
                    return true;

                case 'remove':
                    table.parentNode.removeChild(table);
                    return true;
            }
            return false;
        };

        /* [v4.8.0] `rows` e o TOTAL de linhas visiveis — o que o usuario conta na
           grade do seletor. Com cabecalho, 1 delas vai pro <thead> e o resto pro
           <tbody>; `rows:1` + cabecalho gera tabela so com <thead> (HTML e GFM
           validos) em vez de um <tbody> vazio.

           O <p><br></p> final NAO e enfeite: e o escape que impede o caret de
           ficar preso no fim da tabela (a versao 2x2 fixa ja o emitia, e a razao
           nunca tinha sido escrita).

           Assinatura defensiva com defaults: `_runTool` nao chama mais este
           metodo (table virou popover), mas a chamada sem argumentos — de um
           teste antigo ou de codigo do host — continua produzindo a 2x2 de
           sempre em vez de NaN celulas. */
        OziEditor.prototype._insertTable = function (cols, rows, withHeader) {
            cols = _tableSize(cols, 2);
            rows = _tableSize(rows, 2);

            /* modo md: cabecalho obrigatorio. GFM exige a linha de cabecalho, e
               sem <thead> o _tableToMd promove a primeira linha do corpo — o
               dado do usuario mudaria de papel no round-trip, em silencio. O
               checkbox da UI ja nasce ligado e desabilitado aqui; esta linha
               cobre a chamada programatica. */
            if (this.editorType === 'md') withHeader = true;

            var cellsRow = function (tag) {
                var out = '<tr>';
                for (var c = 0; c < cols; c++) out += '<' + tag + '><br></' + tag + '>';
                return out + '</tr>';
            };

            var bodyRows = withHeader ? rows - 1 : rows;
            var html     = '<table>';

            if (withHeader) html += '<thead>' + cellsRow('th') + '</thead>';

            if (bodyRows > 0) {
                html += '<tbody>';
                for (var r = 0; r < bodyRows; r++) html += cellsRow('td');
                html += '</tbody>';
            }

            html += '</table><p><br></p>';

            this.content.focus();

            /* `execCommand('insertHTML')` e nao `_insertHtmlAtCursor`: so o
               primeiro entra no undo stack NATIVO do contenteditable, e a
               ferramenta `undo` da toolbar e exatamente `execCommand('undo')`.
               Manipular Range direto inseriria a tabela fora da pilha e o Ctrl+Z
               seguinte desfaria a edicao ANTERIOR, deixando a tabela na tela —
               era isso que a versao 2x2 fixa fazia certo sem dizer por que.
               O fallback cobre o navegador que nao suporte o comando (mesmo
               padrao do insertParagraph no keydown do Enter). */
            try {
                if (!this._exec('insertHTML', html)) {
                    this._insertHtmlAtCursor(html);
                }
            } catch (err) {
                this._insertHtmlAtCursor(html);
            }

            /* [3.x E9, autor 15/12] o cursor vai para a 1ª célula (como nos editores de texto comuns): o
               insertHTML deixa a seleção no <p> depois da tabela. Só a SELEÇÃO muda, o DOM não; então o
               Ctrl+Z continua desfazendo a tabela inteira. */
            this._caretToFirstCell();

            this._saveSelection();
        };

        OziEditor.prototype._caretToFirstCell = function () {
            var sel = window.getSelection();
            if (!sel || !sel.rangeCount) return;
            var node = sel.getRangeAt(0).startContainer;
            var el = node && (node.nodeType === 1 ? node : node.parentNode);
            // o <p> de escape logo depois da tabela inserida; sem ele, o bloco onde a seleção ficou
            var bloco = el;
            while (bloco && bloco.parentNode !== this.content) bloco = bloco.parentNode;
            var table = bloco && bloco.previousElementSibling;
            if (!table || table.tagName !== 'TABLE') {
                if (el && el.closest) table = el.closest('table');
                if (!table || !this.content.contains(table)) return;
            }
            var cell = table.querySelector('th, td');
            if (!cell) return;
            var r = document.createRange();
            r.selectNodeContents(cell);
            r.collapse(true);
            sel.removeAllRanges();
            sel.addRange(r);
        };

        return {
            /* botão da toolbar (o núcleo chama no lugar do botão desabilitado) */
            build: function (self, label) { return self._buildTableButton(label); },
            /* ouvintes da instância, pelo self._on (o destroy remove) */
            bind: function (self) {
            /* ── popover de tabela (v4.8.0) ────────────────────────────────── */

            /* grade — hover pinta o retangulo. `mousemove` no CONTAINER (nao
               `mouseenter` em 80 celulas): um listener delegado no lugar de 80,
               e o alvo sai do e.target. Sem preventDefault aqui — mover o mouse
               nao e gesto de intencao, e um preventDefault no mousemove atrapalha
               a selecao do documento. */
            self._on(self.wrap, 'mousemove', function (e) {
                var cell = self._closestIn(e.target, '.ozi-editor-table-cell');
                if (!cell) return;
                var popover = cell.closest('.ozi-editor-popover');
                if (!popover) return;
                self._syncTableGrid(popover,
                    parseInt(cell.getAttribute('data-ozi-editor-table-col'), 10),
                    parseInt(cell.getAttribute('data-ozi-editor-table-row'), 10));
            });

            /* mouse saiu da grade — volta pro que os campos numericos pedem, nao
               pro ultimo hover: o retangulo aceso tem que continuar dizendo a
               verdade sobre o que o botao Inserir vai fazer.

               CAPTURE porque `mouseleave` nao borbulha (mesmo motivo do `scroll`
               do _repositionOpenPopovers, v4.7.1) — mas aqui o alvo tem que ser
               a GRADE em si, testada por identidade e nao por `closest`: sair de
               uma celula pra vizinha tambem dispara mouseleave NA CELULA, e um
               `closest` acharia o grid ancestral e resetaria o highlight a cada
               movimento dentro da propria grade. */
            self._on(self.wrap, 'mouseleave', function (e) {
                var grid = e.target;
                if (!grid || !grid.getAttribute) return;
                if (grid.getAttribute('data-ozi-editor-table-grid') !== 'true') return;
                if (!self.wrap.contains(grid)) return;
                var popover = grid.closest('.ozi-editor-popover');
                if (!popover) return;
                var v = self._tableFieldValues(popover);
                self._syncTableGrid(popover, v.cols, v.rows);
            }, true);

            /* grade — clique numa celula insere direto naquele tamanho */
            self._on(self.wrap, 'mousedown', function (e) {
                var cell = self._closestIn(e.target, '.ozi-editor-table-cell');
                if (!cell) return;
                e.preventDefault();
                if (self.isDisabled) return;
                var popover = cell.closest('.ozi-editor-popover');
                self._applyTableFromPopover(popover,
                    parseInt(cell.getAttribute('data-ozi-editor-table-col'), 10),
                    parseInt(cell.getAttribute('data-ozi-editor-table-row'), 10));
                self._togglePopover(self._popoverIdFromElement(cell), true);
            });

            /* grade — navegacao por teclado. O container e o unico elemento
               focavel da grade (tabindex=0), entao as setas movem o retangulo em
               vez de rolar a pagina e o Enter insere. Sem isso a grade seria
               exclusiva de mouse — os campos numericos continuam sendo o caminho
               alternativo, mas a grade e o que tem foco visivel. */
            self._on(self.wrap, 'keydown', function (e) {
                var grid = self._closestIn(e.target, '[data-ozi-editor-table-grid]');
                if (!grid) return;

                var popover = grid.closest('.ozi-editor-popover');
                if (!popover) return;
                var v = self._tableFieldValues(popover);
                var cols = v.cols, rows = v.rows;

                if (e.key === 'ArrowRight')      cols = Math.min(cols + 1, TABLE_GRID_COLS);
                else if (e.key === 'ArrowLeft')  cols = Math.max(cols - 1, 1);
                else if (e.key === 'ArrowDown')  rows = Math.min(rows + 1, TABLE_GRID_ROWS);
                else if (e.key === 'ArrowUp')    rows = Math.max(rows - 1, 1);
                else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (self.isDisabled) return;
                    self._applyTableFromPopover(popover, cols, rows);
                    self._togglePopover(self._popoverIdFromElement(grid), true);
                    return;
                } else return;

                e.preventDefault();
                var colInput = popover.querySelector('[data-ozi-editor-table-cols]');
                var rowInput = popover.querySelector('[data-ozi-editor-table-rows]');
                if (colInput) colInput.value = String(cols);
                if (rowInput) rowInput.value = String(rows);
                self._syncTableGrid(popover, cols, rows);
            });

            /* campos numericos — digitar reflete na grade na hora (o retangulo e
               o feedback de "o que vai ser inserido", nao so um enfeite do hover) */
            self._on(self.wrap, 'input', function (e) {
                var input = self._closestIn(e.target,
                    '[data-ozi-editor-table-cols], [data-ozi-editor-table-rows]');
                if (!input) return;
                var popover = input.closest('.ozi-editor-popover');
                if (!popover) return;
                var v = self._tableFieldValues(popover);
                self._syncTableGrid(popover, v.cols, v.rows);
            });

            /* botao Inserir */
            self._on(self.wrap, 'mousedown', function (e) {
                var btn = self._closestIn(e.target, '[data-ozi-editor-table-apply]');
                if (!btn) return;
                e.preventDefault();
                if (self.isDisabled) return;
                var popover = btn.closest('.ozi-editor-popover');
                var v = self._tableFieldValues(popover);
                self._applyTableFromPopover(popover, v.cols, v.rows);
                self._togglePopover(self._popoverIdFromElement(btn), true);
            });

            /* Enter nos campos numericos insere (mesmo precedente do campo de URL
               do link/imagem) */
            self._on(self.wrap, 'keydown', function (e) {
                var input = self._closestIn(e.target,
                    '[data-ozi-editor-table-cols], [data-ozi-editor-table-rows]');
                if (!input || e.key !== 'Enter') return;
                e.preventDefault();
                if (self.isDisabled) return;
                var popover = input.closest('.ozi-editor-popover');
                var v = self._tableFieldValues(popover);
                self._applyTableFromPopover(popover, v.cols, v.rows);
                self._togglePopover(self._popoverIdFromElement(input), true);
            });

            /* painel de edicao — acoes sobre a tabela do caret */
            self._on(self.wrap, 'mousedown', function (e) {
                var btn = self._closestIn(e.target, '[data-ozi-editor-table-action]');
                if (!btn) return;
                e.preventDefault();
                if (self.isDisabled) return;

                /* o popover roubou o foco do contenteditable ao abrir; sem
                   restaurar, _getSelectedTableCell() nao acha celula nenhuma —
                   mesmo motivo dos handlers de aplicar/remover do link e da
                   imagem */
                self._restoreSelection();

                if (self._tableAction(btn.getAttribute('data-ozi-editor-table-action'))) {
                    self._syncToTextarea();
                    self._updateToolbarState();
                    self.emitChange();
                }
                self._togglePopover(self._popoverIdFromElement(btn), true);
            });
            }
        };
    }

    // o editor pode ainda não ter carregado (ordem trocada): a fila é drenada por ele
    var api = window.OZI && window.OZI.components && window.OZI.components.editor;
    if (api && typeof api._registerTool === 'function') api._registerTool('table', factory);
    else (window.__oziEditorTools = window.__oziEditorTools || []).push(['table', factory]);

})(window, document);
