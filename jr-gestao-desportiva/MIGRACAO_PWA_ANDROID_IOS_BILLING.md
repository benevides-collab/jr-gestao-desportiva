# Migracao de Arquitetura para PWA, Android e iOS

## Objetivo deste documento

Este documento foi criado em **10 de agosto de 2026** para servir como handoff tecnico e funcional do projeto `jr-gestao-desportiva`.

O objetivo e permitir que outra pessoa continue o trabalho sem depender de contexto oral ou historico de conversa. O foco principal deste material e explicar:

- o estado atual do sistema
- o que foi identificado sobre descontos, vouchers e cobranca
- como adaptar o projeto para funcionar em `PWA`, `Android` e `iOS`
- como separar `regra comercial` de `provedor de pagamento`
- quais partes podem ser implementadas antes mesmo de concluir as verificacoes pendentes do Google Play
- quais riscos de politica de plataforma precisam ser respeitados

Este documento foi escrito com base:

- no codigo local do repositorio
- nas regras gerais atuais discutidas para Google Play Billing e App Store
- no entendimento de negocio compartilhado durante a analise

## Resumo executivo

Hoje o projeto e um sistema web em `Next.js + Prisma + PostgreSQL`, com forte foco administrativo. Existe uma logica de desconto interno aplicada a mensalidades, mas nao foi encontrada uma integracao ativa com `Stripe`, `Google Play Billing` ou `Apple In-App Purchase` neste repositorio.

O app ja foi disponibilizado em formato `PWA`, mas a arquitetura atual ainda nao esta preparada para suportar corretamente o seguinte cenario multicanal:

- compra no `PWA`
- consumo no `Android`
- consumo no `iOS`
- politicas comerciais com voucher por produto
- produtos fisicos e digitais convivendo no mesmo ecossistema

A recomendacao e migrar o sistema para uma arquitetura baseada em:

- `Product`
- `Campaign`
- `Purchase`
- `Entitlement`

Isso permite que o backend se torne a fonte de verdade sobre o que o usuario comprou e o que ele pode acessar, independentemente de a compra ter ocorrido via:

- `Stripe` no PWA
- `Google Play Billing` no Android
- `Apple In-App Purchase` no iOS

## Estado atual identificado no repositorio

### Stack atual

Arquivo de referencia:

- [package.json](C:/Users/Edu/OneDrive/Documentos/Projeto%20JR/jr-gestao-desportiva/package.json:1)

Stack encontrada:

- `Next.js 16.2.6`
- `React 19.2.4`
- `TypeScript`
- `Prisma`
- `PostgreSQL`
- `Tailwind CSS`

### Estrutura funcional atual

O sistema atual esta fortemente orientado a operacao administrativa, com modulos como:

- atletas
- responsaveis
- professores
- documentos
- presenca
- competicoes
- mensalidades
- relatorios

### Estado atual do PWA

Foi informado que o app ja foi lancado em versao `PWA`, mas no snapshot atual do repositorio nao foi encontrada uma configuracao explicita de PWA, como:

- `manifest.webmanifest`
- `service worker`
- registro de instalacao
- estrategia clara de offline

Arquivo inspecionado:

- [layout.tsx](C:/Users/Edu/OneDrive/Documentos/Projeto%20JR/jr-gestao-desportiva/src/app/layout.tsx:1)

Observacao importante:

- o repositorio atual tem metadados basicos e icones
- isso nao confirma, por si so, uma implementacao completa de PWA
- pode existir outro repositorio, outra branch, ou uma configuracao ainda nao versionada

Antes de qualquer migracao mobile, e importante confirmar se o PWA publicado esta 100% representado neste mesmo codigo.

## O que foi encontrado sobre descontos e vouchers

### Desconto atual no sistema

Foi encontrada uma logica de desconto em mensalidades, nao uma engine geral de vouchers.

Arquivos principais:

- [schema.prisma](C:/Users/Edu/OneDrive/Documentos/Projeto%20JR/jr-gestao-desportiva/prisma/schema.prisma:715)
- [finance.ts](C:/Users/Edu/OneDrive/Documentos/Projeto%20JR/jr-gestao-desportiva/src/lib/finance.ts:114)
- [actions.ts](C:/Users/Edu/OneDrive/Documentos/Projeto%20JR/jr-gestao-desportiva/src/app/(admin)/admin/mensalidades/actions.ts:123)
- [page.tsx](C:/Users/Edu/OneDrive/Documentos/Projeto%20JR/jr-gestao-desportiva/src/app/(admin)/admin/atletas/[id]/page.tsx:1709)

O comportamento identificado foi:

- existe um campo `discountAmount`
- esse valor e salvo diretamente na mensalidade
- o valor liquido e calculado como `amount - discountAmount`
- isso ocorre dentro do fluxo administrativo de mensalidades

### O que isso significa

No estado atual:

- o desconto parece ser um ajuste operacional/manual
- nao foi encontrada estrutura robusta para:
  - codigo de voucher
  - validade
  - uso unico
  - elegibilidade por usuario
  - aplicacao por produto
  - integracao nativa com checkout

### Confirmacao importante

Tambem foi feita busca por termos relacionados a cobranca e checkout, incluindo:

- `stripe`
- `checkout`
- `paymentintent`
- `session`
- `subscription`
- `coupon`
- `voucher`

Nao foi encontrada evidencia de integracao Stripe ativa neste repositorio.

Conclusao:

- a tela atual onde o admin informa desconto **nao e uma tela de checkout do Stripe**
- o desconto atual **nao e um cupom de cobranca cross-platform**
- ele e, hoje, um valor administrativo persistido no banco

## Regra comercial relatada pelo negocio

Foi informado que o app possui uma politica de voucher em que:

- o admin pode aplicar voucher para produtos especificos
- se o usuario compra mais de um produto, o desconto nao se aplica ao carrinho inteiro
- o desconto vale apenas para o produto-alvo

Essa regra faz sentido e e importante. Ela deve ser preservada, mas nao necessariamente com a mesma implementacao tecnica em todos os canais.

## Cenario alvo de negocio

Foi relatado que o ecossistema possui ou pretende possuir:

- `PWA`
- `Android`
- `iOS`

E que os usuarios podem pagar por:

- assinaturas
- tratamentos digitais
- ebooks
- alguns produtos fisicos

Isso obriga uma separacao clara entre:

- produtos digitais
- produtos fisicos

Porque as plataformas mobile tratam esses casos de maneira diferente.

## Regra geral de cobranca por canal

### PWA

No `PWA`, a opcao mais natural e manter cobranca via `Stripe`.

### Android

No `Android`, para itens digitais distribuidos dentro de app publicado na `Google Play`, o caminho padrao e:

- `Google Play Billing`

Produtos fisicos podem continuar usando:

- `Stripe`

### iOS

No `iOS`, para itens digitais consumidos no app, o caminho padrao e:

- `Apple In-App Purchase`

Produtos fisicos podem continuar usando:

- `Stripe`

## Distincao critica: regra comercial x mecanismo de cobranca

Esse ponto e central para a nova arquitetura.

### Regra comercial

A regra comercial e algo definido pelo negocio, por exemplo:

- o usuario `X` pode comprar o produto `ebook_A` com 30% de desconto
- a campanha vale entre duas datas
- o desconto vale apenas para um produto especifico
- o beneficio so pode ser usado uma vez

### Mecanismo de cobranca

O mecanismo de cobranca e como a plataforma executa isso:

- `Stripe` no PWA
- `Google Play Billing` no Android
- `Apple IAP` no iOS

### Consequencia pratica

O sistema nunca deve assumir que a mesma estrategia tecnica de desconto funciona em todos os canais.

Em vez disso:

- a regra comercial deve ser unica
- a aplicacao concreta da regra deve variar por provedor

## Resposta para a principal duvida de arquitetura

Foi discutido o seguinte cenario:

- o admin concede um desconto via voucher
- o desconto so e efetivado no PWA
- o usuario conclui a compra no PWA
- depois abre o app Android

Conclusao tecnica:

- **sim**, o produto pode aparecer liberado no Android
- desde que o backend grave um `entitlement` para a conta do usuario

Ou seja:

- a compra pode ocorrer no PWA
- o direito de acesso pode ser consumido no Android e no iOS

O ponto critico e que o backend deve tratar acesso ao produto como algo independente do provedor que processou o pagamento.

## Modelo conceitual recomendado

### Entidades principais

Recomenda-se introduzir no dominio pelo menos as seguintes entidades:

- `Product`
- `Campaign`
- `Purchase`
- `Entitlement`
- `PurchaseItem`
- `CampaignRedemption` ou equivalente

### Product

Representa o item comercial que pode ser vendido.

Campos sugeridos:

- `id`
- `slug`
- `name`
- `description`
- `type`: `digital` ou `physical`
- `status`: `active`, `inactive`, `draft`
- `deliveryMode`: `one_time`, `subscription`
- `defaultPrice`
- `currency`
- `webEnabled`
- `androidEnabled`
- `iosEnabled`
- `stripePriceId`
- `googleProductId`
- `googleBasePlanId`
- `googleOfferId`
- `appleProductId`
- `createdAt`
- `updatedAt`

Observacoes:

- nem todo produto precisa existir em todos os canais
- um produto fisico pode existir em PWA, Android e iOS usando Stripe
- um produto digital pode existir em PWA com Stripe e em mobile com billing nativo

### Campaign

Representa a regra comercial de promocao.

Campos sugeridos:

- `id`
- `name`
- `code` opcional
- `status`
- `targetType`: `product`, `subscription`, `category`, `user`
- `discountType`: `fixed`, `percentage`, `free`, `trial`
- `discountValue`
- `startsAt`
- `endsAt`
- `maxRedemptions`
- `maxRedemptionsPerUser`
- `isStackable`
- `requiresManualApproval`
- `notes`
- `createdByUserId`
- `createdAt`
- `updatedAt`

Relacoes importantes:

- produtos elegiveis
- usuarios elegiveis
- canais elegiveis

### Purchase

Representa a compra consolidada.

Campos sugeridos:

- `id`
- `userId`
- `provider`: `stripe`, `google_play`, `apple`
- `channel`: `pwa`, `android`, `ios`
- `status`: `pending`, `paid`, `canceled`, `refunded`, `expired`
- `providerReference`
- `providerCustomerId`
- `providerReceipt`
- `currency`
- `subtotalAmount`
- `discountAmount`
- `totalAmount`
- `purchasedAt`
- `createdAt`
- `updatedAt`

### PurchaseItem

Representa cada item comprado em uma compra.

Campos sugeridos:

- `id`
- `purchaseId`
- `productId`
- `quantity`
- `listPrice`
- `discountAmount`
- `finalPrice`
- `campaignId` opcional
- `providerProductReference`

Importancia:

- essa entidade ajuda a preservar exatamente a politica de desconto por item
- isso e crucial para o caso de vouchers que afetam apenas um produto do carrinho

### Entitlement

Representa o direito de acesso de um usuario a um produto ou beneficio.

Campos sugeridos:

- `id`
- `userId`
- `productId`
- `sourcePurchaseId`
- `sourceProvider`
- `status`: `active`, `expired`, `revoked`, `consumed`
- `startsAt`
- `endsAt`
- `grantedAt`
- `revokedAt`
- `metadata`

Essa e a entidade mais importante para a experiencia cross-platform.

O app Android ou iOS nao deve depender de:

- "quanto foi pago"
- "onde foi pago"
- "qual tela usou"

Ele deve depender apenas de:

- "existe um entitlement ativo para este usuario e este produto?"

### CampaignRedemption

Opcional, mas fortemente recomendado.

Campos sugeridos:

- `id`
- `campaignId`
- `userId`
- `purchaseId`
- `purchaseItemId`
- `redeemedAt`
- `discountAmount`
- `channel`
- `provider`

Serve para auditoria, limites e analytics.

## Fluxo recomendado por plataforma

### Fluxo PWA

1. Usuario autenticado acessa o produto.
2. Frontend consulta o backend para saber:
   - se o produto esta disponivel
   - se existe campanha elegivel
   - qual e o preco final no canal PWA
3. Backend calcula o preco elegivel via regra comercial.
4. Backend cria a sessao de checkout no `Stripe`.
5. Pagamento e concluido.
6. `Webhook` do Stripe confirma a compra.
7. Backend cria:
   - `Purchase`
   - `PurchaseItem`
   - `CampaignRedemption` se aplicavel
   - `Entitlement`
8. Usuario passa a consumir o produto em qualquer canal autenticado.

### Fluxo Android

1. Usuario autenticado acessa o produto no app Android.
2. App consulta o backend para saber:
   - se ja existe `entitlement`
   - se existe oferta elegivel
   - qual `googleProductId/basePlanId/offerId` deve ser usado
3. App abre o fluxo de `Google Play Billing`.
4. Google conclui a compra.
5. Backend valida a transacao.
6. Backend cria:
   - `Purchase`
   - `PurchaseItem`
   - `Entitlement`
7. Usuario consome o produto no Android, PWA ou iOS.

### Fluxo iOS

1. Usuario autenticado acessa o produto no app iOS.
2. App consulta o backend para saber:
   - se ja existe `entitlement`
   - qual produto da Apple deve ser usado
3. App abre `Apple In-App Purchase`.
4. Compra e validada.
5. Backend cria:
   - `Purchase`
   - `PurchaseItem`
   - `Entitlement`
6. Usuario consome o produto em qualquer canal.

## Como preservar a politica de voucher por produto especifico

Esse requisito deve ser mantido no nivel de dominio, e nao apenas na interface.

### Comportamento desejado

Se o usuario comprar:

- produto A
- produto B
- produto C

E o voucher se aplica apenas ao produto B, entao:

- A nao recebe desconto
- B recebe desconto
- C nao recebe desconto

### Implicacao tecnica

O sistema deve suportar:

- desconto por item
- nao apenas desconto por pedido total

Por isso a entidade `PurchaseItem` e importante.

### No PWA com Stripe

Essa politica pode ser implementada com mais liberdade pelo backend.

### No Android e iOS

Para produtos digitais, o nivel de flexibilidade pode variar conforme o provedor.

Logo:

- a regra comercial continua existindo
- mas a forma exata de executa-la pode ser diferente em Play e Apple

## O que NAO deve ser feito

### Nao confiar em desconto calculado apenas na tela

O valor exibido no frontend nao deve ser a fonte de verdade do desconto.

O backend precisa recalcular tudo.

### Nao usar `discountAmount` de mensalidade como base universal de billing

O campo atual de mensalidade resolve um problema interno, mas nao sustenta:

- catalogo
- campanhas
- auditoria de resgate
- pagamentos multi-provider
- liberacao cross-platform

### Nao vincular acesso diretamente a "pagamento concluido em uma tela"

O acesso deve ser derivado de `Entitlement`, nao de evento de UI.

### Nao acoplar o mobile ao checkout web

O app mobile nao deve depender de:

- abrir pagina web para todo pagamento
- preco arbitrario calculado no app e "aceito" automaticamente pelas lojas

## Roadmap recomendado de implementacao

### Fase 1 - Modelagem de dominio

Objetivo:

- preparar banco e backend para multicanal

Entregas:

- criar modelos Prisma para `Product`, `Campaign`, `Purchase`, `PurchaseItem`, `Entitlement`
- mapear relacoes com usuario
- manter `MonthlyFee` separado do dominio de comercio

Observacao:

- essa fase pode ser feita imediatamente
- nao depende do Play Console estar liberado

### Fase 2 - Catalogo administrativo

Objetivo:

- permitir que o admin gerencie produtos e campanhas

Entregas:

- CRUD de produtos
- CRUD de campanhas
- associacao campanha-produto
- associacao campanha-usuario opcional
- configuracao de IDs por plataforma

### Fase 3 - Entitlements e consumo

Objetivo:

- desacoplar acesso do checkout

Entregas:

- endpoint para consultar entitlements do usuario
- guardas de acesso por produto
- logica de liberacao e revogacao

### Fase 4 - PWA com Stripe

Objetivo:

- consolidar o fluxo mais flexivel primeiro

Entregas:

- integracao Stripe
- criacao de checkout por produto
- webhooks
- gravacao de `Purchase`, `PurchaseItem`, `Entitlement`

Justificativa:

- o PWA ja existe
- e o caminho mais rapido para transformar o dominio em algo comercialmente funcional

### Fase 5 - Android com Google Play Billing

Objetivo:

- adicionar canal Android para produtos digitais

Entregas:

- cadastro dos produtos digitais no Play Console
- vinculacao de `googleProductId`, `basePlanId` e `offerId`
- validacao de compra
- gravacao de compras e entitlements

Dependencia:

- verificacoes pendentes da conta do Google Play precisam ser concluidas antes da etapa de publicacao e testes reais

### Fase 6 - iOS com Apple IAP

Objetivo:

- adicionar canal iOS

Entregas:

- cadastro dos produtos no ecossistema Apple
- integracao de compra
- validacao de transacao
- gravacao de entitlements

## Como isso conversa com as verificacoes pendentes do Play

No momento, a conta do Google Play ainda exibe pendencias de verificacao, incluindo:

- identidade
- acesso a dispositivo Android
- telefone de contato

Essas verificacoes sao importantes para prosseguir com publicacao e alguns fluxos do Console, mas **nao bloqueiam o inicio da refatoracao de arquitetura**.

Portanto:

- a parte de modelagem, dominio e PWA pode comecar agora
- a parte especifica de `Google Play Billing` pode ser preparada agora e finalizada depois que a conta estiver verificada

## Proposta de implementacao no Prisma

Esta secao nao contem a migracao pronta, mas serve como guia.

### Product

Sugestao inicial:

```prisma
model Product {
  id                String   @id @default(uuid()) @db.Uuid
  slug              String   @unique
  name              String
  description       String?
  type              ProductType
  deliveryMode      ProductDeliveryMode
  status            ProductStatus @default(draft)
  defaultPrice      Decimal? @db.Decimal(10, 2)
  currency          String   @default("BRL")
  webEnabled        Boolean  @default(true)
  androidEnabled    Boolean  @default(false)
  iosEnabled        Boolean  @default(false)
  stripePriceId     String?
  googleProductId   String?
  googleBasePlanId  String?
  googleOfferId     String?
  appleProductId    String?
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
}
```

### Campaign

```prisma
model Campaign {
  id                   String   @id @default(uuid()) @db.Uuid
  name                 String
  code                 String?  @unique
  status               CampaignStatus @default(draft)
  discountType         CampaignDiscountType
  discountValue        Decimal? @db.Decimal(10, 2)
  startsAt             DateTime?
  endsAt               DateTime?
  maxRedemptions       Int?
  maxRedemptionsPerUser Int?
  isStackable          Boolean  @default(false)
  notes                String?
  createdAt            DateTime @default(now())
  updatedAt            DateTime @updatedAt
}
```

### Purchase

```prisma
model Purchase {
  id                 String   @id @default(uuid()) @db.Uuid
  userId             String   @db.Uuid
  provider           PurchaseProvider
  channel            PurchaseChannel
  status             PurchaseStatus @default(pending)
  providerReference  String?
  currency           String   @default("BRL")
  subtotalAmount     Decimal  @default(0) @db.Decimal(10, 2)
  discountAmount     Decimal  @default(0) @db.Decimal(10, 2)
  totalAmount        Decimal  @default(0) @db.Decimal(10, 2)
  purchasedAt        DateTime?
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt
}
```

### PurchaseItem

```prisma
model PurchaseItem {
  id                String   @id @default(uuid()) @db.Uuid
  purchaseId        String   @db.Uuid
  productId         String   @db.Uuid
  quantity          Int      @default(1)
  listPrice         Decimal  @default(0) @db.Decimal(10, 2)
  discountAmount    Decimal  @default(0) @db.Decimal(10, 2)
  finalPrice        Decimal  @default(0) @db.Decimal(10, 2)
  campaignId        String?  @db.Uuid
}
```

### Entitlement

```prisma
model Entitlement {
  id               String   @id @default(uuid()) @db.Uuid
  userId           String   @db.Uuid
  productId        String   @db.Uuid
  sourcePurchaseId String?  @db.Uuid
  status           EntitlementStatus @default(active)
  startsAt         DateTime?
  endsAt           DateTime?
  grantedAt        DateTime @default(now())
  revokedAt        DateTime?
  metadata         Json?
}
```

## Proposta de camadas no codigo

### Camada de catalogo

Sugestao de pasta:

- `src/lib/catalog`

Responsabilidades:

- listar produtos
- buscar produto por slug
- mapear disponibilidade por canal

### Camada de campanhas

Sugestao:

- `src/lib/campaigns`

Responsabilidades:

- verificar elegibilidade
- calcular desconto
- decidir se a campanha pode ser resgatada

### Camada de billing

Sugestao:

- `src/lib/billing`

Subcamadas:

- `src/lib/billing/stripe`
- `src/lib/billing/google-play`
- `src/lib/billing/apple`

Responsabilidades:

- criar pagamento
- validar transacao
- sincronizar status

### Camada de entitlements

Sugestao:

- `src/lib/entitlements`

Responsabilidades:

- conceder acesso
- revogar acesso
- consultar acesso por usuario e produto

## Adaptacoes no admin

Hoje o admin parece operar com logicas administrativas tradicionais. Para suportar o novo modelo, sera preciso adicionar ao painel:

### Modulo de produtos

Funcionalidades:

- criar produto digital
- criar produto fisico
- definir preco base
- habilitar canal PWA
- habilitar canal Android
- habilitar canal iOS
- informar IDs de integracao

### Modulo de campanhas

Funcionalidades:

- criar campanha com ou sem codigo
- associar campanha a produto especifico
- limitar por usuario
- limitar por periodo
- limitar por numero de usos
- permitir campanhas manuais

### Modulo de compras

Funcionalidades:

- listar compras por usuario
- ver provedor
- ver canal
- ver itens
- ver desconto aplicado
- ver status

### Modulo de acessos liberados

Funcionalidades:

- ver entitlements ativos
- revogar acesso manualmente
- corrigir inconsistencias

## Recomendacao sobre o mobile

Este repositorio hoje e essencialmente web. Nao foi identificada base mobile nativa ou cross-platform aqui.

Portanto, a equipe precisara decidir:

- se o app Android e iOS sera:
  - `React Native`
  - `Expo`
  - `Capacitor`
  - outro

### Recomendacao pragmatica

Se o PWA ja esta funcional e o objetivo e reduzir retrabalho:

- manter o backend neste projeto
- manter o frontend web/PWA neste projeto
- criar uma camada mobile separada, consumindo os mesmos endpoints de autenticacao, catalogo, compras e entitlements

Motivos:

- isola complexidade mobile
- evita misturar billing de loja com painel administrativo
- permite iterar PWA e mobile em ritmos diferentes

## Regras de negocio que precisam ser decididas explicitamente

A pessoa que continuar o projeto deve validar com negocio os pontos abaixo:

### Produtos digitais vendidos fora do app

Perguntas:

- o Android app vai apenas consumir acesso comprado no PWA?
- o Android tambem vendera digitais dentro do app?
- o iOS tambem vendera digitais dentro do app?

### Vouchers cross-channel

Perguntas:

- toda campanha do PWA precisa ter equivalente no Android e iOS?
- ou algumas campanhas existirao apenas no canal web?

### Politica de sincronizacao de acesso

Perguntas:

- a compra no PWA libera sempre no Android/iOS?
- a compra no Android libera sempre no PWA/iOS?
- ha produtos restritos a determinado canal?

### Assinaturas

Perguntas:

- a assinatura sera unificada entre canais?
- ou cada canal tera sua propria assinatura?

Essas decisoes afetam:

- modelagem
- suporte
- conciliacao financeira
- politica de cancelamento

## Riscos tecnicos

### Risco 1 - Modelar produto tarde demais

Se a equipe tentar integrar Stripe ou Play sem um catalogo formal, o sistema tende a acumular excecoes e duplicacao de regra.

### Risco 2 - Misturar mensalidade interna com comercio digital

Mensalidade operacional e comercio digital sao dominios proximos, mas nao identicos.

Se forem fundidos sem criterio:

- o modelo fica confuso
- a auditoria financeira piora
- a compatibilidade com mobile fica fraca

### Risco 3 - Liberar acesso com base em tela e nao em entidade de dominio

Isso costuma gerar bugs de sincronizacao entre canais.

### Risco 4 - Criar mobile antes de consolidar backend de entitlements

Isso aumenta retrabalho e chance de comportamento divergente entre PWA, Android e iOS.

## Ordem de trabalho recomendada para a proxima pessoa

### Etapa 1

Ler este documento por completo e confirmar o escopo com negocio.

### Etapa 2

Auditar se o PWA publicado de fato corresponde a este repositorio.

### Etapa 3

Mapear todas as entidades de usuario existentes no banco para decidir:

- quem compra
- quem consome
- quem recebe entitlement

### Etapa 4

Criar as novas entidades Prisma.

### Etapa 5

Criar um modulo administrativo de produtos e campanhas.

### Etapa 6

Implementar fluxo PWA com Stripe.

### Etapa 7

Implementar sistema de entitlements cross-platform.

### Etapa 8

Concluir verificacoes do Google Play Console.

### Etapa 9

Adicionar Android com Google Play Billing.

### Etapa 10

Adicionar iOS com Apple IAP.

## Checklist objetivo

### Infra e dominio

- confirmar onde esta o PWA publicado
- modelar `Product`
- modelar `Campaign`
- modelar `Purchase`
- modelar `PurchaseItem`
- modelar `Entitlement`
- criar enums necessarios no Prisma

### Admin

- criar CRUD de produtos
- criar CRUD de campanhas
- permitir vinculo campanha-produto
- permitir elegibilidade por usuario
- permitir configuracao por canal

### PWA

- integrar Stripe
- criar checkout
- receber webhook
- gravar compra
- gravar entitlement

### Android

- concluir verificacoes da conta Play
- cadastrar produtos digitais
- integrar billing
- validar compra
- conceder entitlement

### iOS

- cadastrar produtos na Apple
- integrar IAP
- validar compra
- conceder entitlement

### Cross-platform

- criar endpoint para listar entitlements do usuario
- bloquear acesso sem entitlement
- liberar acesso com entitlement
- registrar auditoria de origem da compra

## Conclusao

O projeto ainda esta em um ponto bom para evoluir de forma organizada. O principal cuidado e nao tentar resolver `PWA`, `Android`, `iOS`, `voucher`, `assinatura`, `ebook`, `produto fisico` e `billing` apenas com ajustes pontuais sobre o modelo atual de mensalidades.

A melhor estrategia e:

- manter o dominio administrativo atual funcionando
- introduzir um dominio comercial separado, mas integrado
- usar `Entitlement` como fonte de verdade para acesso
- tratar cada plataforma como um canal de cobranca diferente para a mesma regra comercial

Se a proxima pessoa seguir essa linha, a chance de retrabalho cai bastante e o projeto fica preparado para:

- vender no PWA
- consumir no Android
- consumir no iOS
- aplicar campanhas por produto
- manter coerencia de acesso em todos os canais
