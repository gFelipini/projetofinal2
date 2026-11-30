// Este arquivo roda no Navegador (Cliente)
// Ele não fala com o Neon: chama as rotas /api do nosso server.js

const lista = document.getElementById("lista-categoria")
const formulario = document.getElementById("form-categoria")
const campoDescricao = document.getElementById("descricao")
const mensagem = document.getElementById("mensagem")
const botaoSalvar = formulario.querySelector('button[type="submit"]')
const botaoListar = document.getElementById("btn-listar")

let idEmEdicao = null

async function carregarCategorias() {
    try {
        const resposta = await fetch("/api/categorias")
        const dados = await resposta.json()

        if (!resposta.ok) throw new Error(dados.erro)
        montarLista(dados)

        // avisa a parte de Produtos (produto.js) que as categorias mudaram
        if (typeof aoAtualizarCategorias === "function") aoAtualizarCategorias(dados)
    } catch (error) {
        mensagem.textContent = `Erro: ${error.message}`
    }
}

function montarLista(dados) {
    lista.innerHTML = ""

    if (dados.length === 0) {
        lista.innerHTML = "<li>Nenhuma categoria cadastrada...</li>"
        return
    }

    dados.forEach((categoria, indice) => {
        const item = document.createElement("li")

        const texto = document.createElement("span")
        texto.textContent = `${indice + 1} - ${categoria.descricao} `

        const botaoEditar = document.createElement("button")
        botaoEditar.type = "button"
        botaoEditar.className = "btn-editar"
        botaoEditar.textContent = "Editar"
        botaoEditar.addEventListener("click", () => iniciarEdicao(categoria))

        const botaoExcluir = document.createElement("button")
        botaoExcluir.type = "button"
        botaoExcluir.className = "btn-excluir"
        botaoExcluir.textContent = "Excluir"
        botaoExcluir.addEventListener("click", () => excluirCategoria(categoria))

        item.append(texto, botaoEditar, botaoExcluir)
        lista.appendChild(item)
    })
}

// ---------- CADASTRAR / EDITAR ----------
formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault()

    const descricao = campoDescricao.value.trim()
    if (!descricao) {
        mensagem.textContent = "Informe a descrição"
        return
    }

    const editando = idEmEdicao !== null
    const url = editando ? `/api/categorias/${idEmEdicao}` : "/api/categorias"

    try {
        const resposta = await fetch(url, {
            method: editando ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ descricao })
        })
        const dados = await resposta.json()
        if (!resposta.ok) throw new Error(dados.erro)

        formulario.reset() // dispara o "reset" abaixo e sai do modo edição
        mensagem.textContent = editando ? "Categoria atualizada!" : "Categoria cadastrada!"
        carregarCategorias()
    } catch (error) {
        mensagem.textContent = `Erro: ${error.message}`
    }
})

function iniciarEdicao(categoria) {
    idEmEdicao = categoria.id_categoria
    campoDescricao.value = categoria.descricao
    botaoSalvar.textContent = "Salvar"
    mensagem.textContent = `Editando "${categoria.descricao}" (clique em Limpar para cancelar)`
    campoDescricao.focus()
}

formulario.addEventListener("reset", () => {
    idEmEdicao = null
    botaoSalvar.textContent = "Cadastrar"
    mensagem.textContent = ""
})

// ---------- EXCLUIR ----------
async function excluirCategoria(categoria) {
    if (!confirm(`Excluir a categoria "${categoria.descricao}"?`)) return

    try {
        const resposta = await fetch(`/api/categorias/${categoria.id_categoria}`, { method: "DELETE" })
        const dados = await resposta.json()
        if (!resposta.ok) throw new Error(dados.erro)

        if (idEmEdicao === categoria.id_categoria) formulario.reset()
        mensagem.textContent = "Categoria excluída!"
        carregarCategorias()
    } catch (error) {
        mensagem.textContent = `Erro: ${error.message}`
    }
}

botaoListar.addEventListener("click", carregarCategorias)

carregarCategorias()
