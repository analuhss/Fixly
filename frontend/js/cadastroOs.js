document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('formOS');
    if (!form) return;

    // Elementos de passos
    const passos = Array.from(document.querySelectorAll('.passo'));
    const pontos = Array.from(document.querySelectorAll('.paginacao .ponto'));
    const btnAnterior = document.getElementById('passoAnterior');
    const btnProximo = document.getElementById('passoProximo');
    const botaoCadastrar = document.getElementById('botaoCadastrar');
    const mensagemEl = document.getElementById('mensagem');
    let passoAtual = 0;

    // Elementos de seleção de cliente
    const buscaClienteInput = document.getElementById('buscaCliente');
    const selectCliente = document.getElementById('selectCliente');
    const btnClienteAnt = document.getElementById('btnClienteAnterior');
    const btnClienteProx = document.getElementById('btnProximoCliente');
    const contadorClientes = document.getElementById('contadorClientes');

    // Inputs do formulário
    const inputClienteId = document.getElementById('clienteId');
    const inputNomeCliente = document.getElementById('nomeCliente');
    const inputTelefone = document.getElementById('telefone');
    const inputEmail = document.getElementById('email');
    const inputTecnico = document.getElementById('tecnico');
    const inputMaoDeObra = document.getElementById('maoDeObra');
    const inputMateriais = document.getElementById('materiais');
    const inputValorFinal = document.getElementById('valorFinal');

    let todosClientes = [];
    let clientesFiltrados = [];
    let idTecnicoLogado = null;

    // =========================================================
    // 1. PREENCHER DATA/HORA ATUAL E TÉCNICO LOGADO
    // =========================================================
    const agora = new Date();
    const dataInput = document.getElementById('dataAbertura');
    const horaInput = document.getElementById('horaAbertura');
    if (dataInput && !dataInput.value) {
        dataInput.value = agora.toISOString().split('T')[0];
    }
    if (horaInput && !horaInput.value) {
        horaInput.value = agora.toTimeString().slice(0, 5);
    }

    try {
        const resPerfil = await fetch('/api/perfil', { credentials: 'include' });
        if (resPerfil.ok) {
            const perfil = await resPerfil.json();
            if (inputTecnico && perfil.nome) {
                inputTecnico.value = perfil.nome;
            }
            idTecnicoLogado = perfil.id || perfil.idUsuario || perfil.idTecnico || null;
        }
    } catch (e) {
        console.warn('Não foi possível obter o nome do técnico logado:', e);
    }

    // =========================================================
    // 2. BUSCAR E SELECIONAR CLIENTES CADASTRADOS
    // =========================================================
    function renderizarSelectClientes(lista) {
        if (!selectCliente) return;
        selectCliente.innerHTML = '<option value="">-- Selecione um cliente ou preencha manualmente --</option>';

        lista.forEach((c) => {
            const id = c.id || c.idUsuario || c.idCliente;
            const opt = document.createElement('option');
            opt.value = id;
            const cpfTexto = c.cpf ? ` (${c.cpf})` : '';
            opt.textContent = `${c.nome}${cpfTexto} — ${c.email || 'sem e-mail'}`;
            selectCliente.appendChild(opt);
        });

        if (contadorClientes) {
            contadorClientes.textContent = `${lista.length} cliente(s) encontrado(s).`;
        }
    }

    function preencherCamposCliente(cliente) {
        if (!cliente) {
            inputClienteId.value = '';
            inputNomeCliente.value = '';
            inputTelefone.value = '';
            inputEmail.value = '';
            return;
        }
        inputClienteId.value = cliente.id || cliente.idUsuario || cliente.idCliente || '';
        inputNomeCliente.value = cliente.nome || '';
        inputTelefone.value = cliente.telefone || '';
        inputEmail.value = cliente.email || '';
    }

    try {
        const res = await fetch('/api/usuarios/admin', { credentials: 'include' });
        if (res.ok) {
            const dados = await res.json();
            const listaBruta = Array.isArray(dados) ? dados : (dados.usuarios || dados.clientes || []);
            todosClientes = listaBruta.filter((u) => !u.tipo || u.tipo.toLowerCase() === 'cliente');
            clientesFiltrados = [...todosClientes];
            renderizarSelectClientes(clientesFiltrados);
        } else if (contadorClientes) {
            contadorClientes.textContent = 'Preencha os dados do cliente manualmente.';
        }
    } catch (err) {
        console.warn('Erro ao carregar lista de clientes:', err);
        if (contadorClientes) {
            contadorClientes.textContent = 'Preencha os dados do cliente manualmente.';
        }
    }

    if (buscaClienteInput) {
        buscaClienteInput.addEventListener('input', () => {
            const termo = buscaClienteInput.value.toLowerCase().trim();
            clientesFiltrados = todosClientes.filter((c) =>
                (c.nome || '').toLowerCase().includes(termo) ||
                (c.email || '').toLowerCase().includes(termo) ||
                (c.cpf || '').toLowerCase().includes(termo)
            );
            renderizarSelectClientes(clientesFiltrados);
        });
    }

    if (selectCliente) {
        selectCliente.addEventListener('change', () => {
            const idSel = selectCliente.value;
            const cli = todosClientes.find((c) => String(c.id || c.idUsuario || c.idCliente) === String(idSel));
            preencherCamposCliente(cli);
        });
    }

    if (btnClienteAnt && btnClienteProx && selectCliente) {
        btnClienteAnt.addEventListener('click', () => {
            if (selectCliente.options.length <= 1) return;
            const novoIdx = selectCliente.selectedIndex <= 1 ? selectCliente.options.length - 1 : selectCliente.selectedIndex - 1;
            selectCliente.selectedIndex = novoIdx;
            selectCliente.dispatchEvent(new Event('change'));
        });

        btnClienteProx.addEventListener('click', () => {
            if (selectCliente.options.length <= 1) return;
            const novoIdx = selectCliente.selectedIndex >= selectCliente.options.length - 1 ? 1 : selectCliente.selectedIndex + 1;
            selectCliente.selectedIndex = novoIdx;
            selectCliente.dispatchEvent(new Event('change'));
        });
    }

    // =========================================================
    // 3. CÁLCULO AUTOMÁTICO DO ORÇAMENTO (TAXA R$ 60,00 + CUSTOS)
    // =========================================================
    function parseMoeda(str) {
        if (!str) return 0;
        const limpo = String(str).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
        const num = parseFloat(limpo);
        return isNaN(num) ? 0 : num;
    }

    function atualizarValorFinal() {
        const taxa = 60;
        const maoObra = parseMoeda(inputMaoDeObra?.value);
        const materiais = parseMoeda(inputMateriais?.value);
        const total = taxa + maoObra + materiais;

        if (inputValorFinal) {
            inputValorFinal.value = total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        }
    }

    if (inputMaoDeObra) inputMaoDeObra.addEventListener('input', atualizarValorFinal);
    if (inputMateriais) inputMateriais.addEventListener('input', atualizarValorFinal);
    atualizarValorFinal();

    // =========================================================
    // 4. CONTROLE DOS PASSOS DO FORMULÁRIO (1 -> 2 -> 3)
    // =========================================================
    function mostrarPasso(indice) {
        passoAtual = Math.max(0, Math.min(indice, passos.length - 1));

        passos.forEach((sec, idx) => {
            sec.hidden = idx !== passoAtual;
        });

        pontos.forEach((pt, idx) => {
            pt.classList.toggle('ativo', idx === passoAtual);
            pt.setAttribute('aria-current', idx === passoAtual ? 'step' : 'false');
        });

        if (btnAnterior) btnAnterior.disabled = passoAtual === 0;
        if (btnProximo) btnProximo.disabled = passoAtual === passos.length - 1;
    }

    function validarPassoAtual() {
        const camposObrigatorios = passos[passoAtual].querySelectorAll('[required]');
        for (const campo of camposObrigatorios) {
            if (!campo.value.trim()) {
                campo.focus();
                mensagemEl.textContent = 'Preencha todos os campos obrigatórios antes de avançar.';
                mensagemEl.style.color = '#ef4444';
                return false;
            }
        }
        mensagemEl.textContent = '';
        return true;
    }

    if (btnAnterior) {
        btnAnterior.addEventListener('click', () => mostrarPasso(passoAtual - 1));
    }

    if (btnProximo) {
        btnProximo.addEventListener('click', () => {
            if (validarPassoAtual()) mostrarPasso(passoAtual + 1);
        });
    }

    pontos.forEach((pt, idx) => {
        pt.addEventListener('click', () => {
            if (idx <= passoAtual || validarPassoAtual()) {
                mostrarPasso(idx);
            }
        });
    });

    mostrarPasso(0);

    // =========================================================
    // 5. ENVIO DA ORDEM DE SERVIÇO PARA O SERVIDOR
    // =========================================================
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        for (let i = 0; i < passos.length; i++) {
            const obrig = passos[i].querySelectorAll('[required]');
            for (const campo of obrig) {
                if (!campo.value.trim()) {
                    mostrarPasso(i);
                    campo.focus();
                    mensagemEl.textContent = 'Preencha todos os campos obrigatórios.';
                    mensagemEl.style.color = '#ef4444';
                    return;
                }
            }
        }

        const maoObraNum = parseMoeda(inputMaoDeObra?.value);
        const materiaisNum = parseMoeda(inputMateriais?.value);
        const valorTotalNum = 60 + maoObraNum + materiaisNum;
        const statusSelecionado = document.querySelector('input[name="status"]:checked')?.value || 'analise';

        const payload = {
            clienteId: inputClienteId.value.trim(),
            nome: inputNomeCliente.value.trim(),
            telefone: inputTelefone.value.trim(),
            email: inputEmail.value.trim(),
            dataAbertura: document.getElementById('dataAbertura')?.value || '',
            horaAbertura: document.getElementById('horaAbertura')?.value || '',
            marca: document.getElementById('marca')?.value.trim() || '',
            modelo: document.getElementById('modelo')?.value.trim() || '',
            perifericos: document.getElementById('perifericos')?.value.trim() || '',
            descricao: document.getElementById('descricao')?.value.trim() || '',
            tecnico: inputTecnico?.value.trim() || '',
            idTecnico: idTecnicoLogado,
            diagnostico: document.getElementById('diagnostico')?.value.trim() || '',
            servico_executado: document.getElementById('servicos')?.value.trim() || '',
            pecas: document.getElementById('pecas')?.value.trim() || '',
            data_finalizacao: document.getElementById('dataFinalizacao')?.value || null,
            mao_de_obra: maoObraNum,
            materiais: materiaisNum,
            taxa_analise: 60,
            valor: valorTotalNum,
            status: statusSelecionado
        };

        botaoCadastrar.disabled = true;
        botaoCadastrar.textContent = 'Cadastrando OS...';
        mensagemEl.textContent = 'Salvando ordem de serviço...';
        mensagemEl.style.color = '#a1a1aa';

        try {
            const res = await fetch('/api/ordens', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            });

            const dados = await res.json();

            if (!res.ok) {
                throw new Error(dados.mensagem || dados.message || 'Erro ao cadastrar OS.');
            }

            mensagemEl.textContent = `OS# ${dados.idChamado || dados.id || ''} cadastrada com sucesso! Redirecionando...`;
            mensagemEl.style.color = '#22c55e';

            setTimeout(() => {
                window.location.href = '/ordens-p';
            }, 1200);
        } catch (erro) {
            console.error('Erro ao cadastrar OS:', erro);
            mensagemEl.textContent = erro.message;
            mensagemEl.style.color = '#ef4444';
        } finally {
            botaoCadastrar.disabled = false;
            botaoCadastrar.textContent = 'Cadastrar OS';
        }
    });
});