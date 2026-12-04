# Bibliotecas e recursos de terceiros

O Laplace Reader inclui, sem modificações relevantes, os seguintes componentes de código aberto (pasta `lib/`):

| Componente | Versão | Licença | Uso |
|---|---|---|---|
| [PDF.js](https://github.com/mozilla/pdf.js) (`pdfjs-dist`) | 3.11.174 | Apache-2.0 | leitura de PDFs |
| [Tesseract.js](https://github.com/naptha/tesseract.js) e `tesseract.js-core` | 5.1.1 | Apache-2.0 | OCR (o `lib/tess/worker.min.js` tem uma correção de uma linha no carregamento de idiomas) |
| Dados de idioma do Tesseract (`@tesseract.js-data/por`, `eng`) | 4.0.0 | Apache-2.0 | OCR em português e inglês (convertidos para base64) |
| [pdf-lib](https://github.com/Hopding/pdf-lib) | 1.17.1 | MIT | gravar os grifos no PDF |
| [JSZip](https://github.com/Stuk/jszip) | 3.10.1 | MIT (ou GPL-3.0, à escolha) | EPUB e ODT |
| [mammoth.js](https://github.com/mwilliamson/mammoth.js) | 1.8.0 | BSD-2-Clause | DOCX |
| Fontes do [Google Fonts](https://fonts.google.com) | — | SIL Open Font License 1.1 | tipografia (carregadas do Google Fonts) |

Os textos completos das licenças estão nos repositórios de cada projeto.

## Versão para Windows (pasta `desktop/`)

- **Electron** — MIT License. https://www.electronjs.org
- **Tesseract OCR 5.5** (binário nativo, conda-forge) — Apache License 2.0. https://github.com/tesseract-ocr/tesseract
- **Leptonica** — licença BSD de 2 cláusulas. http://www.leptonica.org
- Bibliotecas de suporte do Tesseract (libpng, libjpeg-turbo, libtiff, libwebp, zlib, zstd, ICU, libarchive, libcurl, OpenSSL, libxml2 e outras), cada uma sob sua própria licença livre.
- **Fontes** (pacotes @fontsource, de Google Fonts) — SIL Open Font License 1.1.
