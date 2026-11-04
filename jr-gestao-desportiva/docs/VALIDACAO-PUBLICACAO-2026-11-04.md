# Validação para publicação — 04/11/2026

## Alterações entregues

- Documentos abre a gestão de tipos; a relação de atletas e seus documentos permanece em Relatórios. O endereço anterior de tipos redireciona para a página principal. Consulta mantém acesso de leitura, sem controles de edição.
- Menu ordenado conforme solicitado, com Minhas Turmas e Chamada do dia antes do separador. Responsáveis e Presença não aparecem no menu. Chamada do dia está restrita à diretoria e ao super admin; professores continuam acessando a chamada de suas turmas pelo fluxo de Minhas Turmas.
- Lançamentos em lote permitem combinar busca por nome e status do atleta: ativo, inativo, afastado e experimental. A seleção de pagamentos é preservada ao filtrar e permanece identificada no lote.
- Todos os perfis podem ser selecionados nos 30 indicadores do Dashboard. A configuração foi inicialmente desmarcada para todos os perfis, preservando os demais ajustes da associação. Escolhas posteriores são persistidas e atualizam o painel. Somente super admin pode salvar essas definições; as permissões dos módulos permanecem separadas.
- A conta super admin solicitada foi encontrada e verificada, sem duplicação e com senha preservada. Dados de acesso não foram incluídos no repositório.
- Datas dos históricos de presença exibem o dia registrado, sem deslocamento pelo fuso do servidor. Os indicadores do dia usam a data de São Paulo e limites de datas consistentes.
- Indicadores de chamadas pendentes, turmas do dia e turmas sem treinador usam consultas reais. Baixa frequência é exibida como “Não configurado” enquanto não houver critério definido, em vez de um zero fictício.
- Interrupções transitórias do banco têm até duas novas tentativas apenas em consultas de leitura. Validações e gravações não são repetidas automaticamente. Indisponibilidade persistente do provedor ainda pode exigir tentar novamente.

## Verificações

- Varredura completa: 2.003 acessos entre 61 tipos de rota. Houve 30 falhas temporárias de conexão com o banco durante a execução; todas as 30 passaram na repetição após o ajuste, sem falhas pendentes.
- Nova varredura representativa das 61 rotas: 193 acessos aprovados, zero falhas.
- 291 verificações de sessão, filtros, treinadores, presença, menu, Dashboard, datas e reconexão de leitura aprovadas.
- 25 verificações HTTP específicas de menu, Documentos, filtro de status, configuração e permissões aprovadas.
- Oito verificações transacionais de persistência da personalização e bloqueio de gravação por perfil não autorizado aprovadas; alterações de teste revertidas.
- Cliente Prisma estendido validado com transações em lote e callback, gravações e rollback. Novas tentativas de leitura não repetem operações de escrita.
- Os 30 valores de indicadores foram calculados; contagens de atletas, turmas do dia, chamadas pendentes e turmas sem treinador foram reconciliadas com consultas independentes.
- `npm run lint`, `npm run test:runtime` e `npm run build` aprovados. Build padrão do Next.js com Turbopack.
- Banco sincronizado com 28 migrações; dependências de produção sem alertas em `npm audit --omit=dev`.

## Limites da revisão

Esta é uma validação automatizada do servidor, dados, controles e permissões. A revisão visual completa de desktop/mobile não foi concluída porque a ferramenta do Chrome não conseguiu confirmar a URL da janela. A funcionalidade de Calendário continua sendo o módulo preparado preexistente. A cadeia de ferramentas de desenvolvimento ESLint mantém oito alertas moderados; não há alertas de produção, altos ou críticos após as atualizações já aplicadas.

Evidências detalhadas permanecem na pasta local de validação `C:\Users\Edu\AppData\Local\Codex\validation\projeto-jr-checkup-final-20261104`; arquivos contendo identificadores de registros não foram incluídos no Git.
