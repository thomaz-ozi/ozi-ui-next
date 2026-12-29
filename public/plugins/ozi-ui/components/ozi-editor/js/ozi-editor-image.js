/**
 * ozi-editor-image.js — ferramenta `image` do ozi-editor (3.x)
 *
 * [3.x #52 E8] Módulo à parte, carregado só quando uma toolbar declara `image`: o editor pede o arquivo na
 * hora (mesma pasta e mesmo `?v=` do ozi-editor.js), ou ele já vem no carregamento quando a chave
 * `editor-image` está no @oziScripts/oziConf. Até chegar, o botão fica desabilitado no lugar dele.
 * [3.x #52 E7] O popover aberto pelo clique numa imagem fica junto dela (acompanha a rolagem; fecha se ela
 * sai da tela). Pelo botão da toolbar, continua no botão. Arrastar a imagem livre esconde o popover, que
 * volta ao soltar.
 * Popover com URL ou upload (data-ozi-editor-upload-url), alinhamento (left/center/right/free) e arrasto do
 * modo livre. Textos e CSS continuam no editor (autor, 15/12). Histórico até a 4.11.x: ozi-editor.js.
 */
(function (window, document) {
    'use strict';

    function factory(kit) {
        // o código abaixo veio do ozi-editor.js sem mudar de forma: `OziEditor.prototype` é o da instância
        var OziEditor = { prototype: kit.proto };
        var _el = kit.el, _t = kit.t, _trim = kit.trim, _h = kit.h, _isSafeUrl = kit.isSafeUrl, _sameOrigin = kit.sameOrigin, _isShown = kit.isShown;

        /* ─────────────────────────────────────────────
         * [7c] ALINHAMENTO DE IMAGEM — modos e estilo
         * canonico (v4.7.0)
         * ───────────────────────────────────────────── */

        /* O estado do alinhamento mora no INLINE STYLE da propria <img>, nao numa
           classe: o HTML salvo e renderizado na pagina do host, que pode nao ter o
           CSS do plugin (mesmo motivo pelo qual o alinhamento de TEXTO ja vive em
           style.textAlign). Cada modo emite a string COMPLETA e canonica — trocar
           de modo reescreve tudo, nunca deixa residuo do modo anterior.

           `max-width:100%` acompanha os modos de alinhamento (a regra
           `.ozi-editor-content img` do CSS do editor nao viaja pro host, entao
           imagem com `width` fixo estoura container estreito la fora) — mas
           `none` e VAZIO de proposito: imagem sem alinhamento declarado tem que
           sair do editor byte a byte como saia antes da v4.7.0. Injetar style em
           imagem que ninguem pediu pra alinhar mudaria a saida de todo mundo, e
           o estouro no host e um problema pre-existente, de escopo proprio.

           `free` nao tem left/top aqui — a posicao inicial e calculada na hora
           (a partir de onde a imagem ja esta no fluxo) e depois pelo arrasto. */
        var IMAGE_ALIGN_STYLES = {
            none:   {},
            left:   { 'float': 'left',  'margin-top': '0', 'margin-right': '10px', 'margin-bottom': '10px', 'margin-left': '0',    'max-width': '100%' },
            right:  { 'float': 'right', 'margin-top': '0', 'margin-right': '0',    'margin-bottom': '10px', 'margin-left': '10px', 'max-width': '100%' },
            center: { 'display': 'block', 'margin-top': '0', 'margin-right': 'auto', 'margin-bottom': '10px', 'margin-left': 'auto', 'max-width': '100%' },
            free:   { 'position': 'absolute', 'max-width': '100%' }
        };

        /* ordem dos botoes na linha "Alinhamento" do popover */
        var IMAGE_ALIGN_MODES = [
            { mode: 'left',   icon: 'img-left',   labelKey: 'editor.imageAlignLeft'   },
            { mode: 'center', icon: 'img-center', labelKey: 'editor.imageAlignCenter' },
            { mode: 'right',  icon: 'img-right',  labelKey: 'editor.imageAlignRight'  },
            { mode: 'free',   icon: 'img-free',   labelKey: 'editor.imageAlignFree'   }
        ];

        /* propriedades que QUALQUER modo pode ter escrito — a lista de limpeza
           antes de aplicar o modo novo. Mantida junto dos modos de proposito:
           adicionar propriedade num modo sem adicionar aqui deixaria residuo. */
        var IMAGE_ALIGN_PROPS = [
            'float', 'display', 'position', 'left', 'top', 'max-width',
            'margin-top', 'margin-right', 'margin-bottom', 'margin-left'
        ];

        /* ─────────────────────────────────────────────
         * [13c] POPOVER DE IMAGEM — Fase 3. Reaproveita a mesma mecanica generica
         * de popover do link (_buildPopoverButton/_registerPopover/_togglePopover,
         * zero mudanca nelas). Duas formas de inserir: URL (mesmo padrao do link)
         * ou upload real de arquivo (so aparece se o host declarar
         * data-ozi-editor-upload-url). Diferente do link: <img> e elemento vazio,
         * o caret nunca fica "dentro" dele — _getClosestSelectionNode(['A']) nao
         * serve, precisa de deteccao propria via Range (_getSelectedImage). E
         * diferente do _applyLink tambem: mostra erro visivel em URL invalida em
         * vez de rejeitar em silencio.
         * ───────────────────────────────────────────── */

        /* <img> nao tem filhos, entao o caret nunca "entra" nele — quando o
           usuario clica numa imagem dentro do contenteditable, o browser produz
           uma selecao de ELEMENTO (startContainer = pai, offsets cercando o no,
           ex.: startOffset=2, endOffset=3), nao uma selecao de texto dentro dele.
           Detecta esse padrao especifico em vez de tentar reusar
           _getClosestSelectionNode. */
        OziEditor.prototype._getSelectedImage = function () {
            var sel = window.getSelection();
            if (!sel || !sel.rangeCount) return null;
            var range = sel.getRangeAt(0);
            if (range.startContainer !== range.endContainer) return null;
            if (range.endOffset - range.startOffset !== 1) return null;
            var node = range.startContainer.childNodes[range.startOffset];
            if (node && node.nodeType === 1 && node.tagName === 'IMG' && this.content.contains(node)) {
                return node;
            }
            return null;
        };

        OziEditor.prototype._buildImageButton = function (label) {
            var self = this;

            return self._buildPopoverButton('image', label, function (popover) {
                var urlField = _el('div', 'ozi-editor-popover-field');
                var urlLbl   = _el('span', 'ozi-editor-popover-label'); urlLbl.textContent = _t('editor.imageUrl');
                var urlInput = _el('input', 'ozi-editor-popover-input', {
                    type: 'text', placeholder: 'https://…', 'data-ozi-editor-image-url-input': 'true'
                });
                urlField.appendChild(urlLbl); urlField.appendChild(urlInput);

                var altField = _el('div', 'ozi-editor-popover-field');
                var altLbl   = _el('span', 'ozi-editor-popover-label'); altLbl.textContent = _t('editor.imageAlt');
                var altInput = _el('input', 'ozi-editor-popover-input', {
                    type: 'text', 'data-ozi-editor-image-alt-input': 'true'
                });
                altField.appendChild(altLbl); altField.appendChild(altInput);

                /* largura/altura em px — atributos HTML nativos width/height
                   (unitless), nao style. So altura preenchida = largura fica
                   automatica (a regra CSS .ozi-editor-content img{height:auto}
                   ja cobre isso), e vice-versa. */
                var dimRow      = _el('div', 'ozi-editor-popover-row');
                var widthField  = _el('div', 'ozi-editor-popover-field');
                var widthLbl    = _el('span', 'ozi-editor-popover-label'); widthLbl.textContent = _t('editor.imageWidth');
                var widthInput  = _el('input', 'ozi-editor-popover-input', {
                    type: 'number', min: '1', placeholder: 'auto', 'data-ozi-editor-image-width-input': 'true'
                });
                widthField.appendChild(widthLbl); widthField.appendChild(widthInput);

                var heightField = _el('div', 'ozi-editor-popover-field');
                var heightLbl   = _el('span', 'ozi-editor-popover-label'); heightLbl.textContent = _t('editor.imageHeight');
                var heightInput = _el('input', 'ozi-editor-popover-input', {
                    type: 'number', min: '1', placeholder: 'auto', 'data-ozi-editor-image-height-input': 'true'
                });
                heightField.appendChild(heightLbl); heightField.appendChild(heightInput);

                dimRow.appendChild(widthField); dimRow.appendChild(heightField);

                /* linha "Alinhamento" (v4.7.0) — SO no modo html. No md a linha
                   nem e construida (mesma regra da secao de upload logo abaixo:
                   controle funcionalmente morto nao deveria estar no DOM): o
                   htmlToMd serializa `![alt](src)` e descarta qualquer style, e
                   left/center/right de TEXTO ja sao BLOCKED_IN_MD.
                   Os botoes nao levam a classe `.ozi-editor-btn` nem o atributo
                   `data-ozi-editor-tool` de proposito — os dois fariam o
                   dispatcher generico de mousedown chama-los como ferramenta. */
                var alignField = null;
                if (self.editorType !== 'md') {
                    alignField = _el('div', 'ozi-editor-popover-field');
                    var alignLbl = _el('span', 'ozi-editor-popover-label');
                    alignLbl.textContent = _t('editor.imageAlign');
                    var alignRow = _el('div', 'ozi-editor-popover-align');

                    IMAGE_ALIGN_MODES.forEach(function (item) {
                        var lbl = _t(item.labelKey);
                        var btn = _el('button', 'ozi-editor-popover-align-btn', {
                            type: 'button',
                            'data-ozi-editor-image-align': item.mode,
                            'data-ozi-editor-image-align-icon': item.icon,
                            title: lbl, 'aria-label': lbl, 'aria-pressed': 'false'
                        });
                        btn.appendChild(_el('span', 'ozi-editor-popover-align-icon', { 'aria-hidden': 'true' }));
                        alignRow.appendChild(btn);
                    });

                    alignField.appendChild(alignLbl);
                    alignField.appendChild(alignRow);
                }

                var actions = _el('div', 'ozi-editor-popover-actions');
                var apply   = _el('button', 'ozi-editor-popover-apply', { type: 'button', 'data-ozi-editor-image-apply': 'true' });
                apply.textContent = _t('editor.apply');
                var remove  = _el('button', 'ozi-editor-popover-remove', { type: 'button', 'data-ozi-editor-image-remove': 'true' });
                remove.textContent = _t('editor.remove');
                actions.appendChild(apply); actions.appendChild(remove);

                popover.appendChild(urlField);
                popover.appendChild(altField);
                popover.appendChild(dimRow);
                if (alignField) popover.appendChild(alignField);
                popover.appendChild(actions);

                /* secao de upload SO existe no DOM se o host declarou o endpoint —
                   nao e so escondida via CSS, um <input type=file> funcionalmente
                   morto nao deveria nem estar la */
                if (self.uploadUrl) {
                    var uploadWrap = _el('div', 'ozi-editor-popover-upload');
                    var uploadLbl  = _el('span', 'ozi-editor-popover-label'); uploadLbl.textContent = _t('editor.imageUpload');
                    var fileInput  = _el('input', null, {
                        type: 'file', accept: 'image/*', 'data-ozi-editor-image-file-input': 'true'
                    });
                    var fileName   = _el('span', 'ozi-editor-popover-file', { 'data-ozi-editor-image-filename': 'true' });

                    uploadWrap.appendChild(uploadLbl);
                    uploadWrap.appendChild(fileInput);
                    uploadWrap.appendChild(fileName);
                    popover.appendChild(uploadWrap);
                }
            }, function (popoverEl) {
                /* le/preenche os campos do PROPRIO popover que esta abrindo (nao
                   campos singulares na instancia) — necessario desde que a
                   toolbar responsiva permite mais de um popover "image" no DOM */
                var urlInput    = popoverEl.querySelector('[data-ozi-editor-image-url-input]');
                var altInput    = popoverEl.querySelector('[data-ozi-editor-image-alt-input]');
                var widthInput  = popoverEl.querySelector('[data-ozi-editor-image-width-input]');
                var heightInput = popoverEl.querySelector('[data-ozi-editor-image-height-input]');
                var removeBtn   = popoverEl.querySelector('[data-ozi-editor-image-remove]');
                var fileInput   = popoverEl.querySelector('[data-ozi-editor-image-file-input]');
                var fileNameEl  = popoverEl.querySelector('[data-ozi-editor-image-filename]');

                var existing = self._getSelectedImage();
                urlInput.value    = existing ? (existing.getAttribute('src') || '') : '';
                altInput.value    = existing ? (existing.getAttribute('alt') || '') : '';
                widthInput.value  = existing ? (existing.getAttribute('width')  || '') : '';
                heightInput.value = existing ? (existing.getAttribute('height') || '') : '';
                removeBtn.disabled = !existing;
                if (fileInput)  fileInput.value = '';
                if (fileNameEl) fileNameEl.textContent = '';

                /* alinhamento (v4.7.0): com imagem selecionada, reflete o modo
                   dela; sem imagem, zera o pendente — o popover e reaproveitado
                   entre aberturas, entao herdar o modo da imagem anterior faria
                   a proxima insercao nascer alinhada sem o usuario pedir */
                self._syncAlignButtons(popoverEl, existing ? self._getImageAlign(existing) : 'none');

                setTimeout(function () { urlInput.focus(); }, 0);
            });
        };

        /* width/height: string vinda dos inputs number — vazio = "auto" (remove
           o atributo, deixa o browser/CSS calcular). Validacao de forma (inteiro
           positivo) e responsabilidade do <input type=number min=1>; o
           sanitizador valida de novo por formato na proxima sanitizacao (defesa
           em profundidade, mesmo padrao de cor/URL). */
        OziEditor.prototype._applyImageUrl = function (url, alt, width, height, align) {
            url = _trim(url);
            alt = alt || '';
            width  = _trim(width || '');
            height = _trim(height || '');
            if (!url || !_isSafeUrl(url)) {
                this._showWarning(_t('editor.imageInvalidUrl'));
                return;
            }
            this.content.focus();

            var existing = this._getSelectedImage();
            var img = existing || document.createElement('img');
            img.setAttribute('src', url);
            if (alt)    img.setAttribute('alt', alt);       else img.removeAttribute('alt');
            if (width)  img.setAttribute('width', width);   else img.removeAttribute('width');
            if (height) img.setAttribute('height', height); else img.removeAttribute('height');

            if (existing) {
                if (align) this._applyImageAlign(existing, align);
            } else {
                /* imagem nova: o modo `free` precisa MEDIR a posicao no fluxo, e
                   isso so existe depois de inserida. Marca com um atributo
                   temporario (a insercao nao passa pelo sanitizador, entao ele
                   sobrevive), insere, mede, aplica e apaga a marca. Os outros
                   modos sao puro style e cabem antes da serializacao. */
                if (align && align !== 'free') this._applyImageAlign(img, align);
                if (align === 'free') img.setAttribute('data-ozi-img-tmp', '1');
                this._insertHtmlAtCursor(img.outerHTML);
                if (align === 'free') {
                    var inserted = this.content.querySelector('[data-ozi-img-tmp]');
                    if (inserted) {
                        inserted.removeAttribute('data-ozi-img-tmp');
                        this._applyImageAlign(inserted, 'free');
                    }
                }
            }

            this._saveSelection();
            this._syncToTextarea();
            this._updateToolbarState();
            this.emitChange();
        };

        OziEditor.prototype._removeImage = function () {
            this.content.focus();
            var existing = this._getSelectedImage();
            if (!existing || !existing.parentNode) return;
            existing.parentNode.removeChild(existing);
            this._saveSelection();
            this._syncToTextarea();
            this._updateToolbarState();
            this.emitChange();
        };

        /* ─────────────────────────────────────────────
         * [13c-2] ALINHAMENTO DE IMAGEM — v4.7.0
         * Estado no inline style da propria <img> (ver [7c] pro porque).
         * NAO usar atributo `data-*` como fonte da verdade: o sanitizador
         * apaga todos os atributos e restaura so a whitelist, entao o modo
         * tem que ser DERIVAVEL do style que sobrevive ao round-trip.
         * ───────────────────────────────────────────── */

        function _styleProp(el, prop) {
            return (el && el.style) ? _trim(el.style.getPropertyValue(prop)).toLowerCase() : '';
        }

        /* deriva o modo a partir do style — a ordem importa: `free` (absolute)
           vence, porque uma imagem posicionada pode ter margens sobrando de um
           modo anterior num HTML vindo de fora */
        OziEditor.prototype._getImageAlign = function (img) {
            if (!img) return 'none';
            if (_styleProp(img, 'position') === 'absolute') return 'free';

            var float_ = _styleProp(img, 'float');
            if (float_ === 'left')  return 'left';
            if (float_ === 'right') return 'right';

            if (_styleProp(img, 'display') === 'block' &&
                _styleProp(img, 'margin-left')  === 'auto' &&
                _styleProp(img, 'margin-right') === 'auto') return 'center';

            return 'none';
        };

        /* posicao atual da imagem no fluxo, na mesma origem que `left`/`top` de um
           elemento absoluto usam (padding box do containing block). offsetLeft/
           offsetTop sao medidos a partir do padding edge do offsetParent, que e o
           `.ozi-editor-content` (position:relative desde o CSS 2.7.0) — as duas
           medidas batem, entao entrar no modo livre nao move a imagem um pixel. */
        OziEditor.prototype._imageFlowOffset = function (img) {
            var content = this.content;
            if (!content || !content.contains(img)) return { left: 0, top: 0 };
            var boxW = content.clientWidth || 1;
            return {
                left: _round2((img.offsetLeft / boxW) * 100),
                top:  _round2(img.offsetTop)
            };
        };

        function _round2(n) { return Math.round(n * 100) / 100; }

        /* escreve a string canonica do modo. Limpa TODAS as propriedades que
           qualquer modo possa ter escrito antes de aplicar a nova — trocar de
           modo nao pode deixar residuo (ex.: float sobrando ao virar centro). */
        OziEditor.prototype._applyImageAlign = function (img, mode) {
            if (!img) return;
            mode = IMAGE_ALIGN_STYLES[mode] ? mode : 'none';

            /* mede ANTES de mexer no style: depois de virar absolute a imagem sai
               do fluxo e offsetLeft/offsetTop ja refletem a posicao nova */
            var geo = (mode === 'free') ? this._imageFlowOffset(img) : null;

            IMAGE_ALIGN_PROPS.forEach(function (prop) { img.style.removeProperty(prop); });

            var decl = IMAGE_ALIGN_STYLES[mode];
            Object.keys(decl).forEach(function (prop) { img.style.setProperty(prop, decl[prop]); });

            if (mode === 'free' && geo) {
                img.style.setProperty('left', geo.left + '%');
                img.style.setProperty('top',  geo.top  + 'px');
                this._clampFreeImage(img);
            }

            /* sem nenhuma declaracao sobrando, o atributo inteiro sai — senao a
               imagem carregaria um `style=""` vazio pra sempre (e o HTML salvo
               de quem nunca alinhou nada deixaria de ser identico ao de antes
               desta versao) */
            if (img.getAttribute('style') === '') img.removeAttribute('style');
        };

        /* clamp e obrigatorio, nao acabamento: `.ozi-editor-content` tem
           overflow-x:hidden (corta sem oferecer scroll) e o wrap tem
           overflow:hidden — imagem empurrada pra fora ficaria inalcancavel, so
           recuperavel pelo modo source. Efeito colateral util: como o editor
           nunca emite negativo, qualquer negativo que o sanitizador veja veio de
           fora e pode ser rejeitado sem custo funcional. */
        OziEditor.prototype._clampFreeImage = function (img) {
            var content = this.content;
            if (!content || !img) return;

            var boxW = content.clientWidth || 1;
            var boxH = Math.max(content.clientHeight, content.scrollHeight) || 1;
            var imgW = img.offsetWidth  || 0;
            var imgH = img.offsetHeight || 0;

            var maxLeftPct = Math.max(0, ((boxW - imgW) / boxW) * 100);
            var maxTopPx   = Math.max(0, boxH - imgH);

            var left = parseFloat(img.style.getPropertyValue('left')) || 0;
            var top  = parseFloat(img.style.getPropertyValue('top'))  || 0;

            img.style.setProperty('left', _round2(Math.min(Math.max(0, left), maxLeftPct)) + '%');
            img.style.setProperty('top',  _round2(Math.min(Math.max(0, top),  maxTopPx))  + 'px');
        };

        /* espelha o modo nos botoes do popover E guarda o pendente no proprio
           elemento do popover (nao num campo da instancia — a toolbar responsiva
           permite mais de um popover "image" vivo no DOM ao mesmo tempo) */
        OziEditor.prototype._syncAlignButtons = function (popoverEl, mode) {
            if (!popoverEl) return;
            var btns = popoverEl.querySelectorAll('[data-ozi-editor-image-align]');
            if (!btns.length) return;   /* modo md: a linha nem foi construida */

            mode = IMAGE_ALIGN_STYLES[mode] ? mode : 'none';
            popoverEl.setAttribute('data-ozi-editor-image-align-pending', mode);

            Array.prototype.forEach.call(btns, function (btn) {
                var on = btn.getAttribute('data-ozi-editor-image-align') === mode;
                btn.classList.toggle('is-active', on);
                btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
        };

        OziEditor.prototype._pendingAlign = function (popoverEl) {
            return (popoverEl && popoverEl.getAttribute('data-ozi-editor-image-align-pending')) || 'none';
        };

        /* ─────────────────────────────────────────────
         * [13c-3] ARRASTO DA IMAGEM LIVRE — v4.7.0
         * mousemove/mouseup vivem no document e sao registrados UMA VEZ no
         * _bindEvents (via _on, rastreado pelo destroy) — gateados por
         * this._imgDrag. Nao existe _off no arquivo: ligar por gesto
         * acumularia entradas no _listeners pra sempre.
         * Sem requestAnimationFrame de proposito — rAF nao dispara de forma
         * confiavel sob --virtual-time-budget (lessons-learned 2026-08-31), e
         * isso deixaria o arrasto sem cobertura de aceite nenhuma.
         * ───────────────────────────────────────────── */

        var IMG_DRAG_THRESHOLD = 4;   /* px — separa clique de arrasto */

        OziEditor.prototype._startImageDrag = function (img, e) {
            this._imgDrag = {
                img:            img,
                startX:         e.clientX,
                startY:         e.clientY,
                startScrollTop: this.content.scrollTop,
                baseLeftPct:    parseFloat(img.style.getPropertyValue('left')) || 0,
                baseTopPx:      parseFloat(img.style.getPropertyValue('top'))  || 0,
                moved:          false
            };
        };

        OziEditor.prototype._moveImageDrag = function (e) {
            var d = this._imgDrag;
            if (!d) return;

            /* botao ja solto (Alt+Tab, menu de contexto, mouseup fora da janela):
               o mouseup nunca chegou e a imagem passaria a seguir o cursor */
            if (e.buttons === 0) { this._imgDrag = null; return; }

            var dx = e.clientX - d.startX;
            /* rolar o content durante o arrasto descolaria a imagem do cursor */
            var dy = (e.clientY - d.startY) + (this.content.scrollTop - d.startScrollTop);

            if (!d.moved && Math.max(Math.abs(dx), Math.abs(dy)) < IMG_DRAG_THRESHOLD) return;
            d.moved = true;

            var boxW = this.content.clientWidth || 1;
            d.img.style.setProperty('left', _round2(d.baseLeftPct + (dx / boxW) * 100) + '%');
            d.img.style.setProperty('top',  _round2(d.baseTopPx + dy) + 'px');
            this._clampFreeImage(d.img);
        };

        OziEditor.prototype._endImageDrag = function () {
            var d = this._imgDrag;
            if (!d) return;
            this._imgDrag = null;

            /* setValue()/_exitSourceMode() podem ter trocado o innerHTML no meio
               do gesto — o no que estavamos movendo virou orfao */
            if (!this.content.contains(d.img)) return false;

            if (!d.moved) return true;   /* foi clique: quem chamou abre o popover */

            this._syncToTextarea();
            this.emitChange();
            return false;
        };

        OziEditor.prototype._setUploadBusy = function (busy, fileName, popover) {
            if (!popover) return;
            var fileInput  = popover.querySelector('[data-ozi-editor-image-file-input]');
            var fileNameEl = popover.querySelector('[data-ozi-editor-image-filename]');
            if (fileInput) fileInput.disabled = busy;
            if (fileNameEl) fileNameEl.textContent = busy ? _t('editor.imageUploading') : (fileName || '');
        };

        /* estilo .then/.catch/.finally (nao async/await) — consistente com o
           resto do arquivo, ES5. Mesmo padrao de fetch com FormData ja usado por
           ozi-loaddata/ozi-select: sem Content-Type manual (o browser monta o
           boundary multipart sozinho), X-CSRF-TOKEN so se o meta tag existir.
           Sucesso exige response.ok E json.status==='ok' E json.url presente —
           um servidor mal configurado que devolve status:'ok' junto de um HTTP
           500 nao deve ser tratado como sucesso. Erro sempre visivel via
           _showWarning, nunca fail-open silencioso (mesma licao da Fase 2).
           `popover` (o elemento .ozi-editor-popover de onde veio o upload) e
           passado pelo handler de 'change' do input de arquivo — necessario pra
           ler alt/width/height e mostrar o estado "enviando" no popover CERTO,
           ja que a toolbar responsiva permite mais de um popover "image". */
        OziEditor.prototype._uploadImage = function (file, popover) {
            var self = this;
            if (!self.uploadUrl || !file || !popover) return;

            self._setUploadBusy(true, file.name, popover);

            var formData = new FormData();
            formData.append('file', file);

            var headers = { 'X-Requested-With': 'XMLHttpRequest' };
            // [4.10.1, SEGURANCA] o token CSRF da sessao so vai para a MESMA ORIGEM
            var csrfMeta = _sameOrigin(self.uploadUrl) ? document.querySelector('meta[name="csrf-token"]') : null;
            if (csrfMeta) headers['X-CSRF-TOKEN'] = csrfMeta.getAttribute('content');

            fetch(self.uploadUrl, { method: 'POST', headers: headers, body: formData })
                .then(function (response) {
                    var ct = String(response.headers.get('content-type') || '').toLowerCase();
                    if (ct.indexOf('application/json') === -1) {
                        throw new Error(_t('editor.imageUploadFailed'));
                    }
                    return response.json().then(function (json) {
                        if (response.ok && json && json.status === 'ok' && json.url) return json.url;
                        // [3.x 2026-12-28] recusa do validate() do Laravel (422): o motivo. Outro erro fica no
                        // aviso genérico: o message de um 500 pode trazer detalhe do servidor.
                        var why = json && json.errors && json.errors.file;
                        why = response.status === 422 && json && ((Array.isArray(why) && why[0]) || json.message);
                        throw new Error((json && json.status === 'error' && json.message) || (typeof why === 'string' && why) || _t('editor.imageUploadFailed'));
                    });
                })
                .then(function (url) {
                    var altInput    = popover.querySelector('[data-ozi-editor-image-alt-input]');
                    var widthInput  = popover.querySelector('[data-ozi-editor-image-width-input]');
                    var heightInput = popover.querySelector('[data-ozi-editor-image-height-input]');
                    self._applyImageUrl(url,
                        altInput    ? altInput.value    : '',
                        widthInput  ? widthInput.value  : '',
                        heightInput ? heightInput.value : '',
                        self._pendingAlign(popover));
                    self._togglePopover(self._popoverIdFromElement(popover), true);
                })
                .catch(function (err) {
                    self._showWarning((err && err.message) || _t('editor.imageUploadFailed'));
                })
                .finally(function () {
                    self._setUploadBusy(false, null, popover);
                });
        };

        return {
            /* botão da toolbar (o núcleo chama no lugar do botão desabilitado) */
            build: function (self, label) { return self._buildImageButton(label); },
            /* ícones que não são de ferramenta (o núcleo chama depois de montar o botão) */
            icons: function (self, root) {
                var h = _h();
                /* botoes de alinhamento de imagem (v4.7.0) — vivem DENTRO do popover
                   e nao carregam data-ozi-editor-tool de proposito (o dispatcher
                   generico os executaria como ferramenta), entao o laco principal
                   tambem nao alcanca. Icone proprio por modo: os icon-left/center/
                   right existentes sao de alinhamento de TEXTO e ja estao em uso. */
                Array.prototype.forEach.call(root.querySelectorAll('[data-ozi-editor-image-align-icon]'), function (btn) {
                    var iconEl = btn.querySelector('.ozi-editor-popover-align-icon');
                    var name   = btn.getAttribute('data-ozi-editor-image-align-icon');
                    if (!iconEl) return;
                    if (!h.icon) { iconEl.textContent = btn.getAttribute('data-ozi-editor-image-align'); return; }
                    h.icon(iconEl, name, { plugin: 'editor', fallback: btn.getAttribute('data-ozi-editor-image-align') });
                });
            },
            /* ouvintes da instância, pelo self._on (o destroy remove) */
            bind: function (self) {
            /* clicar numa <img> do content abre o popover de edicao dela direto
               (Fase 3, ajuste pos-revisao do usuario) — sem isso seria preciso
               clicar na imagem E DEPOIS no botao "image" da toolbar. Seleciona
               o no da imagem manualmente (Range.selectNode) antes de abrir, pra
               _getSelectedImage() no onOpen encontrar a mesma imagem clicada.
               stopPropagation() evita que o listener de "clique fora" (ligado no
               document, mais abaixo) feche este popover no mesmo evento —
               clicar dentro do content nao esta dentro do wrap do popover
               "image" (que so contem botao+popover, nao o content inteiro).
               Nao ha um botao "clicado" pra derivar o id (o clique foi no
               content, nao na toolbar) — com a toolbar responsiva pode haver
               mais de um trigger "image" no DOM (uma por variante de
               breakpoint); usa o trigger VISIVEL no momento (_visibleToolTrigger,
               ver secao [11b]/popover generico). */
            function openImagePopoverFor(img) {
                var range = document.createRange();
                range.selectNode(img);
                var sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
                self._saveSelection();
                var trigger = self._visibleToolTrigger('image');
                if (!trigger) return;
                var id = trigger.getAttribute('data-ozi-editor-popover-id');
                // [3.x E7] o popover abre junto da imagem (o núcleo usa a âncora enquanto ela está no conteúdo)
                var entry = self._popoverEntry(id);
                if (entry) entry.anchor = img;
                self._openPopover(id);
            }

            /* [3.x E7] popover de imagem aberto agora? (arrastar esconde e, ao soltar, ele volta) */
            function imagePopoverOpen() {
                return (self._popovers || []).some(function (p) { return /^image-/.test(p.name) && _isShown(p.el); });
            }

            self._on(self.wrap, 'mousedown', function (e) {
                if (self.isDisabled) return;
                var img = self._closestIn(e.target, '.ozi-editor-content img');
                if (!img) return;
                e.preventDefault();
                e.stopPropagation();

                /* [v4.7.0] imagem em modo livre e ARRASTAVEL: o popover so abre no
                   mouseup, e so se o gesto tiver sido um clique (< 4px). Imagem
                   normal mantem o comportamento anterior byte a byte — abrir no
                   mousedown — porque o aceite da Fase 3 dispara so `mousedown` e
                   exige o popover aberto; adiar pra todo mundo regrediria ele. */
                if (e.button === 0 && !self.isSourceMode && self._getImageAlign(img) === 'free') {
                    var reopen = imagePopoverOpen();
                    self._startImageDrag(img, e);
                    self._imgDrag.reopen = reopen;
                    /* [3.x E7] o popover fica junto da imagem e cobriria o arrasto: some agora
                       e volta ao soltar, se estava aberto */
                    self._closeAllPopovers();
                    return;
                }

                openImagePopoverFor(img);
            });

            /* arrasto da imagem livre — registrados UMA VEZ (ver [13c-3]) */
            self._on(document, 'mousemove', function (e) {
                if (!self._imgDrag) return;
                self._moveImageDrag(e);
            });

            self._on(document, 'mouseup', function () {
                if (!self._imgDrag) return;
                var img    = self._imgDrag.img;
                var reopen = !!self._imgDrag.reopen;
                var click  = self._endImageDrag() === true;   /* true = foi clique, nao arrasto */
                if ((click || reopen) && self.content.contains(img)) openImagePopoverFor(img);
            });

            /* linha "Alinhamento" do popover de imagem — com imagem selecionada
               aplica na hora (precedente dos swatches de cor); sem imagem, guarda
               o pendente e o Aplicar usa na insercao */
            self._on(self.wrap, 'mousedown', function (e) {
                var btn = self._closestIn(e.target, '[data-ozi-editor-image-align]');
                if (!btn) return;
                e.preventDefault();
                e.stopPropagation();
                if (self.isDisabled) return;

                var popover = btn.closest('.ozi-editor-popover');
                var mode    = btn.getAttribute('data-ozi-editor-image-align');
                self._syncAlignButtons(popover, mode);

                /* o onOpen do popover foca o campo de URL, e focar um <input>
                   move a selecao do documento pra dentro dele — sem restaurar,
                   _getSelectedImage() nunca acharia a imagem. Mesmo motivo pelo
                   qual os handlers de aplicar/remover ja fazem isso. */
                self._restoreSelection();

                var img = self._getSelectedImage();
                if (!img) return;

                self._applyImageAlign(img, mode);
                self._syncToTextarea();
                self.emitChange();
            });

            /* popover de imagem — aplicar por URL (campos lidos a partir do
               popover do botao clicado, mesmo motivo do link acima) */
            self._on(self.wrap, 'mousedown', function (e) {
                var btn = self._closestIn(e.target, '[data-ozi-editor-image-apply]');
                if (!btn) return;
                e.preventDefault();
                if (self.isDisabled) return;
                var popover = btn.closest('.ozi-editor-popover');
                self._restoreSelection();
                self._applyImageUrl(
                    popover.querySelector('[data-ozi-editor-image-url-input]').value,
                    popover.querySelector('[data-ozi-editor-image-alt-input]').value,
                    popover.querySelector('[data-ozi-editor-image-width-input]').value,
                    popover.querySelector('[data-ozi-editor-image-height-input]').value,
                    self._pendingAlign(popover));
                self._togglePopover(self._popoverIdFromElement(btn), true);
            });

            /* popover de imagem — remover */
            self._on(self.wrap, 'mousedown', function (e) {
                var btn = self._closestIn(e.target, '[data-ozi-editor-image-remove]');
                if (!btn || btn.disabled) return;
                e.preventDefault();
                if (self.isDisabled) return;
                self._restoreSelection();
                self._removeImage();
                self._togglePopover(self._popoverIdFromElement(btn), true);
            });

            /* popover de imagem — Enter no campo de URL aplica */
            self._on(self.wrap, 'keydown', function (e) {
                var input = self._closestIn(e.target, '[data-ozi-editor-image-url-input]');
                if (!input) return;
                if (e.key !== 'Enter') return;
                e.preventDefault();
                var popover = input.closest('.ozi-editor-popover');
                self._restoreSelection();
                self._applyImageUrl(
                    input.value,
                    popover.querySelector('[data-ozi-editor-image-alt-input]').value,
                    popover.querySelector('[data-ozi-editor-image-width-input]').value,
                    popover.querySelector('[data-ozi-editor-image-height-input]').value,
                    self._pendingAlign(popover));
                self._togglePopover(self._popoverIdFromElement(input), true);
            });

            /* popover de imagem — selecionar arquivo dispara upload automatico
               (mesmo espirito de acao imediata ja usado em paste/pasteFmt na
               Fase 2 — selecionar o arquivo ja e o gesto de intencao). Passa o
               popover do proprio input (nao um campo singular na instancia) —
               _uploadImage le alt/width/height e mostra o estado "enviando"
               dentro DESSE popover especifico. */
            self._on(self.wrap, 'change', function (e) {
                var input = self._closestIn(e.target, '[data-ozi-editor-image-file-input]');
                if (!input || !input.files || !input.files[0]) return;
                if (self.isDisabled) return;
                var file = input.files[0];
                input.value = '';
                self._restoreSelection();
                self._uploadImage(file, input.closest('.ozi-editor-popover'));
            });
            }
        };
    }

    // o editor pode ainda não ter carregado (ordem trocada): a fila é drenada por ele
    var api = window.OZI && window.OZI.components && window.OZI.components.editor;
    if (api && typeof api._registerTool === 'function') api._registerTool('image', factory);
    else (window.__oziEditorTools = window.__oziEditorTools || []).push(['image', factory]);

})(window, document);
