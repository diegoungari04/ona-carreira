# Onã · Gestão de carreira

Plataforma de acompanhamento para os mentorados do Onã (Ungari Mentoria & Consultoria).
A pessoa usa durante o programa e continua usando depois dele (status **Alumni**, acesso contínuo).

Endereço sugerido: **https://carreira.ungariconsultoria.com**

## O que tem

O coração é o **Mapa Onã**, método próprio da Ungari em 4 movimentos:

- **Raiz · quem eu sou**: repertório, momento e o que não abro mão (com o teste das 8 âncoras de carreira de Edgar Schein, 32 frases escritas pela Ungari).
- **Rumo · para onde vou**: frase-bússola, visão de longo prazo, horizonte de 1 ano e o termômetro do equilíbrio (sentido, fluxo, liberdade e vida).
- **Rota · por onde**: até 3 caminhos possíveis avaliados por 5 lentes (me move, sei fazer, alguém precisa, paga as contas, respeita minhas âncoras), índice de aderência, rota principal e a proposta (valor, para quem, canais).
- **Ritmo · como eu avanço**: passos como pequenos experimentos (a fazer, fazendo, feito, com o que aprendi), até 3 metas com medidas, hábitos da semana, check-ins, vitórias e referências.

Fora do mapa:
- **Início**: os 4 movimentos com o andamento de cada um, próximos passos, metas, perfil, vitórias e mentor.
- **Perfil**: Teste de Perfil Ungari, mantido separado por ser produto proprietário.
- **Sessões**: registro de cada sessão pelo mentor, com a reflexão do mentorado e uma **nota privada do mentor** (🔒), que o servidor nunca envia ao mentorado. Use para dados sensíveis, como saúde, identidade ou conflitos com pessoas citadas por nome. A trilha ROCKET (Realidade, Objetivos, Caminhos, Conhecimento, Experimentos, Transição) aparece só para mentores.
- **Meu livro**: e-book com 4 capítulos (Raiz, Rumo, Rota, Ritmo), mais Perfil e o anexo das sessões. PDF, HTML offline ou JSON.
- **Minha conta**: dados pessoais, dados do mentor e senha.

**Mentor**: painel com rota, equilíbrio, metas, passos e último check-in de cada pessoa; convidar, editar (inclui excluir), desativar, novo link de acesso; pedidos de acesso; abrir e editar a jornada de qualquer mentorado. O **Master** também convida mentores, troca o mentor de alguém e edita as etapas ROCKET.

**Importar jornada**: em Mentorados → Abrir → Dados, o mentor pode substituir a jornada de alguém por um arquivo `.json` exportado em Meu livro → Exportar dados. Os dados de mentorados nunca ficam no código nem no GitHub: para levar uma jornada do Mac para o site publicado, exporte aqui e importe lá.

**Permissões do mentorado**: só vê a própria jornada; edita dados pessoais, dados do mentor e o próprio mapa; não edita o bloco do programa nem cria sessões.

Planos criados antes do Mapa Onã são migrados sozinhos na primeira leitura (os dados antigos continuam guardados no banco).

## Fontes do método

Raiz: âncoras de carreira (Edgar Schein). Rumo: sentido, fluxo e liberdade (Roman Krznaric, The School of Life). Rota: eus possíveis (Krznaric) avaliados pelas lentes do Ikigai e o essencial do Lean Growth Canvas. Ritmo: OKR e ciclos de experimento do Lean. Textos em `app/method.py`.

## Integração com o Teste de Perfil

O teste (perfil.ungariconsultoria.com) expõe o resultado em `/api/compartilhar/{token}` e `/api/resultado/{id}`. A pessoa pode:
1. colar o link do resultado (Compartilhar → Copiar link) e a plataforma busca arquétipo, MBTI, Eneagrama, vínculo, DISC, pontos fortes, desafios, caminhos e a leitura;
2. colar o texto de "Copiar diagnóstico";
3. preencher à mão.

**Atalho para o teste**: um botão no resultado do teste pode apontar para
`https://carreira.ungariconsultoria.com/#/importar-perfil/<link do resultado, codificado com encodeURIComponent>`.
A pessoa faz login (se precisar) e o perfil é importado sozinho.

## Rodar no Mac

```
cd ~/Desktop/ungari-carreira
python3 -m venv venv && ./venv/bin/pip install -r requirements.txt
MASTER_PASSWORD=uma-senha ./venv/bin/uvicorn app.main:app --port 8020
```
Abrir http://localhost:8020. Credenciais do teste local em `data/CREDENCIAIS_LOCAIS.txt`.

## Publicar (mesmo caminho do idê)

1. **GitHub**: criar o repositório `ungari-carreira` e subir pelo upload web as pastas `app`, `static` e os arquivos `requirements.txt`, `render.yaml`, `Procfile`, `README.md` (não subir `data/` nem `venv/`).
2. **Render**: New → Blueprint → escolher o repositório. O `render.yaml` cria o serviço `ona-carreira` (plano Starter, disco em `/var/data`).
3. **Variáveis** (Environment): as do `render.yaml` já vêm. Para e-mail, copiar as `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` do idê.
4. **Primeiro acesso do Master**: nos Logs do Render aparece `Master criado ... Primeiro acesso: https://carreira.ungariconsultoria.com/#/convite/...`. Abrir o link e criar a senha. Perdeu o acesso? Criar `MASTER_RESET=1`, reiniciar, usar o link do log e apagar a variável.
5. **Domínio**: no Render, Settings → Custom Domains → `carreira.ungariconsultoria.com`. No DNS do WordPress.com, criar um registro **CNAME** `carreira` apontando para `ona-carreira.onrender.com`.
6. **Site**: na página `/pousio/` (Onã), um botão "Área do mentorado" para `https://carreira.ungariconsultoria.com`.

Sem SMTP tudo funciona: os convites geram um link que aparece na tela para copiar e mandar pelo WhatsApp.
