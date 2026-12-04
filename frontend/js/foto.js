async function carregarFotoCabecalho() {
    const topbarImg = document.getElementById('topbar-avatar-img');
    const topbarSvg = document.getElementById('topbar-avatar-svg');

    if (!topbarImg || !topbarSvg) return;

    try {
        const res = await fetch('/api/perfil', { credentials: 'include' });
        if (!res.ok) return;

        const dados = await res.json();

        if (dados.foto) {
            topbarImg.src = dados.foto;
            topbarImg.style.display = 'block';
            topbarSvg.style.display = 'none';
        } else {
            topbarImg.src = '';
            topbarImg.style.display = 'none';
            topbarSvg.style.display = 'block';
        }
    } catch (erro) {
        console.error('Erro ao carregar foto do cabeçalho:', erro);
    }
}

document.addEventListener('DOMContentLoaded', carregarFotoCabecalho);

function redimensionarAvatar(file, callback) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const tamanho = 300;
            canvas.width = tamanho;
            canvas.height = tamanho;

            const ctx = canvas.getContext('2d');
            // Recorte quadrado centralizado (estilo object-fit: cover)
            const menorLado = Math.min(img.width, img.height);
            const sx = (img.width - menorLado) / 2;
            const sy = (img.height - menorLado) / 2;

            ctx.drawImage(img, sx, sy, menorLado, menorLado, 0, 0, tamanho, tamanho);
            callback(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}