// Parte de PRODUTOS (roda no navegador)
// Usa as rotas /api/produtos do server.js.
// O select de categorias é preenchido pelo categoria.js (função aoAtualizarCategorias).

const listaProduto = document.getElementById("lista-produto")
const formularioProduto = document.getElementById("form-produto")
const campoDescricaoProduto = document.getElementById("descricao-produto")
const campoCategoriaProduto = document.getElementById("categoria-produto")
const mensagemProduto = document.getElementById("mensagem-produto")
const botaoSalvarProduto = formularioProduto.querySelector('button[type="submit"]')
const botaoListarProduto = document.getElementById("btn-listar-produto")

let idProdutoEmEdicao = null

// ---------- SELECT DE CATEGORIAS ----------
// Chamada pelo categoria.js sempre que a lista de categorias é carregada
function aoAtualizarCategorias(categorias) {
    const valorAtual = campoCategoriaProduto.value // mantém a escolha ao recarregar

    campoCategoriaProduto.innerHTML = '<option value="">Escolha a categoria</option>'
    categorias.forEach((categoria) => {
        const opcao = document.createElement("option")
        opcao.value = categoria.id_categoria
        opcao.textContent = categoria.descricao
        campoCategoriaProduto.appendChild(opcao)
    })
    campoCategoriaProduto.value = valorAtual

    carregarProdutos() // o nome da categoria pode ter mudado
}

// ---------- LISTAR ----------
async function carregarProdutos() {
    try {
        const resposta = await fetch("/api/produtos")
        const dados = await resposta.json()

        if (!resposta.ok) throw new Error(dados.erro)
        montarListaProdutos(dados)
    } catch (error) {
        mensagemProduto.textContent = `Erro: ${error.message}`
    }
}

function montarListaProdutos(dados) {
    listaProduto.innerHTML = ""

    if (dados.length === 0) {
        listaProduto.innerHTML = "<li>Nenhum produto cadastrado...</li>"
        return
    }

    dados.forEach((produto, indice) => {
        const item = document.createElement("li")

        const texto = document.createElement("span")
        texto.textContent = `${indice + 1} - ${produto.descricao} (${produto.categoria}) `

        const botaoEditar = document.createElement("button")
        botaoEditar.type = "button"
        botaoEditar.className = "btn-editar"
        botaoEditar.textContent = "Editar"
        botaoEditar.addEventListener("click", () => iniciarEdicaoProduto(produto))

        const botaoExcluir = document.createElement("button")
        botaoExcluir.type = "button"
        botaoExcluir.className = "btn-excluir"
        botaoExcluir.textContent = "Excluir"
        botaoExcluir.addEventListener("click", () => excluirProduto(produto))

        item.append(texto, botaoEditar, botaoExcluir)
        listaProduto.appendChild(item)
    })
}

// ---------- CADASTRAR / EDITAR ----------
formularioProduto.addEventListener("submit", async (evento) => {
    evento.preventDefault()

    const descricao = campoDescricaoProduto.value.trim()
    const idCategoria = campoCategoriaProduto.value

    if (!descricao) {
        mensagemProduto.textContent = "Informe a descrição"
        return
    }
    if (!idCategoria) {
        mensagemProduto.textContent = "Escolha uma categoria"
        return
    }

    const editando = idProdutoEmEdicao !== null
    const url = editando ? `/api/produtos/${idProdutoEmEdicao}` : "/api/produtos"

    try {
        const resposta = await fetch(url, {
            method: editando ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ descricao, id_categoria: Number(idCategoria) })
        })
        const dados = await resposta.json()
        if (!resposta.ok) throw new Error(dados.erro)

        formularioProduto.reset() // dispara o "reset" abaixo e sai do modo edição
        mensagemProduto.textContent = editando ? "Produto atualizado!" : "Produto cadastrado!"
        carregarProdutos()
    } catch (error) {
        mensagemProduto.textContent = `Erro: ${error.message}`
    }
})

function iniciarEdicaoProduto(produto) {
    idProdutoEmEdicao = produto.id_produto
    campoDescricaoProduto.value = produto.descricao
    campoCategoriaProduto.value = produto.id_categoria
    botaoSalvarProduto.textContent = "Salvar"
    mensagemProduto.textContent = `Editando "${produto.descricao}" (clique em Limpar para cancelar)`
    campoDescricaoProduto.focus()
}

formularioProduto.addEventListener("reset", () => {
    idProdutoEmEdicao = null
    botaoSalvarProduto.textContent = "Cadastrar"
    mensagemProduto.textContent = ""
})

// ---------- EXCLUIR ----------
async function excluirProduto(produto) {
    if (!confirm(`Excluir o produto "${produto.descricao}"?`)) return

    try {
        const resposta = await fetch(`/api/produtos/${produto.id_produto}`, { method: "DELETE" })
        const dados = await resposta.json()
        if (!resposta.ok) throw new Error(dados.erro)

        if (idProdutoEmEdicao === produto.id_produto) formularioProduto.reset()
        mensagemProduto.textContent = "Produto excluído!"
        carregarProdutos()
    } catch (error) {
        mensagemProduto.textContent = `Erro: ${error.message}`
    }
}

botaoListarProduto.addEventListener("click", carregarProdutos)
