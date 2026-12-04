# Laplace Reader

Um leitor focado com estética de grimório antigo. Abra um PDF, EPUB, documento do Word ou a foto de uma página e leia com ferramentas que ajudam a manter a atenção.

**Tudo roda no seu navegador:** os arquivos que você abre não são enviados para nenhum servidor.

## Recursos

- **Leitura biônica:** o começo de cada palavra em negrito serve de ponto de fixação (intensidade e cor ajustáveis).
- **Guia de foco:** régua que escurece o resto da página ou foco só no parágrafo atual.
- **Palavra a palavra (RSVP):** uma palavra por vez, de 120 a 900 palavras por minuto.
- **Ouvir:** leitura em voz alta com a palavra falada destacada (usa as vozes do sistema).
- **Grifar:** 6 cores; os grifos são salvos **dentro do PDF** como destaques de verdade e voltam quando você reabre o arquivo.
- **OCR:** PDFs escaneados e fotos de páginas são reconhecidos no próprio aparelho (português e inglês).
- **PDFs com fontes "quebradas":** quando o PDF não tem o mapa de letras das fontes, o app aprende a decifrá-las sozinho.
- **Arquivos recentes:** reabra os últimos 8 arquivos e continue de onde parou.
- **Temas claro e escuro**, 14 fontes, tamanho, entrelinha, largura da coluna e espaçamentos ajustáveis.
- **Formatos:** PDF, EPUB, DOCX, ODT, RTF, TXT, Markdown, HTML, CSV e imagens (PNG, JPG, WEBP, BMP, GIF).

## Instalar no celular

- **iPhone/iPad:** abra o site no Safari → botão Compartilhar → **Adicionar à Tela de Início**.
- **Android:** abra no Chrome → menu ⋮ → **Instalar app**.

Depois da primeira visita o app funciona sem internet. O reconhecimento de texto (OCR) baixa o idioma (~7 MB) na primeira vez que é usado.

## Atalhos de teclado

`L` ouvir · `Espaço` pausar a voz · `R` palavra a palavra · `F` tela cheia · `J`/`K` parágrafos · `B` leitura biônica · `G` grifar · `1`–`6` cor na seleção · `Ctrl`+`S` salvar PDF

## Bibliotecas de terceiros

Veja [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Versão para Windows

**[⬇ Baixar o Laplace Reader para Windows](https://github.com/moonhyung-code/laplace-reader/releases/latest)** (Windows 10 e 11, 64 bits)

- `Laplace-Reader-Setup-<versão>.exe`: instalador. Não pede administrador; cria atalhos na área de trabalho e no menu Iniciar.
- `Laplace-Reader-Portatil-<versão>.zip`: versão portátil. Extraia e abra `Laplace Reader.exe`, sem instalar.

A versão para computador tem OCR nativo em paralelo (bem mais rápido), funciona sem internet e salva os grifos direto no disco. Como o instalador não tem assinatura digital, o Windows pode mostrar "O Windows protegeu o computador": clique em **Mais informações → Executar assim mesmo**.

O código fica na pasta [`desktop/`](desktop/).
