
// No topo do arquivo JS do formulário de cadastro do admin:
if (!window.__cadastroAdminInicializado) {
    window.__cadastroAdminInicializado = true;

    const form = document.getElementById('formCadastro'); // ajuste para o ID do seu <form>
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btnSubmit = form.querySelector('button[type="submit"]');
            if (btnSubmit && btnSubmit.disabled) return; // Impede clique duplo

            if (btnSubmit) {
                btnSubmit.disabled = true;
                btnSubmit.textContent = 'Salvando...';
            }

            try {
                // ... seu código atual do fetch('/api/usuarios/admin', { method: 'POST', ... }) ...
            } finally {
                if (btnSubmit) {
                    btnSubmit.disabled = false;
                    btnSubmit.textContent = 'Cadastrar';
                }
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('formUsuario');
    const radiosTipo = document.querySelectorAll('input[name="tipo"]');
    const blocoProfissional = document.getElementById('blocoProfissional');
    const selectFuncao = document.getElementById('funcao');
    const inputEspecialidades = document.getElementById('especialidades');
    const mensagem = document.getElementById('mensagem');
    const botaoCadastrar = document.getElementById('botaoCadastrar');

    // =========================================================
    // 1. MOSTRAR / ESCONDER BLOCO PROFISSIONAL
    // =========================================================
    function atualizarVisibilidadeProfissional() {
        const selecionado = document.querySelector('input[name="tipo"]:checked');
        const ehProfissional = selecionado && selecionado.value === 'profissional';

        blocoProfissional.hidden = !ehProfissional;
        selectFuncao.required = ehProfissional;

        if (!ehProfissional) {
            selectFuncao.value = '';
            inputEspecialidades.value = '';
        }
    }

    radiosTipo.forEach((radio) => {
        radio.addEventListener('change', atualizarVisibilidadeProfissional);
    });

    atualizarVisibilidadeProfissional();

    // =========================================================
    // 2. MÁSCARAS DE FORMATAÇÃO
    // =========================================================
    const inputCpf = document.getElementById('cpf');
    const inputTelefone = document.getElementById('telefone');
    const inputCep = document.getElementById('cep');

    inputCpf.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '').slice(0, 11);
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        e.target.value = v;
    });

    inputTelefone.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '').slice(0, 11);
        if (v.length > 10) {
            v = v.replace(/^(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
        } else {
            v = v.replace(/^(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
        }
        e.target.value = v.replace(/-$/, '');
    });

    inputCep.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '').slice(0, 8);
        v = v.replace(/^(\d{5})(\d)/, '$1-$2');
        e.target.value = v;
    });

    // =========================================================
    // 3. VALIDAÇÃO DE SENHA E ENVIO PARA O BANCO
    // =========================================================
    form.addEventListener('submit', async (evento) => {
        evento.preventDefault();

        const senha = document.getElementById('senha').value;
        const confirmarSenha = document.getElementById('confirmarSenha').value;

        if (senha !== confirmarSenha) {
            mensagem.textContent = 'As senhas não coincidem. Verifique e tente novamente.';
            mensagem.style.color = '#ef4444';
            return;
        }

        const tipoSelecionado = document.querySelector('input[name="tipo"]:checked').value;
        const ehProfissional = tipoSelecionado === 'profissional';

        const dadosUsuario = {
            tipo: tipoSelecionado,
            nome: document.getElementById('nome').value.trim(),
            cpf: inputCpf.value.trim(),
            nascimento: document.getElementById('nascimento').value || null,
            telefone: inputTelefone.value.trim(),
            email: document.getElementById('email').value.trim(),
            senha: senha,
            cep: inputCep.value.trim() || null,
            endereco: document.getElementById('endereco').value.trim() || null,
            funcao: ehProfissional ? selectFuncao.value : null,
            especialidades: ehProfissional ? (inputEspecialidades.value.trim() || null) : null
        };

        botaoCadastrar.disabled = true;
        mensagem.textContent = 'Cadastrando usuário...';
        mensagem.style.color = '#a1a1aa';

        try {
            const resposta = await fetch('/api/usuarios/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(dadosUsuario)
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(resultado.mensagem || 'Erro ao cadastrar usuário.');
            }

            mensagem.textContent = resultado.mensagem || 'Usuário cadastrado com sucesso!';
            mensagem.style.color = '#22c55e';

            form.reset();
            atualizarVisibilidadeProfissional();

        } catch (erro) {
            console.error('Erro no cadastro:', erro);
            mensagem.textContent = erro.message;
            mensagem.style.color = '#ef4444';
        } finally {
            botaoCadastrar.disabled = false;
        }
    });
});


document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('formUsuario');
    const radiosTipo = document.querySelectorAll('input[name="tipo"]');
    const blocoProfissional = document.getElementById('blocoProfissional');
    const selectFuncao = document.getElementById('funcao');
    const inputEspecialidades = document.getElementById('especialidades');
    const mensagem = document.getElementById('mensagem');
    const botaoCadastrar = document.getElementById('botaoCadastrar');

    // Elementos do Modal de Nova Função
    const modalNovaFuncao = document.getElementById('modalNovaFuncao');
    const btnAbrirModalFuncao = document.getElementById('btnAbrirModalFuncao');
    const btnFecharModalFuncao = document.getElementById('btnFecharModalFuncao');
    const btnCancelarModalFuncao = document.getElementById('btnCancelarModalFuncao');
    const btnSalvarNovaFuncao = document.getElementById('btnSalvarNovaFuncao');
    const inputNovaFuncao = document.getElementById('inputNovaFuncao');

    const STORAGE_FUNCOES_KEY = 'fixly_funcoes_customizadas';

    // =========================================================
    // 0. CARREGAR E GERENCIAR FUNÇÕES NO SELECT + MODAL
    // =========================================================
    function carregarFuncoesSalvas() {
        try {
            const salvas = JSON.parse(localStorage.getItem(STORAGE_FUNCOES_KEY) || '[]');
            salvas.forEach((nomeFuncao) => {
                adicionarOpcaoFuncao(nomeFuncao, false);
            });
        } catch (e) {
            console.error('Erro ao ler funções salvas:', e);
        }
    }

    function adicionarOpcaoFuncao(nome, selecionar = true) {
        const nomeLimpo = nome.trim();
        if (!nomeLimpo) return null;

        // Verifica se já existe no <select> (ignorando maiúsculas/minúsculas)
        const existente = Array.from(selectFuncao.options).find(
            (opt) => opt.value.toLowerCase() === nomeLimpo.toLowerCase()
        );

        if (existente) {
            if (selecionar) selectFuncao.value = existente.value;
            return existente.value;
        }

        const novaOpcao = document.createElement('option');
        novaOpcao.value = nomeLimpo;
        novaOpcao.textContent = nomeLimpo;
        selectFuncao.appendChild(novaOpcao);

        if (selecionar) {
            selectFuncao.value = nomeLimpo;
        }
        return nomeLimpo;
    }

    function abrirModalFuncao() {
        inputNovaFuncao.value = '';
        modalNovaFuncao.hidden = false;
        setTimeout(() => inputNovaFuncao.focus(), 50);
    }

    function fecharModalFuncao() {
        modalNovaFuncao.hidden = true;
    }

    function salvarNovaFuncao() {
        const valor = inputNovaFuncao.value.trim();
        if (!valor) {
            inputNovaFuncao.focus();
            return;
        }

        const funcaoAdicionada = adicionarOpcaoFuncao(valor, true);

        // Persiste no localStorage para continuar disponível nas próximas visitas
        try {
            const salvas = JSON.parse(localStorage.getItem(STORAGE_FUNCOES_KEY) || '[]');
            if (!salvas.some((f) => f.toLowerCase() === funcaoAdicionada.toLowerCase())) {
                salvas.push(funcaoAdicionada);
                localStorage.setItem(STORAGE_FUNCOES_KEY, JSON.stringify(salvas));
            }
        } catch (e) {
            console.error('Erro ao salvar nova função:', e);
        }

        fecharModalFuncao();
    }

    if (btnAbrirModalFuncao) {
        btnAbrirModalFuncao.addEventListener('click', abrirModalFuncao);
        btnFecharModalFuncao.addEventListener('click', fecharModalFuncao);
        btnCancelarModalFuncao.addEventListener('click', fecharModalFuncao);
        btnSalvarNovaFuncao.addEventListener('click', salvarNovaFuncao);

        // Permite confirmar pressionando Enter dentro do input do modal
        inputNovaFuncao.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                salvarNovaFuncao();
            } else if (e.key === 'Escape') {
                fecharModalFuncao();
            }
        });

        // Fecha ao clicar fora da caixa branca do modal
        modalNovaFuncao.addEventListener('click', (e) => {
            if (e.target === modalNovaFuncao) fecharModalFuncao();
        });
    }

    carregarFuncoesSalvas();

    // =========================================================
    // 1. MOSTRAR / ESCONDER BLOCO PROFISSIONAL
    // =========================================================
    function atualizarVisibilidadeProfissional() {
        const selecionado = document.querySelector('input[name="tipo"]:checked');
        const ehProfissional = selecionado && selecionado.value === 'profissional';

        blocoProfissional.hidden = !ehProfissional;
        selectFuncao.required = ehProfissional;

        if (!ehProfissional) {
            selectFuncao.value = '';
            inputEspecialidades.value = '';
        }
    }

    radiosTipo.forEach((radio) => {
        radio.addEventListener('change', atualizarVisibilidadeProfissional);
    });

    atualizarVisibilidadeProfissional();

    // =========================================================
    // 2. MÁSCARAS DE FORMATAÇÃO
    // =========================================================
    const inputCpf = document.getElementById('cpf');
    const inputTelefone = document.getElementById('telefone');
    const inputCep = document.getElementById('cep');

    inputCpf.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '').slice(0, 11);
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d)/, '$1.$2');
        v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        e.target.value = v;
    });

    inputTelefone.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '').slice(0, 11);
        if (v.length > 10) {
            v = v.replace(/^(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
        } else {
            v = v.replace(/^(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
        }
        e.target.value = v.replace(/-$/, '');
    });

    inputCep.addEventListener('input', (e) => {
        let v = e.target.value.replace(/\D/g, '').slice(0, 8);
        v = v.replace(/^(\d{5})(\d)/, '$1-$2');
        e.target.value = v;
    });

    // =========================================================
    // 3. VALIDAÇÃO DE SENHA E ENVIO PARA O BANCO
    // =========================================================
    form.addEventListener('submit', async (evento) => {
        evento.preventDefault();

        if (botaoCadastrar.disabled) return;

        const senha = document.getElementById('senha').value;
        const confirmarSenha = document.getElementById('confirmarSenha').value;

        if (senha !== confirmarSenha) {
            mensagem.textContent = 'As senhas não coincidem. Verifique e tente novamente.';
            mensagem.style.color = '#ef4444';
            return;
        }

        const tipoSelecionado = document.querySelector('input[name="tipo"]:checked').value;
        const ehProfissional = tipoSelecionado === 'profissional';

        const dadosUsuario = {
            tipo: tipoSelecionado,
            nome: document.getElementById('nome').value.trim(),
            cpf: inputCpf.value.trim(),
            nascimento: document.getElementById('nascimento').value || null,
            telefone: inputTelefone.value.trim(),
            email: document.getElementById('email').value.trim(),
            senha: senha,
            cep: inputCep.value.trim() || null,
            endereco: document.getElementById('endereco').value.trim() || null,
            funcao: ehProfissional ? selectFuncao.value : null,
            especialidades: ehProfissional ? (inputEspecialidades.value.trim() || null) : null
        };

        botaoCadastrar.disabled = true;
        botaoCadastrar.textContent = 'Cadastrando...';
        mensagem.textContent = 'Cadastrando usuário...';
        mensagem.style.color = '#a1a1aa';

        try {
            const resposta = await fetch('/api/usuarios/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(dadosUsuario)
            });

            const resultado = await resposta.json();

            if (!resposta.ok) {
                throw new Error(resultado.mensagem || 'Erro ao cadastrar usuário.');
            }

            mensagem.textContent = resultado.mensagem || 'Usuário cadastrado com sucesso!';
            mensagem.style.color = '#22c55e';

            form.reset();
            atualizarVisibilidadeProfissional();

        } catch (erro) {
            console.error('Erro no cadastro:', erro);
            mensagem.textContent = erro.message;
            mensagem.style.color = '#ef4444';
        } finally {
            botaoCadastrar.disabled = false;
            botaoCadastrar.textContent = 'Cadastrar';
        }
    });
});