# Comparador de Listas Avançado

Ferramenta web 100% client-side para comparar duas listas de itens, com suporte a texto simples, JSON e CSV, visualização de estatísticas, histórico persistente e exportação de resultados.

🔗 **[Acesse online](https://giovanne-portella.github.io/Comparar-listas/)**

---

## Sumário

- [Funcionalidades](#funcionalidades)
- [Como usar](#como-usar)
- [Formatos suportados](#formatos-suportados)
- [Atalhos de teclado](#atalhos-de-teclado)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Detalhes técnicos](#detalhes-técnicos)
- [Rodando localmente](#rodando-localmente)

---

## Funcionalidades

### Comparação
- **Comparação de texto simples** — cada linha é um item; espaços extras e quebras de linha são normalizados automaticamente
- **Comparação de JSON** — comparação profunda (*deep equal*) de objetos e arrays; ignora diferenças de formatação
- **Comparação de CSV** — cada linha vira um objeto JSON com chave→valor a partir do cabeçalho
- **Mode Case Sensitive** — ative/desative a sensibilidade a maiúsculas/minúsculas
- **Índice de Jaccard** — mede a similaridade entre as listas de 0% a 100%

### Entrada de dados
- **Digitação direta** nos campos de texto
- **Upload de arquivo** (.txt, .json, .csv) via botão ou **arrastar e soltar** (*drag & drop*)
- **Trocar listas** — botão ⇄ entre os campos inverte as duas listas em um clique
- **Contador em tempo real** — exibe a quantidade de itens enquanto você digita

### Resultados
| Coluna | Conteúdo |
|--------|----------|
| Itens em Ambas | Itens presentes nas duas listas |
| Apenas na Lista 1 | Itens que não foram encontrados na Lista 2 |
| Apenas na Lista 2 | Itens que não foram encontrados na Lista 1 |

- Barra de similaridade visual (gradiente vermelho → amarelo → verde)
- Cards de estatísticas: total de cada lista, itens em comum, únicos e índice Jaccard
- **Copiar coluna** — copia todos os itens de uma coluna para a área de transferência
- **Exportar .txt** — baixa um arquivo com todos os resultados e estatísticas

### Histórico
- Salva comparações no `localStorage` do navegador (até 100 registros)
- Busca em tempo real por nome, conteúdo ou data
- Filtros rápidos: **Todos**, **Recentes (7 dias)**, **Alta Similaridade ≥ 70%**, **Baixa Similaridade < 30%**
- Carrega ou exclui qualquer registro salvo
- Botão para limpar todo o histórico

### Interface
- **Tema claro / escuro** com toggle no cabeçalho (preferência salva no `localStorage`)
- Layout responsivo para desktop e mobile
- Notificações não-intrusivas (canto superior direito)
- Modal com fechamento por `Esc`, `Enter` ou clique no fundo

---

## Como usar

### 1. Digitar ou colar listas

Cole um item por linha em cada campo:

```
maçã
banana
laranja
```

Ou cole objetos JSON (um por linha):

```json
{"nome": "João", "cidade": "SP"}
{"nome": "Maria", "cidade": "RJ"}
```

### 2. Fazer upload de arquivo

Clique em **📁 Upload** ou arraste o arquivo diretamente para o campo de texto. Formatos aceitos: `.txt`, `.json`, `.csv`.

**Exemplo de CSV:**
```csv
nome,cidade
João,SP
Maria,RJ
```
O CSV é convertido automaticamente para JSON antes da comparação.

### 3. Comparar

Clique em **🔍 Comparar Listas** ou pressione `Ctrl+Enter`. Os resultados são exibidos em três colunas com estatísticas detalhadas.

### 4. Salvar no histórico

Clique em **💾 Salvar no Histórico**, dê um nome à comparação e pressione `Enter` ou clique em **Salvar**.

### 5. Exportar resultados

Clique em **📥 Exportar .txt** para baixar um arquivo com os três grupos de resultados e as estatísticas da comparação.

---

## Formatos suportados

| Formato | Extensão | Comportamento |
|---------|----------|---------------|
| Texto   | `.txt`   | Cada linha é um item |
| JSON    | `.json`  | Array → um item por elemento; objeto único → serializado como string |
| CSV     | `.csv`   | Cabeçalho da 1ª linha vira chaves; cada linha vira um objeto JSON |

> **Nota:** a verificação de extensão é *case-insensitive* (`.JSON`, `.CSV` etc. também funcionam).

---

## Atalhos de teclado

| Atalho | Ação |
|--------|------|
| `Ctrl + Enter` | Executar comparação |
| `Esc` | Fechar modal de salvar |
| `Enter` (modal aberto) | Confirmar nome e salvar |

---

## Estrutura do projeto

```
Comparar-listas/
├── index.html        # Estrutura HTML da aplicação
├── css/
│   └── style.css     # Todos os estilos (temas claro/escuro, responsivo)
├── js/
│   └── app.js        # Toda a lógica (comparação, histórico, upload, UI)
└── favicon.png       # Ícone da página
```

Sem dependências externas. Sem build. Sem servidor. Funciona abrindo `index.html` direto no navegador.

---

## Detalhes técnicos

### Algoritmo de comparação

Para cada item da Lista 1, busca um item correspondente na Lista 2 com a estratégia:

- **Texto simples:** normalização de espaços + comparação por igualdade (com ou sem case)
- **JSON:** `JSON.parse` + comparação profunda recursiva (`deepCompareJSON`), incluindo arrays por índice

Itens encontrados são removidos da Lista 2 durante a iteração, evitando correspondências duplicadas.

### Índice de Jaccard

$$J(A, B) = \frac{|A \cap B|}{|A \cup B|}$$

Calculado sobre os conjuntos normalizados de cada lista. Retorna 1 (100%) quando as listas são idênticas e 0 (0%) quando não têm nenhum item em comum.

### Persistência

O histórico é armazenado em `localStorage` sob a chave `listComparatorHistory` como array JSON. Máximo de 100 registros (os mais antigos são descartados).

### Segurança

- Todo conteúdo dinâmico inserido via `innerHTML` é sanitizado com `escapeHTML()` antes da renderização
- Conteúdo JSON expansível é HTML-escapado em `formatJson()` para prevenir XSS
- Nenhum dado é enviado para servidores externos; tudo é processado localmente no navegador

---

## Rodando localmente

Não há dependências ou build step. Basta clonar e abrir:

```bash
git clone https://github.com/Giovanne-Portella/Comparar-listas.git
cd Comparar-listas
# abra index.html no navegador
start index.html        # Windows
open index.html         # macOS
xdg-open index.html     # Linux
```

Ou use qualquer servidor estático local — por exemplo, com a extensão **Live Server** do VS Code.

---

## Licença

Este projeto está disponível para uso livre.
