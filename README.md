# Reis Climate

Desenvolvido por Arthur Reis.

Site Full Stack educacional sobre clima da Amazônia, energia solar, energia eólica, prevenção de queimadas e segurança em comunidades remotas.

## Funcionalidades

- Dados meteorológicos públicos pela API Open-Meteo.
- Painel climático para Manaus, Belém, Porto Velho e Cuiabá.
- Links para NASA Worldview, INPE Queimadas e CPTEC/INPE.
- Demonstrações animadas 2D de energia solar, eólica e prevenção de queimadas.
- Notícias climáticas recentes por feed público.
- Atualização manual de clima e notícias, com renovação automática a cada cinco minutos.
- Síntese transparente baseada em dados públicos e manchetes; não usa IA generativa.
- Contatos nacionais de emergência e links de órgãos regionais.
- Explicações de física e química separando tecnologia real de conceitos teóricos.
- Estrutura frontend estático + backend Python, adequada para GitHub Pages e Render.

## Executar localmente

Abra um terminal na raiz do projeto:

```powershell
python backend/server.py
python -m http.server 8080 --directory frontend
```

Acesse `http://127.0.0.1:8080`.

## Testes

```powershell
python -m unittest discover -s tests -v
```

## Publicar no GitHub

1. Abra o projeto no GitHub Desktop.
2. Confirme os arquivos em **Changes**.
3. Faça um commit com uma mensagem clara.
4. Clique em **Push origin**.
5. Em **Settings > Pages**, escolha um método de publicação:
   - **Deploy from a branch > main > /(root)** para publicar o `index.html` da raiz.
   - **GitHub Actions** para o workflow `.github/workflows/pages.yml` publicar a pasta `frontend`.

Para publicar também a API do backend, crie um Web Service no Render usando `render.yaml` e mantenha o nome `reis-nature-api` (a URL é configurada em `frontend/config.js`). O backend usa a porta fornecida pelo Render. A configuração estática do frontend mantém o clima funcional diretamente pelo Open-Meteo se a API estiver indisponível; notícias ao vivo dependem do backend estar publicado e acessível.

## Segurança e dados

- O site não afirma que raio pode ser capturado como fonte elétrica.
- O para-raios tem função de proteção e aterramento.
- Dados públicos são atualizados pela fonte externa; alertas oficiais prevalecem.
- Projetos elétricos reais exigem profissionais habilitados e normas vigentes.
