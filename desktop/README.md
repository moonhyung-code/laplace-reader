# Laplace Reader para Windows (Electron)

Versão para computador do Laplace Reader. É o mesmo app da pasta acima, com:

- **OCR nativo:** usa o Tesseract compilado para Windows, com vários processos ao mesmo tempo (um por núcleo do processador, menos um). É bem mais rápido que a versão WebAssembly do navegador.
- **Mais memória** para livros grandes e nenhuma limitação de aba em segundo plano.
- **Salvar grifos direto no disco:** na primeira vez, o app pergunta onde salvar (sugere a pasta do PDF original); depois, grava no mesmo arquivo.
- **Fontes embutidas:** funciona totalmente sem internet.
- **"Abrir com":** PDF, EPUB, DOCX, ODT, RTF, TXT e MD aparecem com o Laplace Reader no menu "Abrir com" do Windows, sem trocar o programa padrão.

## Publicação automática

Ao enviar uma tag `v*` (por exemplo `v1.0.1`) ao GitHub, o workflow `.github/workflows/windows-release.yml` gera o instalador e a versão portátil e publica os dois na página de download (Releases). Atualize `version` em `desktop/package.json` antes.

## Como gerar o instalador

Requisitos: Node.js 20+, `makensis` (NSIS 3) e `zip`. O Tesseract para Windows (com as DLLs e a pasta `tessdata`) deve estar numa pasta apontada por `LAPLACE_TESS_SRC`; gere essa pasta com `python scripts/fetch_tesseract.py /caminho/tessbin` (requer `pip install zstandard pefile`).

```
cd desktop
npm install
LAPLACE_TESS_SRC=/caminho/do/tesseract-win npm run dist
```

O resultado fica em `desktop/dist/`: `Laplace-Reader-Setup-<versão>.exe` (instalador, não pede administrador) e `Laplace-Reader-Portatil-<versão>.zip`.

Para testar sem empacotar: `npm run prepare-app && npm start` (defina `LAPLACE_TESSERACT` e `LAPLACE_TESSDATA` para usar um Tesseract já instalado).
