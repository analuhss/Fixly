document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('formOs-p') || document.getElementById('formOS');
    if (!form) return;

    const buscaInput = document.getElementById('buscaClienteProf') || document.getElementById('buscaCliente');
    const selectCliente = document.getElementById('selectClienteProf') || document.getElementById('selectCliente');
    const btnAnterior = document.getElementById('btnClienteAnterior');
    const btnProximo = document.getElementById('btnProximoCliente');
    const contadorEl = document.getElementById('contadorClientesProf') || document.getElementById('contadorClientes');

    const inputClienteId = document.getElementById('clienteId');
    const inputNome = document.getElementById('nomeCliente');
    const inputTelefone = document.getElementById('telefone');
    const inputEmail = document.getElementById('email');
    const botaoSolicitar = document.getElementById('botaoSolicitar') || document.getElementById('botaoCadastrar');
    const mensagemEl = document.getElementById('mensagem');

    let todosClientes = [];
    let clientesFiltrados = [];
    let tecnicoLogado = { id: null, nome: '' };

    // 1. Obtém os dados do profissional logado
    try {
        const resPerfil = await fetch('/api/perfil', { credentials: 'include' });
        if (resPerfil.ok) {
            const perfil = await resPerfil.json();
            tecnicoLogado.id = perfil.id || perfil.idUsuario || perfil.idTecnico || null;
            tecnicoLogado.nome = perfil.nome || '';
        }
    } catch (erro) {
        console.warn('Não foi possível obter o perfil do técnico:', erro);
    }

    // 2. Renderiza e filtra clientes cadastrados
    function renderizarListaClientes(lista) {
        if (!selectCliente) return;
        selectCliente.innerHTML = '<option value="">-- Selecione um cliente ou preencha manualmente --</option>';

        lista.forEach((cli) => {
            const id = cli.id || cli.idUsuario || cli.idCliente;
            const opt = document.createElement('option');
            opt.value = id;
            const cpfInfo = cli.cpf ? ` (${cli.cpf})` : '';
            opt.textContent = `${cli.nome}${cpfInfo} — ${cli.email || 'sem e-mail'}`;
            selectCliente.appendChild(opt);
        });

        if (contadorEl) {
            contadorEl.textContent = `${lista.length} cliente(s) encontrado(s).`;
        }
    }

    function preencherDadosCliente(cli) {
        if (!cli) {
            if (inputClienteId) inputClienteId.value = '';
            if (inputNome) inputNome.value = '';
            if (inputTelefone) inputTelefone.value = '';
            if (inputEmail) inputEmail.value = '';
            return;
        }
        if (inputClienteId) inputClienteId.value = cli.id || cli.idUsuario || cli.idCliente || '';
        if (inputNome) inputNome.value = cli.nome || '';
        if (inputTelefone) inputTelefone.value = cli.telefone || '';
        if (inputEmail) inputEmail.value = cli.email || '';
    }

    try {
        const res = await fetch('/api/clientes', { credentials: 'include' });
        if (res.ok) {
            const dados = await res.json();
            const listaBruta = Array.isArray(dados) ? dados : (dados.usuarios || dados.clientes || []);
            todosClientes = listaBruta.filter((u) => {
                const t = (u.tipo || 'cliente').toLowerCase().trim();
                return t === 'cliente' || t === 'c' || t === 'usuario';
            });
            clientesFiltrados = [...todosClientes];
            renderizarListaClientes(clientesFiltrados);
        } else {
            console.warn('Status ao buscar clientes:', res.status);
            if (contadorEl) contadorEl.textContent = 'Preencha os dados do cliente manualmente.';
        }
    } catch (erro) {
        console.error('Erro ao buscar clientes:', erro);
        if (contadorEl) contadorEl.textContent = 'Preencha os dados do cliente manualmente.';
    }

    if (buscaInput) {
        buscaInput.addEventListener('input', () => {
            const termo = buscaInput.value.toLowerCase().trim();
            clientesFiltrados = todosClientes.filter((c) =>
                (c.nome || '').toLowerCase().includes(termo) ||
                (c.email || '').toLowerCase().includes(termo) ||
                (c.cpf || '').toLowerCase().includes(termo)
            );
            renderizarListaClientes(clientesFiltrados);

            if (clientesFiltrados.length === 1 && termo.length > 0 && selectCliente) {
                selectCliente.selectedIndex = 1;
                preencherDadosCliente(clientesFiltrados[0]);
            }
        });
    }

    if (selectCliente) {
        selectCliente.addEventListener('change', () => {
            const idSelecionado = selectCliente.value;
            const clienteObj = todosClientes.find(
                (c) => String(c.id || c.idUsuario || c.idCliente) === String(idSelecionado)
            );
            preencherDadosCliente(clienteObj);
        });
    }

    if (btnAnterior && btnProximo && selectCliente) {
        btnAnterior.addEventListener('click', () => {
            if (selectCliente.options.length <= 1) return;
            const novoIdx = selectCliente.selectedIndex <= 1 ? selectCliente.options.length - 1 : selectCliente.selectedIndex - 1;
            selectCliente.selectedIndex = novoIdx;
            selectCliente.dispatchEvent(new Event('change'));
        });

        btnProximo.addEventListener('click', () => {
            if (selectCliente.options.length <= 1) return;
            const novoIdx = selectCliente.selectedIndex >= selectCliente.options.length - 1 ? 1 : selectCliente.selectedIndex + 1;
            selectCliente.selectedIndex = novoIdx;
            selectCliente.dispatchEvent(new Event('change'));
        });
    }

    // 3. Envio da OS para o servidor
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const payload = {
            clienteId: inputClienteId?.value.trim() || null,
            nome: inputNome?.value.trim() || '',
            telefone: inputTelefone?.value.trim() || '',
            email: inputEmail?.value.trim() || '',
            marca: document.getElementById('marca')?.value.trim() || '',
            modelo: document.getElementById('modelo')?.value.trim() || '',
            perifericos: document.getElementById('perifericos')?.value.trim() || '',
            descricao: document.getElementById('descricao')?.value.trim() || '',
            tecnico: tecnicoLogado.nome || null,
            idTecnico: tecnicoLogado.id,
            status: tecnicoLogado.id ? 'aberta' : 'analise'
        };

        if (botaoSolicitar) {
            botaoSolicitar.disabled = true;
            botaoSolicitar.textContent = 'Cadastrando OS...';
        }
        if (mensagemEl) {
            mensagemEl.textContent = 'Salvando ordem de serviço...';
            mensagemEl.style.color = '#a1a1aa';
        }

        try {
            const res = await fetch('/api/ordens', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            });

            const dados = await res.json();

            if (!res.ok) {
                throw new Error(dados.mensagem || dados.message || 'Erro ao cadastrar ordem de serviço.');
            }

            if (mensagemEl) {
                mensagemEl.textContent = `OS# ${dados.idChamado || dados.id || ''} cadastrada com sucesso! Redirecionando...`;
                mensagemEl.style.color = '#22c55e';
            }

            setTimeout(() => {
                window.location.href = '/ordens-p';
            }, 1200);
        } catch (erro) {
            console.error('Erro ao cadastrar OS:', erro);
            if (mensagemEl) {
                mensagemEl.textContent = erro.message;
                mensagemEl.style.color = '#ef4444';
            }
        } finally {
            if (botaoSolicitar) {
                botaoSolicitar.disabled = false;
                botaoSolicitar.textContent = 'Cadastrar OS';
            }
        }
    });
});