# Sistema de Gerenciamento de Tarefas – SENAI

> Desenvolvido por **Vicenzo Hoffmann** para a Avaliação Prática de Desempenho dos Estudantes (SENAI).

Este projeto implementa as entregas descritas na avaliação prática:

- **DER** em `docs/der.md` (exportar para JPG via Mermaid).
- **Caso de uso** em `docs/caso_de_uso.md`.
- **Script SQL** em `database/schema.sql`.
- **Aplicação web** (frontend + API Express + SQLite) nos diretórios `public/` e `src/`.

## Como executar

```bash
npm install
npm run dev
```

O servidor estará disponível em `http://localhost:3000`. A pasta `public/` é servida automaticamente, então basta abrir o endereço no navegador.

### Produção / Entrega

1. Rode `npm start` para gerar o banco (`database/tasks.db`) automaticamente.
2. Exporte os diagramas (usar Mermaid Live Editor → Export → JPG) seguindo a nomenclatura solicitada.
3. Gere o script SQL definitivo a partir de `database/schema.sql`.
4. Compacte o código fonte e arquivos solicitados usando o padrão `Vicenzo_Hoffmann - Nome_da_entrega.ext`.

## Tecnologias

- Node.js + Express
- SQLite3 (persistência)
- HTML/CSS/JS puro seguindo a identidade visual fornecida (fonte Segoe UI, cor principal `#0056b3`)

## Próximos passos sugeridos

- Adicionar autenticação simples caso o avaliador deseje evoluir o sistema.
- Criar testes automatizados para os serviços de usuário e tarefa.

