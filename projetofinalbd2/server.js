// Servidor da Loja do Zé
// O navegador conversa com ESTE servidor (mesma origem, então não há CORS).
// Só o servidor conversa com o Neon, e a senha do banco nunca chega ao navegador.
const http = require('http')
const fs = require('fs')
const path = require('path')
const { executarQueryNeon } = require('./script_db_quantum.js')

const PORTA = process.env.PORT || 3001

const arquivos = {
    '/': { arquivo: 'index.html', tipo: 'text/html; charset=utf-8' },
    '/index.html': { arquivo: 'index.html', tipo: 'text/html; charset=utf-8' },
    '/categoria.js': { arquivo: 'categoria.js', tipo: 'text/javascript; charset=utf-8' },
    '/produto.js': { arquivo: 'produto.js', tipo: 'text/javascript; charset=utf-8' },
    '/style.css': { arquivo: 'style.css', tipo: 'text/css; charset=utf-8' }
}

function responderJSON(res, status, dados) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify(dados))
}

function lerCorpo(req) {
    return new Promise((resolve, reject) => {
        let corpo = ''
        req.on('data', pedaco => corpo += pedaco)
        req.on('end', () => {
            try { resolve(JSON.parse(corpo || '{}')) }
            catch (erro) { reject(erro) }
        })
    })
}

const servidor = http.createServer(async (req, res) => {
    // GET /api/categorias -> lista as categorias
    if (req.url === '/api/categorias' && req.method === 'GET') {
        const linhas = await executarQueryNeon('SELECT * FROM categoria ORDER BY id_categoria')
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao consultar o banco' })
        return responderJSON(res, 200, linhas)
    }

    // POST /api/categorias -> cadastra uma categoria nova
    if (req.url === '/api/categorias' && req.method === 'POST') {
        let corpo
        try { corpo = await lerCorpo(req) }
        catch { return responderJSON(res, 400, { erro: 'JSON inválido' }) }

        const descricao = (corpo.descricao || '').trim()
        if (!descricao) return responderJSON(res, 400, { erro: 'Informe a descrição' })

        const linhas = await executarQueryNeon(
            'INSERT INTO categoria (descricao) VALUES ($1) RETURNING *',
            [descricao]
        )
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao inserir no banco' })
        return responderJSON(res, 201, linhas[0])
    }

    // PUT /api/categorias/:id -> edita a descrição de uma categoria
    const rotaId = req.url.match(/^\/api\/categorias\/(\d+)$/)

    if (rotaId && req.method === 'PUT') {
        let corpo
        try { corpo = await lerCorpo(req) }
        catch { return responderJSON(res, 400, { erro: 'JSON inválido' }) }

        const descricao = (corpo.descricao || '').trim()
        if (!descricao) return responderJSON(res, 400, { erro: 'Informe a descrição' })

        const linhas = await executarQueryNeon(
            'UPDATE categoria SET descricao = $1 WHERE id_categoria = $2 RETURNING *',
            [descricao, rotaId[1]]
        )
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao editar no banco' })
        if (linhas.length === 0) return responderJSON(res, 404, { erro: 'Categoria não encontrada' })
        return responderJSON(res, 200, linhas[0])
    }

    // DELETE /api/categorias/:id -> exclui uma categoria
    if (rotaId && req.method === 'DELETE') {
        const linhas = await executarQueryNeon(
            'DELETE FROM categoria WHERE id_categoria = $1 RETURNING *',
            [rotaId[1]]
        )
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao excluir (a categoria pode estar em uso)' })
        if (linhas.length === 0) return responderJSON(res, 404, { erro: 'Categoria não encontrada' })
        return responderJSON(res, 200, linhas[0])
    }

    // ---------- PRODUTOS ----------
    // GET /api/produtos -> lista os produtos já com o nome da categoria
    if (req.url === '/api/produtos' && req.method === 'GET') {
        const linhas = await executarQueryNeon(
            `SELECT p.id_produto, p.descricao, p.id_categoria, c.descricao AS categoria
             FROM produto p
             JOIN categoria c ON c.id_categoria = p.id_categoria
             ORDER BY p.id_produto`
        )
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao consultar o banco' })
        return responderJSON(res, 200, linhas)
    }

    // POST /api/produtos -> cadastra um produto novo
    if (req.url === '/api/produtos' && req.method === 'POST') {
        let corpo
        try { corpo = await lerCorpo(req) }
        catch { return responderJSON(res, 400, { erro: 'JSON inválido' }) }

        const descricao = (corpo.descricao || '').trim()
        const idCategoria = Number(corpo.id_categoria)
        if (!descricao) return responderJSON(res, 400, { erro: 'Informe a descrição' })
        if (!Number.isInteger(idCategoria) || idCategoria <= 0) return responderJSON(res, 400, { erro: 'Escolha uma categoria' })

        const linhas = await executarQueryNeon(
            'INSERT INTO produto (descricao, id_categoria) VALUES ($1, $2) RETURNING *',
            [descricao, idCategoria]
        )
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao inserir no banco (a categoria existe?)' })
        return responderJSON(res, 201, linhas[0])
    }

    const rotaProdutoId = req.url.match(/^\/api\/produtos\/(\d+)$/)

    // PUT /api/produtos/:id -> edita descrição e categoria de um produto
    if (rotaProdutoId && req.method === 'PUT') {
        let corpo
        try { corpo = await lerCorpo(req) }
        catch { return responderJSON(res, 400, { erro: 'JSON inválido' }) }

        const descricao = (corpo.descricao || '').trim()
        const idCategoria = Number(corpo.id_categoria)
        if (!descricao) return responderJSON(res, 400, { erro: 'Informe a descrição' })
        if (!Number.isInteger(idCategoria) || idCategoria <= 0) return responderJSON(res, 400, { erro: 'Escolha uma categoria' })

        const linhas = await executarQueryNeon(
            'UPDATE produto SET descricao = $1, id_categoria = $2 WHERE id_produto = $3 RETURNING *',
            [descricao, idCategoria, rotaProdutoId[1]]
        )
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao editar no banco' })
        if (linhas.length === 0) return responderJSON(res, 404, { erro: 'Produto não encontrado' })
        return responderJSON(res, 200, linhas[0])
    }

    // DELETE /api/produtos/:id -> exclui um produto
    if (rotaProdutoId && req.method === 'DELETE') {
        const linhas = await executarQueryNeon(
            'DELETE FROM produto WHERE id_produto = $1 RETURNING *',
            [rotaProdutoId[1]]
        )
        if (linhas === null) return responderJSON(res, 500, { erro: 'Falha ao excluir no banco' })
        if (linhas.length === 0) return responderJSON(res, 404, { erro: 'Produto não encontrado' })
        return responderJSON(res, 200, linhas[0])
    }

    // Arquivos da página
    const rota = arquivos[req.url]
    if (rota) {
        res.writeHead(200, { 'Content-Type': rota.tipo })
        return fs.createReadStream(path.join(__dirname, rota.arquivo)).pipe(res)
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Página não encontrada')
})

// Só sobe a porta quando roda com "node server.js" (localmente)
if (require.main === module) {
    servidor.listen(PORTA, () => {
        console.log(`Loja do Zé rodando em http://localhost:${PORTA}`)
    })
}

module.exports = (req, res) => servidor.emit('request', req, res)
