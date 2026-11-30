# Onã · Gestão de carreira

Plataforma de acompanhamento para os mentorados do Onã (Ungari Mentoria & Consultoria).
A pessoa usa durante o programa e continua usando depois dele (status **Alumni**, acesso contínuo).

Endereço sugerido: **https://carreira.ungariconsultoria.com**

## O que tem

**Mentorado**
- **Início**: painel com frase-bússola editável, progresso das metas, passos feitos, check-ins, vitórias, trilha do método, foco do mês, hábitos da semana, perfil e mentor.
- **Jornada**: ponto de partida (conquistas, situação), visão de longo prazo e de 1 ano, obstáculos e estratégias.
- **Bússola**: Ikigai (4 esferas + síntese), os três essenciais de Krznaric (sentido, fluxo, liberdade), os cinco motivos, valores e eus possíveis.
- **Canvas**: Lean Growth Canvas adaptado para carreira + experimentos (hipótese, ação, métrica, aprendizado).
- **Metas**: OKRs com resultados-chave e próximos passos com prazo.
- **Rotina**: hábitos com marcações dos últimos 14 dias e check-ins (energia, clareza, avanços, travas).
- **Sessões**: registro de cada sessão pelo mentor, com espaço de reflexão do mentorado.
- **Registros**: vitórias e aprendizados, biblioteca.
- **Perfil**: integração com o Teste de Perfil Ungari.
- **Meu livro**: e-book da própria história, para salvar em PDF, baixar em HTML offline ou exportar os dados em JSON.
- **Minha conta**: dados pessoais, dados do mentor e senha.

**Mentor**
- Painel com mentorados, filtros (em programa / alumni), etapa, metas, passos e último check-in.
- Convidar, editar, desativar, excluir, gerar novo link de acesso.
- Pedidos de acesso: a pessoa pede pela tela de login e o mentor aprova.
- Abrir a jornada de qualquer mentorado e editar tudo, inclusive o bloco do programa.
- **Master** (Diego): também convida mentores, troca o mentor de alguém e edita as etapas do método.

**Permissões do mentorado**: só vê a própria jornada; edita dados pessoais, dados do mentor e o próprio plano; não edita o bloco do programa nem cria sessões (deixa a reflexão em cada uma).

## Fontes do método

Não é uma metodologia única. Inspirações: trilha **ROCKET** de sessões (Realidade, Objetivos, Caminhos, Conhecimento, Experimentos, Transição: nomes editáveis em Método), **Ikigai**, **The School of Life / Roman Krznaric** e **Lean Growth Canvas**. Textos em `app/method.py`.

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
MASTER_PASSWORD=uma-senha SEED_MALU_EMAIL=malu@exemplo.com ./venv/bin/uvicorn app.main:app --port 8020
```
Abrir http://localhost:8020. Credenciais do teste local em `data/CREDENCIAIS_LOCAIS.txt`.

## Publicar (mesmo caminho do idê)

1. **GitHub**: criar o repositório `ungari-carreira` e subir pelo upload web as pastas `app`, `static` e os arquivos `requirements.txt`, `render.yaml`, `Procfile`, `README.md` (não subir `data/` nem `venv/`).
2. **Render**: New → Blueprint → escolher o repositório. O `render.yaml` cria o serviço `ona-carreira` (plano Starter, disco em `/var/data`).
3. **Variáveis** (Environment): as do `render.yaml` já vêm. Para e-mail, copiar as `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` do idê. Opcional: `SEED_MALU_EMAIL` com o e-mail real da Malu para criar a jornada dela já preenchida.
4. **Primeiro acesso do Master**: nos Logs do Render aparece `Master criado ... Primeiro acesso: https://carreira.ungariconsultoria.com/#/convite/...`. Abrir o link e criar a senha. Perdeu o acesso? Criar `MASTER_RESET=1`, reiniciar, usar o link do log e apagar a variável.
5. **Domínio**: no Render, Settings → Custom Domains → `carreira.ungariconsultoria.com`. No DNS do WordPress.com, criar um registro **CNAME** `carreira` apontando para `ona-carreira.onrender.com`.
6. **Site**: na página `/pousio/` (Onã), um botão "Área do mentorado" para `https://carreira.ungariconsultoria.com`.

Sem SMTP tudo funciona: os convites geram um link que aparece na tela para copiar e mandar pelo WhatsApp.
